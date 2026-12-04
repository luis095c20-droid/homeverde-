/* =============================================================
   HOMEVERDE — Panel · Módulo CONTROL DE INVENTARIO
   Lo ven: Administrador Principal y Gestor de Inventario.
   A) Datos
   B) Lista de reposición rápida: −1, +1, escribir el número y "Actualizar"
   C) Descargar: plantilla, inventario en Excel y en PDF (agrupado por categoría)
   D) Importar desde Excel (o CSV) y desde el PDF del inventario
   E) Revisar el archivo antes de aplicar (nada cambia si hay errores)
   F) Aplicar los cambios
   Columnas del archivo (las mismas al descargar y al importar):
     ID · Nombre · Descripción · Categoría · Marca · Precio · Stock · Garantía
   ID vacío = producto nuevo. Celda vacía en un producto existente = no se cambia.
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, bs, normal } = PN;

  const COLUMNAS = ["ID", "Nombre", "Descripción", "Categoría", "Marca", "Precio", "Stock", "Garantía"];
  const CLAVES = ["id", "nombre", "descripcion", "categoria", "marca", "precio", "stock", "garantia"];
  const SIN_CATEGORIA = "Sin categoría";

  let productos = [];
  let categorias = [];
  let marcas = [];
  let filtro = "";
  let filtroCategoria = "";
  let orden = "menor";
  const pendientes = new Map(); // id → stock nuevo (aún sin guardar)

  /* --- A) Datos --- */
  async function cargarDatos() {
    [productos, categorias, marcas] = await Promise.all([
      PN.api("productos?select=id,nombre,descripcion,precio,stock,garantia,categoria_id,marca_id,creado_en&order=nombre"),
      PN.api("categorias?select=id,nombre&order=nombre"),
      PN.api("marcas?select=id,nombre&order=nombre"),
    ]);
  }
  const nombreCategoria = (id) => categorias.find((c) => c.id === id)?.nombre || SIN_CATEGORIA;
  const nombreMarca = (id) => marcas.find((m) => m.id === id)?.nombre || "";

  // Productos ordenados por categoría (Sin categoría al final) y nombre: así se descargan
  const porCategoria = () => [...productos].sort((a, b) =>
    (a.categoria_id ? 0 : 1) - (b.categoria_id ? 0 : 1)
    || nombreCategoria(a.categoria_id).localeCompare(nombreCategoria(b.categoria_id), "es")
    || a.nombre.localeCompare(b.nombre, "es"));

  /* --- B) Lista --- */
  async function dibujar() {
    pendientes.clear();
    PN.contenido.innerHTML = `
      ${PN.cabecera("Control de inventario",
        "Repón el stock rápido o carga muchos productos a la vez con un archivo de Excel.",
        `<button class="pn-btn" type="button" data-inv="plantilla">${PN.ICONO.bajar} Plantilla</button>
         <button class="pn-btn pn-btn--primario" type="button" data-inv="importar">${PN.ICONO.subir} Importar Excel / PDF</button>
         <input type="file" hidden data-inv="archivo" accept=".xlsx,.xls,.csv,.pdf,application/pdf">`)}
      <div class="pn-tarjeta">
        <div class="pn-tarjeta__barra">
          ${PN.buscador("Buscar producto, marca o categoría", filtro)}
          <label class="pn-selector"><span class="pn-oculto">Categoría</span><select data-inv="categoria"></select></label>
          <label class="pn-selector"><span class="pn-oculto">Ordenar</span>
            <select data-inv="orden">
              <option value="menor">Menor stock primero</option>
              <option value="mayor">Mayor stock primero</option>
              <option value="nombre">Nombre (A–Z)</option>
            </select>
          </label>
          <div class="pn-barra__derecha">
            <button class="pn-btn pn-btn--chico" type="button" data-inv="excel">${PN.ICONO.excel} Excel</button>
            <button class="pn-btn pn-btn--chico" type="button" data-inv="pdf">${PN.ICONO.pdf} PDF</button>
          </div>
        </div>
        <div class="pn-pendientes" data-inv="pendientes" hidden></div>
        <div data-inv="lista">${PN.cargandoHtml("Cargando inventario…")}</div>
      </div>`;

    const raiz = PN.contenido;
    const q = (k) => raiz.querySelector(`[data-inv="${k}"]`);
    q("orden").value = orden;
    raiz.querySelector('[data-campo="buscar"]').addEventListener("input", (e) => { filtro = e.target.value; pintar(); });
    q("categoria").addEventListener("change", (e) => { filtroCategoria = e.target.value; pintar(); });
    q("orden").addEventListener("change", (e) => { orden = e.target.value; pintar(); });
    q("plantilla").addEventListener("click", () => conAviso(descargarPlantilla));
    q("excel").addEventListener("click", () => conAviso(descargarExcel));
    q("pdf").addEventListener("click", () => conAviso(descargarPdf));
    q("importar").addEventListener("click", () => q("archivo").click());
    q("archivo").addEventListener("change", (e) => {
      const archivo = e.target.files[0];
      e.target.value = "";
      if (archivo) conAviso(() => importar(archivo));
    });
    q("lista").addEventListener("click", (e) => {
      const b = e.target.closest("[data-accion]");
      if (!b) return;
      const p = productos.find((x) => x.id === Number(b.dataset.id));
      if (!p) return;
      const actual = pendientes.has(p.id) ? pendientes.get(p.id) : p.stock;
      if (b.dataset.accion === "menos") cambiar(p, Math.max(0, actual - 1));
      if (b.dataset.accion === "mas") cambiar(p, actual + 1);
      if (b.dataset.accion === "actualizar") guardarStock([p.id]);
    });
    q("lista").addEventListener("change", (e) => {
      const input = e.target.closest("[data-stock]");
      if (!input) return;
      const p = productos.find((x) => x.id === Number(input.dataset.stock));
      const n = Math.max(0, Math.floor(Number(input.value) || 0));
      cambiar(p, n);
    });
    q("pendientes").addEventListener("click", (e) => {
      if (e.target.closest('[data-accion="todos"]')) guardarStock([...pendientes.keys()]);
      if (e.target.closest('[data-accion="descartar"]')) { pendientes.clear(); pintar(); }
    });

    try {
      await cargarDatos();
      if (PN.abierto("inventario")) pintar();
    } catch (error) {
      q("lista").innerHTML = PN.errorHtml(error);
    }
  }

  // Ejecuta una acción y muestra el error como aviso
  async function conAviso(accion) {
    try { await accion(); } catch (error) { PN.aviso(error.message, "error"); }
  }

  function cambiar(p, n) {
    if (n === p.stock) pendientes.delete(p.id); else pendientes.set(p.id, n);
    pintar();
  }

  function pintar() {
    const raiz = PN.contenido;
    const lista = raiz.querySelector('[data-inv="lista"]');
    if (!lista) return;

    const select = raiz.querySelector('[data-inv="categoria"]');
    select.innerHTML = `<option value="">Todas las categorías</option>` +
      categorias.map((c) => `<option value="${c.id}">${escapar(c.nombre)}</option>`).join("") +
      `<option value="sin">${SIN_CATEGORIA}</option>`;
    select.value = filtroCategoria;

    // Cambios sin guardar
    const barra = raiz.querySelector('[data-inv="pendientes"]');
    barra.hidden = !pendientes.size;
    barra.innerHTML = `<span>${pendientes.size} cambio${pendientes.size === 1 ? "" : "s"} de stock sin guardar</span>
      <button class="pn-btn pn-btn--chico" type="button" data-accion="descartar">Descartar</button>
      <button class="pn-btn pn-btn--chico pn-btn--primario" type="button" data-accion="todos">Actualizar todos</button>`;

    const q = normal(filtro.trim());
    let filas = productos.filter((p) => {
      if (filtroCategoria === "sin" && p.categoria_id) return false;
      if (filtroCategoria && filtroCategoria !== "sin" && String(p.categoria_id) !== filtroCategoria) return false;
      return !q || normal(`${p.nombre} ${nombreMarca(p.marca_id)} ${nombreCategoria(p.categoria_id)}`).includes(q);
    });
    filas = filas.sort((a, b) => (orden === "menor" ? a.stock - b.stock : orden === "mayor" ? b.stock - a.stock : 0)
      || a.nombre.localeCompare(b.nombre, "es"));

    if (!filas.length) {
      lista.innerHTML = `<p class="pn-vacio">${productos.length ? "Ningún producto coincide." : "Todavía no hay productos."}</p>`;
      return;
    }
    lista.innerHTML = `
      <table class="pn-tabla pn-tabla--inventario">
        <thead><tr><th>Producto</th><th>Categoría</th><th>Marca</th><th>Stock actual</th><th>Nuevo stock</th><th class="pn-tabla__acciones">Guardar</th></tr></thead>
        <tbody>
          ${filas.map((p) => {
            const cambio = pendientes.has(p.id);
            const valor = cambio ? pendientes.get(p.id) : p.stock;
            return `
            <tr class="${cambio ? "is-cambiado" : ""}">
              <td data-titulo="Producto"><strong>${escapar(p.nombre)}</strong></td>
              <td data-titulo="Categoría">${escapar(nombreCategoria(p.categoria_id))}</td>
              <td data-titulo="Marca">${escapar(nombreMarca(p.marca_id))}</td>
              <td data-titulo="Stock actual"><span class="pn-stock pn-stock--${PN.nivelStock(p.stock)}">${p.stock}</span></td>
              <td data-titulo="Nuevo stock">
                <div class="pn-contador">
                  <button type="button" data-accion="menos" data-id="${p.id}" aria-label="Quitar 1 a ${escapar(p.nombre)}">−1</button>
                  <input type="number" min="0" step="1" inputmode="numeric" value="${valor}" data-stock="${p.id}" aria-label="Stock de ${escapar(p.nombre)}">
                  <button type="button" data-accion="mas" data-id="${p.id}" aria-label="Sumar 1 a ${escapar(p.nombre)}">+1</button>
                </div>
              </td>
              <td class="pn-tabla__acciones">
                <button class="pn-btn pn-btn--chico ${cambio ? "pn-btn--primario" : ""}" type="button" data-accion="actualizar" data-id="${p.id}" ${cambio ? "" : "disabled"}>Actualizar</button>
              </td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>`;
  }

  async function guardarStock(ids) {
    let hechos = 0;
    for (const id of ids) {
      if (!pendientes.has(id)) continue;
      const stock = pendientes.get(id);
      try {
        await PN.api(`productos?id=eq.${id}`, { metodo: "PATCH", cuerpo: { stock }, prefer: "return=minimal" });
        const p = productos.find((x) => x.id === id);
        if (p) p.stock = stock;
        pendientes.delete(id);
        hechos++;
      } catch (error) {
        PN.aviso(error.message, "error");
        break;
      }
    }
    if (hechos) PN.aviso(hechos === 1 ? "Stock actualizado." : `${hechos} productos actualizados.`);
    pintar();
  }

  /* --- C) Descargar ---
     El Excel descargado se puede editar y volver a importar tal cual. */
  const filaArchivo = (p) => [p.id, p.nombre, p.descripcion || "", p.categoria_id ? nombreCategoria(p.categoria_id) : SIN_CATEGORIA,
    nombreMarca(p.marca_id), Number(p.precio), p.stock, p.garantia || ""];

  function hojaInstrucciones(XLSX) {
    return XLSX.utils.aoa_to_sheet([
      ["Cómo usar la plantilla de inventario de HOMEVERDE"],
      [],
      ["Columna", "Qué poner"],
      ["ID", "Vacío = producto NUEVO. Con número = se actualiza ese producto (no cambies el ID)."],
      ["Nombre", "Obligatorio en productos nuevos (mínimo 2 letras)."],
      ["Descripción", "Tamaño, tecnología, capacidad… (opcional)."],
      ["Categoría", `Escrita igual que en el panel (mira la hoja "Categorías"). "${SIN_CATEGORIA}" o vacío en un nuevo = no se ve en la tienda.`],
      ["Marca", 'Obligatoria en productos nuevos. Debe existir (mira la hoja "Marcas").'],
      ["Precio", "En bolivianos, solo el número. Ej. 4799 o 4799,50"],
      ["Stock", "Unidades disponibles, número entero 0 o más."],
      ["Garantía", "Ej. 1 año (opcional)."],
      [],
      ["En productos existentes, una celda vacía significa que ese dato NO cambia."],
      ["Antes de aplicar, el panel te muestra todos los cambios y los errores para corregirlos."],
      ["Los descuentos y ofertas no se cargan por archivo: se definen en Productos."],
    ]);
  }

  async function descargarPlantilla() {
    const XLSX = await PN.libreriaExcel();
    const libro = XLSX.utils.book_new();
    const hoja = XLSX.utils.aoa_to_sheet([COLUMNAS]);
    hoja["!cols"] = [6, 36, 44, 20, 18, 12, 8, 14].map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(libro, hoja, "Inventario");
    XLSX.utils.book_append_sheet(libro, hojaInstrucciones(XLSX), "Instrucciones");
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([["Categorías válidas"], ...categorias.map((c) => [c.nombre]), [SIN_CATEGORIA]]), "Categorías");
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([["Marcas válidas"], ...marcas.map((m) => [m.nombre])]), "Marcas");
    XLSX.writeFile(libro, "plantilla-inventario-homeverde.xlsx");
  }

  async function descargarExcel() {
    if (!productos.length) throw new Error("No hay productos para descargar.");
    const XLSX = await PN.libreriaExcel();
    const libro = XLSX.utils.book_new();
    const hoja = XLSX.utils.aoa_to_sheet([COLUMNAS, ...porCategoria().map(filaArchivo)]);
    hoja["!cols"] = [6, 36, 44, 20, 18, 12, 8, 14].map((wch) => ({ wch }));
    hoja["!autofilter"] = { ref: hoja["!ref"] };
    XLSX.utils.book_append_sheet(libro, hoja, "Inventario");
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([
      ["Categoría", "Productos", "Unidades en stock", "Valor del stock (Bs)"],
      ...resumenPorCategoria().map((r) => [r.nombre, r.productos, r.unidades, r.valor]),
    ]), "Resumen por categoría");
    XLSX.utils.book_append_sheet(libro, hojaInstrucciones(XLSX), "Instrucciones");
    XLSX.writeFile(libro, `inventario-homeverde-${PN.hoyArchivo()}.xlsx`);
  }

  function resumenPorCategoria() {
    const grupos = new Map();
    porCategoria().forEach((p) => {
      const nombre = nombreCategoria(p.categoria_id);
      const g = grupos.get(nombre) || { nombre, productos: 0, unidades: 0, valor: 0, lista: [] };
      g.productos++; g.unidades += p.stock; g.valor += p.stock * Number(p.precio); g.lista.push(p);
      grupos.set(nombre, g);
    });
    return [...grupos.values()];
  }

  async function descargarPdf() {
    if (!productos.length) throw new Error("No hay productos para descargar.");
    const { doc, y } = await PN.nuevoPdf("Inventario por categoría", `${productos.length} productos · ${productos.reduce((s, p) => s + p.stock, 0)} unidades en stock`);
    let cursor = y;
    resumenPorCategoria().forEach((g) => {
      if (cursor > doc.internal.pageSize.getHeight() - 40) { doc.addPage(); cursor = 18; }
      // Título del grupo: el importador de PDF lo reconoce por "Categoría:"
      doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(5, 56, 36);
      doc.text(`Categoría: ${g.nombre}`, 14, cursor + 4);
      doc.autoTable({
        ...PN.ESTILO_TABLA_PDF,
        startY: cursor + 7,
        head: [["ID", "Nombre", "Marca", "Precio", "Stock"]],
        body: g.lista.map((p) => [p.id, p.nombre, nombreMarca(p.marca_id), Number(p.precio).toFixed(2), p.stock]),
        columnStyles: { 0: { cellWidth: 14 }, 2: { cellWidth: 32 }, 3: { cellWidth: 26 }, 4: { cellWidth: 16 } },
        didParseCell: (d) => {
          if (d.section === "body" && d.column.index === 4) {
            const n = Number(d.cell.raw);
            if (n < 5) d.cell.styles.textColor = [198, 40, 40];
            else if (n < 10) d.cell.styles.textColor = [160, 110, 0];
            d.cell.styles.fontStyle = "bold";
          }
        },
      });
      doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(90);
      doc.text(`Subtotal ${g.nombre}: ${g.productos} productos · ${g.unidades} unidades`, 14, doc.lastAutoTable.finalY + 5);
      cursor = doc.lastAutoTable.finalY + 12;
    });
    PN.numerarPaginas(doc);
    doc.save(`inventario-homeverde-${PN.hoyArchivo()}.pdf`);
  }

  /* --- D) Importar ---
     Excel/CSV: se lee la hoja "Inventario" (o la primera) y se buscan los títulos de columna.
     PDF: se lee el PDF que descarga este mismo módulo (títulos "Categoría:" y tabla ID · Nombre ·
     Marca · Precio · Stock). Un PDF de otro formato no se puede leer con seguridad. */
  async function importar(archivo) {
    if (archivo.size > 10 * 1024 * 1024) throw new Error("El archivo pesa más de 10 MB.");
    PN.aviso("Leyendo el archivo…");
    await cargarDatos(); // se compara con los datos más recientes
    pintar();
    const filas = /\.pdf$/i.test(archivo.name) || archivo.type === "application/pdf"
      ? await leerPdf(archivo)
      : await leerExcel(archivo);
    revisar(filas, archivo.name);
  }

  async function leerExcel(archivo) {
    const XLSX = await PN.libreriaExcel();
    const libro = XLSX.read(await archivo.arrayBuffer(), { type: "array" });
    const nombreHoja = libro.SheetNames.find((n) => normal(n) === "inventario") || libro.SheetNames[0];
    const matriz = XLSX.utils.sheet_to_json(libro.Sheets[nombreHoja], { header: 1, defval: "", raw: true });
    // Fila de títulos: la primera que tenga "Nombre"
    const iTitulos = matriz.findIndex((fila) => fila.some((c) => normal(c).trim() === "nombre"));
    if (iTitulos < 0) throw new Error("No encontré la fila de títulos (ID, Nombre, Descripción…). Usa la plantilla.");
    const titulos = matriz[iTitulos].map((c) => normal(c).trim());
    const posicion = Object.fromEntries(CLAVES.map((clave, i) => [clave, titulos.indexOf(normal(COLUMNAS[i]))]));
    if (posicion.nombre < 0) throw new Error("Falta la columna “Nombre”.");
    return matriz.slice(iTitulos + 1).map((fila, i) => {
      const dato = { numero: iTitulos + i + 2 };
      CLAVES.forEach((clave) => {
        const v = posicion[clave] >= 0 ? fila[posicion[clave]] : "";
        dato[clave] = typeof v === "string" ? v.trim() : v;
      });
      return dato;
    });
  }

  async function leerPdf(archivo) {
    const pdfjs = await PN.lectorPdf();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) }).promise;
    const filas = [];
    let columnas = null; // [{ clave, x }]
    let categoria = "";
    for (let n = 1; n <= pdf.numPages; n++) {
      const pagina = await pdf.getPage(n);
      const { items } = await pagina.getTextContent();
      // Agrupar los textos por renglón (misma altura)
      const renglones = [];
      items.filter((t) => t.str.trim()).forEach((t) => {
        const x = t.transform[4];
        const y = t.transform[5];
        let r = renglones.find((rr) => Math.abs(rr.y - y) < 2.5);
        if (!r) { r = { y, textos: [] }; renglones.push(r); }
        r.textos.push({ x, str: t.str });
      });
      renglones.sort((a, b) => b.y - a.y).forEach((r) => {
        r.textos.sort((a, b) => a.x - b.x);
        const linea = r.textos.map((t) => t.str).join(" ").trim();
        if (/^Categor[ií]a:/i.test(linea)) { categoria = linea.replace(/^Categor[ií]a:\s*/i, "").trim(); return; }
        if (/^(HOMEVERDE · Página|Subtotal|Generado)/i.test(linea)) return;
        const normales = r.textos.map((t) => normal(t.str).trim());
        if (normales.includes("id") && normales.includes("nombre")) {
          const mapa = { id: "id", nombre: "nombre", marca: "marca", precio: "precio", stock: "stock" };
          columnas = r.textos.map((t) => ({ clave: mapa[normal(t.str).trim()], x: t.x })).filter((c) => c.clave);
          return;
        }
        if (!columnas) return;
        const dato = { numero: filas.length + 1, categoria };
        r.textos.forEach((t) => {
          const col = [...columnas].reverse().find((c) => t.x >= c.x - 3) || columnas[0];
          dato[col.clave] = `${dato[col.clave] ? `${dato[col.clave]} ` : ""}${t.str}`.trim();
        });
        // Renglón sin ID = continuación de un nombre largo del renglón anterior
        if (!dato.id && filas.length && !dato.precio && !dato.stock) {
          const anterior = filas[filas.length - 1];
          anterior.nombre = `${anterior.nombre} ${dato.nombre || ""}`.trim();
          return;
        }
        filas.push(dato);
      });
    }
    if (!columnas) throw new Error("Este PDF no tiene el formato del inventario de HOMEVERDE. Usa el PDF que descarga este módulo o la plantilla de Excel.");
    return filas;
  }

  /* --- E) Revisar antes de aplicar --- */
  // "4.799,50" · "4799.50" · "Bs 4799" · 4799.5 → 4799.5
  function numero(v) {
    if (typeof v === "number") return v;
    let t = String(v).replace(/bs\.?/i, "").replace(/\s/g, "");
    if (!t) return NaN;
    if (t.includes(",") && t.includes(".")) t = t.replace(/\./g, "").replace(",", ".");
    else if (t.includes(",")) t = t.replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return Number(t);
  }
  const vacio = (v) => v === undefined || v === null || String(v).trim() === "";

  let revision = []; // filas revisadas: { numero, tipo, nombre, cambios, errores, datos }

  function revisar(filas, nombreArchivo) {
    const porNombreCat = new Map(categorias.map((c) => [normal(c.nombre).trim(), c.id]));
    const porNombreMarca = new Map(marcas.map((m) => [normal(m.nombre).trim(), m.id]));
    const idsVistos = new Set();

    revision = filas
      .filter((f) => CLAVES.some((k) => !vacio(f[k])))
      .map((f) => {
        const errores = [];
        const datos = {};
        let actual = null;

        if (!vacio(f.id)) {
          const id = Number(f.id);
          actual = productos.find((p) => p.id === id);
          if (!Number.isInteger(id) || !actual) errores.push(`No existe un producto con ID ${f.id}.`);
          else if (idsVistos.has(id)) errores.push(`El ID ${id} está repetido en el archivo.`);
          idsVistos.add(id);
        }
        if (!vacio(f.nombre)) {
          const t = String(f.nombre).trim();
          if (t.length < 2 || t.length > 160) errores.push("El nombre debe tener entre 2 y 160 letras.");
          datos.nombre = t;
        } else if (!actual) errores.push("Falta el nombre.");
        if (!vacio(f.descripcion)) datos.descripcion = String(f.descripcion).trim();
        if (!vacio(f.garantia)) datos.garantia = String(f.garantia).trim();
        if (!vacio(f.categoria)) {
          const clave = normal(f.categoria).trim();
          if (clave === normal(SIN_CATEGORIA)) datos.categoria_id = null;
          else if (porNombreCat.has(clave)) datos.categoria_id = porNombreCat.get(clave);
          else errores.push(`La categoría “${f.categoria}” no existe. Créala primero en Categorías y Marcas.`);
        }
        if (!vacio(f.marca)) {
          const clave = normal(f.marca).trim();
          if (porNombreMarca.has(clave)) datos.marca_id = porNombreMarca.get(clave);
          else errores.push(`La marca “${f.marca}” no existe. Créala primero en Categorías y Marcas.`);
        } else if (!actual) errores.push("Falta la marca.");
        if (!vacio(f.precio)) {
          const n = numero(f.precio);
          if (!(n >= 0)) errores.push(`Precio no válido: “${f.precio}”.`);
          else datos.precio = Math.round(n * 100) / 100;
        } else if (!actual) errores.push("Falta el precio.");
        if (!vacio(f.stock)) {
          const n = numero(f.stock);
          if (!Number.isInteger(n) || n < 0) errores.push(`Stock no válido: “${f.stock}” (número entero, 0 o más).`);
          else datos.stock = n;
        } else if (!actual) datos.stock = 0;

        // Qué cambia en un producto existente
        const cambios = [];
        if (actual && !errores.length) {
          const etiquetas = { nombre: "Nombre", descripcion: "Descripción", garantia: "Garantía", categoria_id: "Categoría", marca_id: "Marca", precio: "Precio", stock: "Stock" };
          const mostrar = (k, v) => (k === "categoria_id" ? nombreCategoria(v) : k === "marca_id" ? nombreMarca(v) : k === "precio" ? bs(v) : v ?? "—");
          Object.keys(datos).forEach((k) => {
            const antes = k === "precio" ? Number(actual[k]) : actual[k] ?? (k === "descripcion" ? "" : null);
            if (antes === datos[k] || (antes ?? "") === (datos[k] ?? "")) { delete datos[k]; return; }
            cambios.push(`${etiquetas[k]}: ${mostrar(k, antes)} → ${mostrar(k, datos[k])}`);
          });
        }
        const tipo = errores.length ? "error" : !actual ? "nuevo" : cambios.length ? "actualizar" : "igual";
        return { numero: f.numero, tipo, id: actual?.id, nombre: datos.nombre || actual?.nombre || f.nombre || "—", cambios, errores, datos };
      });

    const cuenta = (t) => revision.filter((r) => r.tipo === t).length;
    const errores = cuenta("error");
    const aplicar = cuenta("nuevo") + cuenta("actualizar");
    const ETIQUETA = { nuevo: ["Nuevo", "verde"], actualizar: ["Actualizar", "azul"], igual: ["Sin cambios", "gris"], error: ["Error", "rojo"] };

    PN.ventana({
      titulo: "Revisar importación",
      ancho: "grande",
      textoGuardar: errores ? "Corrige los errores" : `Aplicar ${aplicar} cambio${aplicar === 1 ? "" : "s"}`,
      html: `
        <p class="pn-dialogo__ayuda">Archivo: <strong>${escapar(nombreArchivo)}</strong> · ${revision.length} fila${revision.length === 1 ? "" : "s"} con datos.
          Nada se guarda hasta que pulses “Aplicar”.</p>
        <div class="pn-resumen pn-resumen--chico">
          <div class="pn-resumen__item pn-resumen__item--verde"><span class="pn-resumen__numero">${cuenta("nuevo")}</span><span class="pn-resumen__texto">Nuevos</span></div>
          <div class="pn-resumen__item pn-resumen__item--azul"><span class="pn-resumen__numero">${cuenta("actualizar")}</span><span class="pn-resumen__texto">Se actualizan</span></div>
          <div class="pn-resumen__item pn-resumen__item--gris"><span class="pn-resumen__numero">${cuenta("igual")}</span><span class="pn-resumen__texto">Sin cambios</span></div>
          <div class="pn-resumen__item pn-resumen__item--rojo"><span class="pn-resumen__numero">${errores}</span><span class="pn-resumen__texto">Con errores</span></div>
        </div>
        ${errores ? '<p class="pn-dialogo__fallo">Hay filas con errores. Corrígelas en el archivo y vuelve a importarlo: no se aplicará nada mientras haya errores.</p>' : ""}
        ${revision.length ? `
        <div class="pn-tabla-caja">
          <table class="pn-tabla pn-tabla--compacta">
            <thead><tr><th>Fila</th><th>Estado</th><th>Producto</th><th>Detalle</th></tr></thead>
            <tbody>
              ${[...revision].sort((a, b) => (a.tipo === "error" ? -1 : 0) - (b.tipo === "error" ? -1 : 0)).map((r) => `
                <tr>
                  <td data-titulo="Fila">${r.numero}</td>
                  <td data-titulo="Estado"><span class="pn-etiqueta pn-etiqueta--${ETIQUETA[r.tipo][1]}">${ETIQUETA[r.tipo][0]}</span></td>
                  <td data-titulo="Producto">${r.id ? `<small>ID ${r.id}</small> ` : ""}${escapar(r.nombre)}</td>
                  <td data-titulo="Detalle" class="pn-celda-detalle">${
                    r.tipo === "error" ? r.errores.map((e) => `<span class="pn-texto-rojo">${escapar(e)}</span>`).join("<br>")
                    : r.tipo === "nuevo" ? escapar(`${nombreMarca(r.datos.marca_id)} · ${bs(r.datos.precio)} · Stock ${r.datos.stock} · ${r.datos.categoria_id ? nombreCategoria(r.datos.categoria_id) : SIN_CATEGORIA}`)
                    : r.cambios.map(escapar).join("<br>") || "—"}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>` : '<p class="pn-vacio">El archivo no tiene filas con datos.</p>'}`,
      alAbrir: () => { PN.$("ventana-guardar").disabled = Boolean(errores) || !aplicar; },
      alGuardar: aplicarRevision,
    });
  }

  /* --- F) Aplicar --- */
  async function aplicarRevision() {
    if (revision.some((r) => r.tipo === "error")) throw new Error("Corrige los errores del archivo antes de aplicar.");
    const nuevos = revision.filter((r) => r.tipo === "nuevo").map((r) => ({
      nombre: r.datos.nombre,
      descripcion: r.datos.descripcion || "",
      categoria_id: r.datos.categoria_id ?? null,
      marca_id: r.datos.marca_id,
      precio: r.datos.precio,
      stock: r.datos.stock ?? 0,
      garantia: r.datos.garantia || null,
    }));
    const cambios = revision.filter((r) => r.tipo === "actualizar");
    const boton = PN.$("ventana-guardar");
    if (nuevos.length) {
      boton.textContent = `Creando ${nuevos.length} productos…`;
      await PN.api("productos", { metodo: "POST", cuerpo: nuevos, prefer: "return=minimal" });
    }
    let hechos = 0;
    try {
      for (const r of cambios) {
        boton.textContent = `Actualizando ${++hechos} de ${cambios.length}…`;
        await PN.api(`productos?id=eq.${r.id}`, { metodo: "PATCH", cuerpo: r.datos, prefer: "return=minimal" });
      }
    } catch (error) {
      await recargar();
      throw new Error(`Se crearon ${nuevos.length} productos y se actualizaron ${hechos - 1}, pero se detuvo: ${error.message}`);
    }
    PN.aviso(`Importación lista: ${nuevos.length} nuevo${nuevos.length === 1 ? "" : "s"} y ${cambios.length} actualizado${cambios.length === 1 ? "" : "s"}.`);
    revision = [];
    await recargar();
  }

  async function recargar() {
    try {
      await cargarDatos();
      if (PN.abierto("inventario")) pintar();
    } catch (error) {
      PN.aviso(error.message, "error");
    }
  }

  PN.modulo("inventario", dibujar);
})();
