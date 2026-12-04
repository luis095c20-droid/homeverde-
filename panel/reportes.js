/* =============================================================
   HOMEVERDE — Panel · Módulo REPORTES
   Lo ven: Administrador Principal y Gestor de Pedidos.
   A) Tarjetas: ventas confirmadas, ventas pendientes y cuántos pedidos hay por estado
   B) Pestañas:
      · Pedidos: por rango de fechas, estado y departamento (los dos cargos)
      · Inventario: por fecha de registro y nivel de stock (solo Administrador Principal)
      · Rendimiento por categoría: productos, unidades vendidas y total en Bs (solo Administrador)
   C) Imprimir, exportar a PDF y exportar a Excel (lo que se ve en la tabla)
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, bs } = PN;

  const NIVELES = {
    "": "Todos los niveles",
    agotado: "Agotados (0)",
    rojo: "Stock bajo (1 a 4)",
    oro: "Stock medio (5 a 9)",
    ok: "Stock normal (10 o más)",
  };

  let pestaña = "pedidos";
  const f = { desde: "", hasta: "", estado: "", depto: "", regDesde: "", regHasta: "", nivel: "", catDesde: "", catHasta: "" };
  let actual = null; // { titulo, subtitulo, columnas, filas, numericas, pie, archivo }

  // Inicio y fin de un día en hora de Bolivia (UTC−4) para filtrar en la base de datos
  const inicioDia = (d) => encodeURIComponent(`${d}T00:00:00-04:00`);
  const finDia = (d) => encodeURIComponent(`${d}T23:59:59.999-04:00`);

  async function dibujar() {
    const admin = PN.esAdmin();
    if (!admin) pestaña = "pedidos";
    PN.contenido.innerHTML = `
      ${PN.cabecera("Reportes", "Filtra, revisa y exporta la información de la tienda.")}
      <div class="pn-datos" data-re="resumen">${PN.cargandoHtml()}</div>
      <div class="pn-pestanas" role="tablist">
        <button class="pn-pestana" type="button" role="tab" data-pestana="pedidos">Pedidos</button>
        ${admin ? `
        <button class="pn-pestana" type="button" role="tab" data-pestana="inventario">Inventario</button>
        <button class="pn-pestana" type="button" role="tab" data-pestana="categorias">Rendimiento por categoría</button>` : ""}
      </div>
      <div class="pn-tarjeta pn-reporte">
        <div class="pn-tarjeta__barra pn-reporte__filtros" data-re="filtros"></div>
        <div class="pn-tarjeta__barra pn-reporte__exportar">
          <span data-re="conteo"></span>
          <div class="pn-barra__derecha">
            <button class="pn-btn pn-btn--chico" type="button" data-re="imprimir">${PN.ICONO.imprimir} Imprimir</button>
            <button class="pn-btn pn-btn--chico" type="button" data-re="pdf">${PN.ICONO.pdf} PDF</button>
            <button class="pn-btn pn-btn--chico" type="button" data-re="excel">${PN.ICONO.excel} Excel</button>
          </div>
        </div>
        <div class="pn-reporte__imprimible" data-re="tabla">${PN.cargandoHtml()}</div>
      </div>`;

    const raiz = PN.contenido;
    raiz.querySelector(".pn-pestanas").addEventListener("click", (e) => {
      const b = e.target.closest("[data-pestana]");
      if (b) { pestaña = b.dataset.pestana; pintarPestana(); }
    });
    raiz.querySelector('[data-re="filtros"]').addEventListener("change", (e) => {
      const campo = e.target.dataset.filtro;
      if (!campo) return;
      f[campo] = e.target.value;
      generar();
    });
    const exportar = (fn) => async () => {
      if (!actual?.filas.length) { PN.aviso("No hay datos para exportar con estos filtros.", "error"); return; }
      try { await fn(); } catch (error) { PN.aviso(error.message, "error"); }
    };
    raiz.querySelector('[data-re="imprimir"]').addEventListener("click", exportar(imprimir));
    raiz.querySelector('[data-re="pdf"]').addEventListener("click", exportar(exportarPdf));
    raiz.querySelector('[data-re="excel"]').addEventListener("click", exportar(exportarExcel));

    cargarResumen();
    pintarPestana();
  }

  /* --- A) Tarjetas de resumen --- */
  async function cargarResumen() {
    const caja = PN.contenido.querySelector('[data-re="resumen"]');
    try {
      const pedidos = await PN.api("pedidos?select=estado,total");
      if (!PN.abierto("reportes")) return;
      const confirmadas = pedidos.filter((p) => PN.ESTADOS_VENTA.includes(p.estado));
      const pendientes = pedidos.filter((p) => p.estado === "pendiente");
      const suma = (l) => l.reduce((s, p) => s + Number(p.total), 0);
      caja.innerHTML = `
        <div class="pn-dato pn-dato--verde"><span class="pn-dato__titulo">Ventas confirmadas</span>
          <strong class="pn-dato__valor">${bs(suma(confirmadas))}</strong><span class="pn-dato__nota">${confirmadas.length} pedidos</span></div>
        <div class="pn-dato pn-dato--oro"><span class="pn-dato__titulo">Ventas pendientes</span>
          <strong class="pn-dato__valor">${bs(suma(pendientes))}</strong><span class="pn-dato__nota">${pendientes.length} pedidos</span></div>
        <div class="pn-dato pn-dato--ancho"><span class="pn-dato__titulo">Pedidos por estado</span>
          <span class="pn-etiquetas">${Object.entries(PN.ESTADOS).map(([k, e]) =>
            `<span class="pn-estado pn-estado--${e.color}">${e.nombre}: ${pedidos.filter((p) => p.estado === k).length}</span>`).join("")}</span></div>`;
    } catch (error) {
      caja.innerHTML = PN.errorHtml(error);
    }
  }

  /* --- B) Pestañas y filtros --- */
  const campoFecha = (clave, texto) => `<label class="pn-campo pn-campo--linea"><span>${texto}</span><input type="date" data-filtro="${clave}" value="${f[clave]}"></label>`;
  const campoSelect = (clave, texto, opciones) => `
    <label class="pn-campo pn-campo--linea"><span>${texto}</span>
      <select data-filtro="${clave}">${Object.entries(opciones).map(([v, t]) => `<option value="${v}" ${f[clave] === v ? "selected" : ""}>${escapar(t)}</option>`).join("")}</select>
    </label>`;

  function pintarPestana() {
    const raiz = PN.contenido;
    raiz.querySelectorAll("[data-pestana]").forEach((b) => {
      b.classList.toggle("is-activa", b.dataset.pestana === pestaña);
      b.setAttribute("aria-selected", String(b.dataset.pestana === pestaña));
    });
    const filtros = raiz.querySelector('[data-re="filtros"]');
    if (pestaña === "pedidos") {
      filtros.innerHTML = campoFecha("desde", "Desde") + campoFecha("hasta", "Hasta") +
        campoSelect("estado", "Estado", { "": "Todos los estados", ...Object.fromEntries(Object.entries(PN.ESTADOS).map(([k, e]) => [k, e.nombre])) }) +
        campoSelect("depto", "Departamento", { "": "Todos", ...Object.fromEntries(PN.DEPARTAMENTOS.map((d) => [d, d])) });
    } else if (pestaña === "inventario") {
      filtros.innerHTML = campoFecha("regDesde", "Registrado desde") + campoFecha("regHasta", "Registrado hasta") +
        campoSelect("nivel", "Nivel de stock", NIVELES);
    } else {
      filtros.innerHTML = campoFecha("catDesde", "Ventas desde") + campoFecha("catHasta", "Ventas hasta") +
        '<p class="pn-nota">Cuenta los pedidos confirmados, enviados y entregados.</p>';
    }
    generar();
  }

  let turno = 0; // evita que una respuesta lenta pise a la más nueva
  async function generar() {
    const mio = ++turno;
    const tabla = PN.contenido.querySelector('[data-re="tabla"]');
    tabla.innerHTML = PN.cargandoHtml("Generando reporte…");
    try {
      const r = pestaña === "pedidos" ? await reportePedidos()
        : pestaña === "inventario" ? await reporteInventario() : await reporteCategorias();
      if (mio !== turno || !PN.abierto("reportes")) return;
      actual = r;
      pintarTabla();
    } catch (error) {
      if (mio === turno) tabla.innerHTML = PN.errorHtml(error);
    }
  }

  const textoRango = (desde, hasta) => (desde || hasta
    ? `Del ${desde ? PN.fecha(`${desde}T12:00:00`) : "inicio"} al ${hasta ? PN.fecha(`${hasta}T12:00:00`) : "hoy"}`
    : "Todas las fechas");

  async function reportePedidos() {
    const q = ["select=codigo,nombre,apellido,celular,departamento,estado,total,reabierto,creado_en,detalle:pedido_detalle(cantidad)", "order=creado_en.desc"];
    if (f.desde) q.push(`creado_en=gte.${inicioDia(f.desde)}`);
    if (f.hasta) q.push(`creado_en=lte.${finDia(f.hasta)}`);
    if (f.estado) q.push(`estado=eq.${f.estado}`);
    if (f.depto) q.push(`departamento=eq.${encodeURIComponent(f.depto)}`);
    const pedidos = await PN.api(`pedidos?${q.join("&")}`);
    const total = pedidos.reduce((s, p) => s + Number(p.total), 0);
    const unidades = pedidos.reduce((s, p) => s + (p.detalle || []).reduce((a, d) => a + d.cantidad, 0), 0);
    return {
      titulo: "Reporte de pedidos",
      subtitulo: [textoRango(f.desde, f.hasta), f.estado ? PN.ESTADOS[f.estado].nombre : "Todos los estados", f.depto || "Todos los departamentos"].join(" · "),
      columnas: ["Código", "Fecha", "Cliente", "Celular", "Departamento", "Estado", "Unidades", "Total (Bs)"],
      numericas: [6, 7],
      filas: pedidos.map((p) => [p.codigo + (p.reabierto ? " (reabierto)" : ""), PN.fechaHora(p.creado_en), `${p.nombre} ${p.apellido}`, p.celular,
        p.departamento, PN.ESTADOS[p.estado].nombre, (p.detalle || []).reduce((a, d) => a + d.cantidad, 0), Number(p.total)]),
      pie: ["Total", "", `${pedidos.length} pedidos`, "", "", "", unidades, total],
      archivo: "reporte-pedidos",
    };
  }

  async function reporteInventario() {
    const q = ["select=id,nombre,precio,stock,creado_en,categoria:categorias(nombre),marca:marcas(nombre)", "order=stock,nombre"];
    if (f.regDesde) q.push(`creado_en=gte.${inicioDia(f.regDesde)}`);
    if (f.regHasta) q.push(`creado_en=lte.${finDia(f.regHasta)}`);
    if (f.nivel === "agotado") q.push("stock=eq.0");
    if (f.nivel === "rojo") q.push("stock=gte.1", "stock=lte.4");
    if (f.nivel === "oro") q.push("stock=gte.5", "stock=lte.9");
    if (f.nivel === "ok") q.push("stock=gte.10");
    const productos = await PN.api(`productos?${q.join("&")}`);
    const unidades = productos.reduce((s, p) => s + p.stock, 0);
    const valor = productos.reduce((s, p) => s + p.stock * Number(p.precio), 0);
    return {
      titulo: "Reporte de inventario",
      subtitulo: `${textoRango(f.regDesde, f.regHasta)} (fecha de registro) · ${NIVELES[f.nivel]}`,
      columnas: ["ID", "Producto", "Categoría", "Marca", "Precio (Bs)", "Stock", "Valor del stock (Bs)", "Registrado"],
      numericas: [4, 5, 6],
      filas: productos.map((p) => [p.id, p.nombre, p.categoria?.nombre || "Sin categoría", p.marca?.nombre || "", Number(p.precio), p.stock,
        p.stock * Number(p.precio), PN.fecha(p.creado_en)]),
      pie: ["", `${productos.length} productos`, "", "", "", unidades, valor, ""],
      archivo: "reporte-inventario",
    };
  }

  async function reporteCategorias() {
    const q = ["select=producto_id,cantidad,subtotal,pedido:pedidos!inner(estado,creado_en)", "pedido.estado=in.(confirmado,enviado,entregado)"];
    if (f.catDesde) q.push(`pedido.creado_en=gte.${inicioDia(f.catDesde)}`);
    if (f.catHasta) q.push(`pedido.creado_en=lte.${finDia(f.catHasta)}`);
    const [categorias, productos, detalle] = await Promise.all([
      PN.api("categorias?select=id,nombre&order=nombre"),
      PN.api("productos?select=id,categoria_id"),
      PN.api(`pedido_detalle?${q.join("&")}`),
    ]);
    const categoriaDe = new Map(productos.map((p) => [p.id, p.categoria_id]));
    const grupos = [...categorias.map((c) => ({ id: c.id, nombre: c.nombre })), { id: null, nombre: "Sin categoría / eliminados" }]
      .map((c) => ({ ...c, productos: productos.filter((p) => p.categoria_id === c.id).length, unidades: 0, total: 0 }));
    detalle.forEach((d) => {
      const cat = d.producto_id != null ? categoriaDe.get(d.producto_id) ?? null : null;
      const g = grupos.find((x) => x.id === cat) || grupos[grupos.length - 1];
      g.unidades += d.cantidad;
      g.total += Number(d.subtotal);
    });
    const filas = grupos.filter((g) => g.id !== null || g.productos || g.unidades).sort((a, b) => b.total - a.total);
    return {
      titulo: "Rendimiento por categoría",
      subtitulo: `${textoRango(f.catDesde, f.catHasta)} · Pedidos confirmados, enviados y entregados`,
      columnas: ["Categoría", "Productos", "Unidades vendidas", "Total vendido (Bs)"],
      numericas: [1, 2, 3],
      filas: filas.map((g) => [g.nombre, g.productos, g.unidades, g.total]),
      pie: ["Total", filas.reduce((s, g) => s + g.productos, 0), filas.reduce((s, g) => s + g.unidades, 0), filas.reduce((s, g) => s + g.total, 0)],
      archivo: "rendimiento-categorias",
    };
  }

  /* --- Tabla en pantalla --- */
  // Las columnas en Bs se muestran con formato boliviano; en Excel quedan como número
  const esMonto = (r, i) => /\(Bs\)/.test(r.columnas[i]);
  const mostrar = (r, i, v) => (esMonto(r, i) && typeof v === "number" ? bs(v).replace("Bs ", "") : escapar(v));

  function pintarTabla() {
    const raiz = PN.contenido;
    const r = actual;
    raiz.querySelector('[data-re="conteo"]').textContent = `${r.filas.length} fila${r.filas.length === 1 ? "" : "s"} · ${r.subtitulo}`;
    const tabla = raiz.querySelector('[data-re="tabla"]');
    if (!r.filas.length) {
      tabla.innerHTML = '<p class="pn-vacio">No hay datos con estos filtros.</p>';
      return;
    }
    tabla.innerHTML = `
      <div class="pn-solo-impresion">
        <img src="assets/homeverde-logo.png" alt="HOMEVERDE" width="180" height="34">
        <h2>${escapar(r.titulo)}</h2><p>${escapar(r.subtitulo)}</p>
      </div>
      <table class="pn-tabla pn-tabla--reporte">
        <thead><tr>${r.columnas.map((c, i) => `<th class="${r.numericas.includes(i) ? "pn-num" : ""}">${escapar(c)}</th>`).join("")}</tr></thead>
        <tbody>
          ${r.filas.map((fila) => `<tr>${fila.map((v, i) => `<td data-titulo="${escapar(r.columnas[i])}" class="${r.numericas.includes(i) ? "pn-num" : ""}">${mostrar(r, i, v)}</td>`).join("")}</tr>`).join("")}
        </tbody>
        <tfoot><tr>${r.pie.map((v, i) => `<td class="${r.numericas.includes(i) ? "pn-num" : ""}">${v === "" ? "" : mostrar(r, i, v)}</td>`).join("")}</tr></tfoot>
      </table>`;
  }

  /* --- C) Imprimir, PDF y Excel --- */
  function imprimir() {
    document.body.classList.add("pn-imprimiendo");
    window.addEventListener("afterprint", () => document.body.classList.remove("pn-imprimiendo"), { once: true });
    window.print();
  }

  async function exportarPdf() {
    const r = actual;
    const { doc, y } = await PN.nuevoPdf(r.titulo, r.subtitulo, r.columnas.length > 5);
    const texto = (v, i) => (esMonto(r, i) && typeof v === "number" ? bs(v).replace("Bs ", "") : String(v ?? ""));
    const estilos = Object.fromEntries(r.numericas.map((i) => [i, { halign: "right" }]));
    doc.autoTable({
      ...PN.ESTILO_TABLA_PDF,
      startY: y + 2,
      head: [r.columnas],
      body: r.filas.map((f) => f.map(texto)),
      foot: [r.pie.map((v, i) => (v === "" ? "" : texto(v, i)))],
      footStyles: { fillColor: [5, 56, 36], textColor: 255, fontStyle: "bold" },
      columnStyles: estilos,
    });
    PN.numerarPaginas(doc);
    doc.save(`${r.archivo}-${PN.hoyArchivo()}.pdf`);
  }

  async function exportarExcel() {
    const r = actual;
    const XLSX = await PN.libreriaExcel();
    const hoja = XLSX.utils.aoa_to_sheet([[r.titulo], [r.subtitulo], [], r.columnas, ...r.filas, r.pie]);
    hoja["!cols"] = r.columnas.map((c, i) => ({ wch: Math.max(c.length + 2, ...r.filas.slice(0, 200).map((f) => String(f[i] ?? "").length + 2)) }));
    // Formato de número con 2 decimales en las columnas en Bs
    r.columnas.forEach((c, i) => {
      if (!esMonto(r, i)) return;
      for (let fila = 4; fila <= 4 + r.filas.length; fila++) {
        const celda = hoja[XLSX.utils.encode_cell({ r: fila, c: i })];
        if (celda && typeof celda.v === "number") celda.z = "#,##0.00";
      }
    });
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, r.titulo.slice(0, 31));
    XLSX.writeFile(libro, `${r.archivo}-${PN.hoyArchivo()}.xlsx`);
  }

  PN.modulo("reportes", dibujar);
})();
