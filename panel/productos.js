/* =============================================================
   HOMEVERDE — Panel · Módulo PRODUCTOS
   Lo ven: Administrador Principal y Gestor de Inventario.
   A) Datos (productos, categorías y marcas)
   B) Lista con buscador (nombre, marca, categoría o descripción)
   C) Ventana nuevo / editar producto (doble precio, fotos)
   D) Guardar (producto + fotos en Storage)
   E) Eliminar (con "¿Estás seguro?")
   Reglas que también cuida la base de datos:
   · Descuento, "Mostrar descuento", Oferta del día y Plantilla C: solo el Administrador Principal.
   · Máximo 5 fotos por producto, 4 ofertas del día y 4 elegidos de Plantilla C por categoría.
   · Sin categoría = el producto no se ve en la tienda.
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, bs, normal } = PN;

  const MAX_FOTOS = 5;
  const POR_PAGINA = 60;

  let productos = [];
  let categorias = [];
  let marcas = [];
  let filtro = "";
  let filtroCategoria = "";
  let mostrando = POR_PAGINA;

  /* --- A) Datos --- */
  async function cargarDatos() {
    [productos, categorias, marcas] = await Promise.all([
      PN.api("productos?select=id,nombre,descripcion,precio,precio_descuento,mostrar_descuento,en_oferta_dia," +
        "elegido_plantilla_c,stock,garantia,categoria_id,marca_id,es_prueba,creado_en," +
        "fotos:producto_fotos(id,ruta,es_portada,orden)&order=nombre"),
      PN.api("categorias?select=id,nombre,plantilla,seleccion_c&order=nombre"),
      PN.api("marcas?select=id,nombre,logo&order=nombre"),
    ]);
    productos.forEach((p) => p.fotos.sort((a, b) => (b.es_portada - a.es_portada) || (a.orden - b.orden)));
  }
  const nombreCategoria = (id) => categorias.find((c) => c.id === id)?.nombre || "";
  const nombreMarca = (id) => marcas.find((m) => m.id === id)?.nombre || "";
  const fotoPortada = (p) => PN.urlArchivo(p.fotos[0]?.ruta, "productos");

  /* --- B) Lista --- */
  async function dibujar() {
    mostrando = POR_PAGINA;
    PN.contenido.innerHTML = `
      ${PN.cabecera("Productos",
        "Busca, crea y edita los productos de la tienda. Los que quedan <strong>sin categoría</strong> no se muestran en la tienda.",
        `<button class="pn-btn pn-btn--primario" type="button" data-pr="nuevo">${PN.ICONO.mas} Nuevo producto</button>`)}
      <div class="pn-resumen" data-pr="resumen"></div>
      <div class="pn-tarjeta">
        <div class="pn-tarjeta__barra">
          ${PN.buscador("Buscar por nombre, marca, categoría o descripción", filtro)}
          <label class="pn-selector">
            <span class="pn-oculto">Filtrar por categoría</span>
            <select data-pr="categoria"></select>
          </label>
        </div>
        <div data-pr="lista">${PN.cargandoHtml("Cargando productos…")}</div>
      </div>`;

    const raiz = PN.contenido;
    raiz.querySelector('[data-campo="buscar"]').addEventListener("input", (e) => {
      filtro = e.target.value; mostrando = POR_PAGINA; pintar();
    });
    raiz.querySelector('[data-pr="categoria"]').addEventListener("change", (e) => {
      filtroCategoria = e.target.value; mostrando = POR_PAGINA; pintar();
    });
    raiz.querySelector('[data-pr="nuevo"]').addEventListener("click", () => abrirProducto());
    raiz.querySelector('[data-pr="lista"]').addEventListener("click", (e) => {
      const b = e.target.closest("[data-accion]");
      if (!b) return;
      if (b.dataset.accion === "mas") { mostrando += POR_PAGINA; pintar(); return; }
      const p = productos.find((x) => String(x.id) === b.dataset.id);
      if (!p) return;
      if (b.dataset.accion === "editar") abrirProducto(p);
      if (b.dataset.accion === "eliminar") eliminar(p);
    });

    try {
      await cargarDatos();
      if (!PN.abierto("productos")) return;
      pintar();
    } catch (error) {
      raiz.querySelector('[data-pr="lista"]').innerHTML = PN.errorHtml(error);
    }
  }

  function pintar() {
    const raiz = PN.contenido;
    const lista = raiz.querySelector('[data-pr="lista"]');
    if (!lista) return;

    // Filtro de categoría (con contador)
    const select = raiz.querySelector('[data-pr="categoria"]');
    const sinCat = productos.filter((p) => !p.categoria_id).length;
    select.innerHTML = `<option value="">Todas las categorías (${productos.length})</option>` +
      categorias.map((c) => `<option value="${c.id}">${escapar(c.nombre)} (${productos.filter((p) => p.categoria_id === c.id).length})</option>`).join("") +
      `<option value="sin">Sin categoría (${sinCat})</option>`;
    select.value = filtroCategoria;

    // Resumen
    const agotados = productos.filter((p) => p.stock === 0).length;
    const bajos = productos.filter((p) => p.stock > 0 && p.stock < 5).length;
    raiz.querySelector('[data-pr="resumen"]').innerHTML = `
      <div class="pn-resumen__item"><span class="pn-resumen__numero">${productos.length}</span><span class="pn-resumen__texto">Productos</span></div>
      <div class="pn-resumen__item pn-resumen__item--rojo"><span class="pn-resumen__numero">${agotados}</span><span class="pn-resumen__texto">Agotados</span></div>
      <div class="pn-resumen__item pn-resumen__item--oro"><span class="pn-resumen__numero">${bajos}</span><span class="pn-resumen__texto">Stock bajo (menos de 5)</span></div>
      <div class="pn-resumen__item pn-resumen__item--gris"><span class="pn-resumen__numero">${sinCat}</span><span class="pn-resumen__texto">Sin categoría</span></div>`;

    // Buscar
    const q = normal(filtro.trim());
    let filas = productos;
    if (filtroCategoria === "sin") filas = filas.filter((p) => !p.categoria_id);
    else if (filtroCategoria) filas = filas.filter((p) => String(p.categoria_id) === filtroCategoria);
    if (q) {
      filas = filas.filter((p) => normal(
        `${p.nombre} ${p.descripcion} ${nombreMarca(p.marca_id)} ${nombreCategoria(p.categoria_id) || "sin categoria"}`,
      ).includes(q));
    }

    if (!filas.length) {
      lista.innerHTML = `<p class="pn-vacio">${q || filtroCategoria ? "Ningún producto coincide con la búsqueda." : "Todavía no hay productos. Crea el primero con “Nuevo producto”."}</p>`;
      return;
    }

    const visibles = filas.slice(0, mostrando);
    lista.innerHTML = `
      <table class="pn-tabla pn-tabla--productos">
        <thead><tr>
          <th>Imagen</th><th>Producto</th><th>Categoría</th><th>Marca</th><th>Precio</th><th>Stock</th>
          <th class="pn-tabla__acciones">Acciones</th>
        </tr></thead>
        <tbody>
          ${visibles.map((p) => `
          <tr>
            <td data-titulo="Imagen"><img class="pn-miniatura" src="${escapar(fotoPortada(p))}" alt="" loading="lazy" width="56" height="56"></td>
            <td data-titulo="Producto" class="pn-celda-producto">
              <strong>${escapar(p.nombre)}</strong>
              ${p.descripcion ? `<small>${escapar(p.descripcion)}</small>` : ""}
              <span class="pn-etiquetas">
                ${p.en_oferta_dia ? '<span class="pn-etiqueta pn-etiqueta--oro">Oferta del día</span>' : ""}
                ${p.elegido_plantilla_c ? '<span class="pn-etiqueta">Plantilla C</span>' : ""}
                ${p.es_prueba ? '<span class="pn-etiqueta pn-etiqueta--gris">Prueba</span>' : ""}
              </span>
            </td>
            <td data-titulo="Categoría">${p.categoria_id ? escapar(nombreCategoria(p.categoria_id)) : '<span class="pn-etiqueta pn-etiqueta--rojo">Sin categoría</span>'}</td>
            <td data-titulo="Marca">${escapar(nombreMarca(p.marca_id))}</td>
            <td data-titulo="Precio" class="pn-celda-precio">
              ${p.mostrar_descuento && p.precio_descuento != null
                ? `<s>${bs(p.precio)}</s><strong class="pn-precio-oferta">${bs(p.precio_descuento)}</strong>`
                : `<strong>${bs(p.precio)}</strong>`}
            </td>
            <td data-titulo="Stock"><span class="pn-stock pn-stock--${PN.nivelStock(p.stock)}">${p.stock}</span></td>
            <td class="pn-tabla__acciones">
              <button class="pn-btn pn-btn--chico" type="button" data-accion="editar" data-id="${p.id}">Editar</button>
              <button class="pn-btn pn-btn--chico pn-btn--peligro-suave" type="button" data-accion="eliminar" data-id="${p.id}">Eliminar</button>
            </td>
          </tr>`).join("")}
        </tbody>
      </table>
      ${filas.length > mostrando
        ? `<div class="pn-mas"><button class="pn-btn" type="button" data-accion="mas">Mostrar más (${filas.length - mostrando} restantes)</button></div>`
        : ""}`;
  }

  /* --- C) Ventana nuevo / editar ---
     Fotos: las que ya tenía (se pueden quitar o elegir como portada) y las nuevas (se
     suben al guardar, convertidas a WebP). La primera de la lista es la portada. */
  let editando = null;
  let fotos = []; // [{ id?, ruta?, url, blob?, nueva: bool }]
  let fotosQuitadas = [];

  function abrirProducto(p = null) {
    if (!marcas.length) {
      PN.aviso("Primero crea una marca en “Categorías y Marcas”.", "error");
      return;
    }
    editando = p;
    fotosQuitadas = [];
    fotos = (p?.fotos || []).map((f) => ({ id: f.id, ruta: f.ruta, url: PN.urlArchivo(f.ruta, "productos"), nueva: false }));
    const admin = PN.esAdmin();
    const bloqueo = admin ? "" : "disabled";

    PN.ventana({
      titulo: p ? "Editar producto" : "Nuevo producto",
      ancho: "grande",
      textoGuardar: p ? "Guardar cambios" : "Crear producto",
      html: `
        <div class="pn-form-columnas">
          <div class="pn-form-col">
            <label class="pn-campo">
              <span>Nombre del producto</span>
              <input name="nombre" type="text" maxlength="160" required value="${escapar(p?.nombre)}">
            </label>
            <label class="pn-campo">
              <span>Descripción (tamaño, tecnología, capacidad…)</span>
              <textarea name="descripcion" rows="4" maxlength="2000">${escapar(p?.descripcion)}</textarea>
            </label>
            <div class="pn-fila-campos">
              <label class="pn-campo">
                <span>Categoría</span>
                <select name="categoria_id">
                  <option value="">Sin categoría (no se ve en la tienda)</option>
                  ${categorias.map((c) => `<option value="${c.id}" ${p?.categoria_id === c.id ? "selected" : ""}>${escapar(c.nombre)}</option>`).join("")}
                </select>
              </label>
              <label class="pn-campo">
                <span>Marca</span>
                <select name="marca_id" required>
                  <option value="">Elige la marca</option>
                  ${marcas.map((m) => `<option value="${m.id}" ${p?.marca_id === m.id ? "selected" : ""}>${escapar(m.nombre)}</option>`).join("")}
                </select>
              </label>
            </div>
            <div class="pn-fila-campos">
              <label class="pn-campo">
                <span>Stock (unidades)</span>
                <input name="stock" type="number" min="0" step="1" inputmode="numeric" required value="${p?.stock ?? 0}">
              </label>
              <label class="pn-campo">
                <span>Garantía</span>
                <input name="garantia" type="text" maxlength="80" placeholder="Ej. 1 año" value="${escapar(p?.garantia)}">
              </label>
            </div>
          </div>

          <div class="pn-form-col">
            <fieldset class="pn-grupo">
              <legend>Precios (Bs)</legend>
              <div class="pn-fila-campos">
                <label class="pn-campo">
                  <span>Precio actual</span>
                  <input name="precio" type="number" min="0" step="0.01" inputmode="decimal" required value="${p?.precio ?? ""}">
                </label>
                <label class="pn-campo">
                  <span>Precio con descuento</span>
                  <input name="precio_descuento" type="number" min="0" step="0.01" inputmode="decimal" ${bloqueo} value="${p?.precio_descuento ?? ""}">
                </label>
              </div>
              <label class="pn-interruptor">
                <input type="checkbox" name="mostrar_descuento" ${p?.mostrar_descuento ? "checked" : ""} ${bloqueo}>
                <span class="pn-interruptor__pista" aria-hidden="true"></span>
                <span>Mostrar descuento en la tienda</span>
              </label>
              <label class="pn-interruptor">
                <input type="checkbox" name="en_oferta_dia" ${p?.en_oferta_dia ? "checked" : ""} ${bloqueo}>
                <span class="pn-interruptor__pista" aria-hidden="true"></span>
                <span>Oferta del día (máximo 4)</span>
              </label>
              <label class="pn-interruptor" data-pr="campo-c">
                <input type="checkbox" name="elegido_plantilla_c" ${p?.elegido_plantilla_c ? "checked" : ""} ${bloqueo}>
                <span class="pn-interruptor__pista" aria-hidden="true"></span>
                <span>Elegido para la Plantilla C de su categoría (máximo 4)</span>
              </label>
              ${admin ? "" : '<p class="pn-nota">Los descuentos, ofertas del día y la Plantilla C los define el Administrador Principal.</p>'}
            </fieldset>

            <fieldset class="pn-grupo">
              <legend>Fotos (hasta ${MAX_FOTOS})</legend>
              <div class="pn-fotos" data-pr="fotos"></div>
              <p class="pn-nota">La primera foto es la portada. Se guardan en formato WebP. Sin fotos, la tienda muestra el logo de Home Verde.</p>
              <input type="file" accept="image/*" multiple hidden data-pr="archivo">
            </fieldset>
          </div>
        </div>`,
      alAbrir: (form) => {
        pintarFotos(form);
        form.querySelector('[data-pr="archivo"]').addEventListener("change", (e) => agregarFotos(form, e.target));
        form.querySelector('[data-pr="fotos"]').addEventListener("click", (e) => accionFoto(form, e));
      },
      alGuardar: guardar,
    });
  }

  function pintarFotos(form) {
    const caja = form.querySelector('[data-pr="fotos"]');
    caja.innerHTML = fotos.map((f, i) => `
      <figure class="pn-foto ${i === 0 ? "is-portada" : ""}">
        <img src="${escapar(f.url)}" alt="Foto ${i + 1}">
        ${i === 0 ? '<span class="pn-foto__portada">Portada</span>'
                  : `<button type="button" class="pn-foto__btn" data-foto="portada" data-i="${i}" title="Usar como portada">★</button>`}
        <button type="button" class="pn-foto__btn pn-foto__btn--quitar" data-foto="quitar" data-i="${i}" aria-label="Quitar foto ${i + 1}">✕</button>
      </figure>`).join("") +
      (fotos.length < MAX_FOTOS
        ? `<button type="button" class="pn-foto pn-foto--agregar" data-foto="agregar">${PN.ICONO.mas}<span>Agregar foto</span></button>`
        : "");
  }

  async function agregarFotos(form, input) {
    const archivos = [...input.files].slice(0, MAX_FOTOS - fotos.length);
    input.value = "";
    for (const archivo of archivos) {
      try {
        const blob = await PN.aWebp(archivo);
        fotos.push({ blob, url: URL.createObjectURL(blob), nueva: true });
      } catch (error) {
        PN.falloVentana(error.message);
      }
    }
    pintarFotos(form);
  }

  function accionFoto(form, e) {
    const b = e.target.closest("[data-foto]");
    if (!b) return;
    if (b.dataset.foto === "agregar") { form.querySelector('[data-pr="archivo"]').click(); return; }
    const i = Number(b.dataset.i);
    if (b.dataset.foto === "quitar") {
      const [f] = fotos.splice(i, 1);
      if (!f.nueva) fotosQuitadas.push(f);
    }
    if (b.dataset.foto === "portada") fotos.unshift(...fotos.splice(i, 1));
    pintarFotos(form);
  }

  /* --- D) Guardar ---
     1) Producto (nuevo o cambios)  2) Quita fotos borradas  3) Sube las nuevas
     4) Ordena las fotos y marca la portada */
  async function guardar(form) {
    const d = Object.fromEntries(new FormData(form));
    const admin = PN.esAdmin();
    const nombre = (d.nombre || "").trim();
    const precio = Number(d.precio);
    const stock = Number(d.stock);
    if (nombre.length < 2) throw new Error("Escribe el nombre del producto (mínimo 2 letras).");
    if (!d.marca_id) throw new Error("Elige la marca del producto.");
    if (d.precio === "" || !(precio >= 0)) throw new Error("Escribe un precio válido.");
    if (!Number.isInteger(stock) || stock < 0) throw new Error("El stock debe ser un número entero, 0 o más.");

    const fila = {
      nombre,
      descripcion: (d.descripcion || "").trim(),
      categoria_id: d.categoria_id ? Number(d.categoria_id) : null,
      marca_id: Number(d.marca_id),
      precio,
      stock,
      garantia: (d.garantia || "").trim() || null,
    };
    if (admin) {
      const desc = d.precio_descuento === "" ? null : Number(d.precio_descuento);
      fila.precio_descuento = desc;
      fila.mostrar_descuento = Boolean(d.mostrar_descuento);
      fila.en_oferta_dia = Boolean(d.en_oferta_dia);
      fila.elegido_plantilla_c = Boolean(d.elegido_plantilla_c) && Boolean(fila.categoria_id);
      if (fila.mostrar_descuento && !(desc >= 0 && desc < precio)) {
        throw new Error("Para mostrar el descuento, el precio con descuento debe ser menor al precio actual.");
      }
    }

    // 1) Producto
    let id = editando?.id;
    if (editando) {
      await PN.api(`productos?id=eq.${id}`, { metodo: "PATCH", cuerpo: fila, prefer: "return=minimal" });
    } else {
      const [nuevo] = await PN.api("productos?select=id", { metodo: "POST", cuerpo: fila, prefer: "return=representation" });
      id = nuevo.id;
    }

    // 2) Fotos quitadas
    if (fotosQuitadas.length) {
      await PN.api(`producto_fotos?id=in.(${fotosQuitadas.map((f) => f.id).join(",")})`, { metodo: "DELETE", prefer: "return=minimal" });
      await PN.borrarArchivos("productos", fotosQuitadas.map((f) => f.ruta));
      fotosQuitadas = [];
    }

    // 3) Fotos nuevas
    try {
      for (const [i, f] of fotos.entries()) {
        if (!f.nueva) continue;
        const ruta = `${id}/${Date.now()}-${i}.webp`;
        await PN.subirArchivo("productos", ruta, f.blob, "image/webp");
        const [fila] = await PN.api("producto_fotos?select=id", {
          metodo: "POST", cuerpo: { producto_id: id, ruta, orden: i }, prefer: "return=representation",
        });
        Object.assign(f, { id: fila.id, ruta, nueva: false });
      }

      // 4) Orden y portada (primero se quita la portada anterior: solo puede haber una)
      if (fotos.length) {
        await PN.api(`producto_fotos?producto_id=eq.${id}&es_portada=is.true`, { metodo: "PATCH", cuerpo: { es_portada: false }, prefer: "return=minimal" });
        for (const [i, f] of fotos.entries()) {
          await PN.api(`producto_fotos?id=eq.${f.id}`, { metodo: "PATCH", cuerpo: { orden: i, es_portada: i === 0 }, prefer: "return=minimal" });
        }
      }
    } catch (error) {
      // El producto ya quedó guardado: se avisa del problema con las fotos
      editando = productos.find((x) => x.id === id) || { id };
      await recargar();
      throw new Error(`El producto se guardó, pero hubo un problema con las fotos: ${error.message}`);
    }

    PN.aviso(editando ? "Producto actualizado." : `“${nombre}” quedó creado.`);
    await recargar();
    return true;
  }

  async function recargar() {
    try {
      await cargarDatos();
      if (PN.abierto("productos")) pintar();
    } catch (error) {
      PN.aviso(error.message, "error");
    }
  }

  /* --- E) Eliminar --- */
  async function eliminar(p) {
    const ok = await PN.confirmar({
      titulo: "¿Eliminar producto?",
      texto: `“${p.nombre}” y sus fotos se borrarán de la tienda. Los pedidos anteriores conservan su nombre y precio.`,
      si: "Sí, eliminar",
    });
    if (!ok) return;
    try {
      await PN.api(`productos?id=eq.${p.id}`, { metodo: "DELETE", prefer: "return=minimal" });
      await PN.borrarArchivos("productos", p.fotos.map((f) => f.ruta));
      PN.aviso(`“${p.nombre}” fue eliminado.`);
      await recargar();
    } catch (error) {
      PN.aviso(error.message, "error");
    }
  }

  PN.modulo("productos", dibujar);
})();
