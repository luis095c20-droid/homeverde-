/* =============================================================
   HOMEVERDE — Panel · Módulo PEDIDOS
   Lo ven: Administrador Principal y Gestor de Pedidos.
   A) Datos (los pedidos más recientes primero, de 50 en 50)
   B) Filtros: Todos + los 5 estados (con cuántos hay) y buscador
   C) Tarjetas: código, estado, cliente, departamento, fecha y hora, productos y total
   D) Cambiar estado (con "¿Actualizar pedido? ¿Estás seguro?")
   E) PDF de cada pedido
   La base de datos descuenta el stock al pasar a Confirmado y lo devuelve si vuelve a
   Pendiente o Cancelado. Si falta stock, no deja confirmar y explica cuánto falta.
   Un pedido cancelado que se reabre queda marcado en rojo para siempre.
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, bs, normal } = PN;

  const POR_PAGINA = 50;
  const CAMPOS = "id,codigo,cliente_id,nombre,apellido,correo,celular,departamento,estado,total,reabierto,es_prueba,creado_en," +
    "detalle:pedido_detalle(nombre_producto,precio_unitario,cantidad,subtotal)";

  let pedidos = [];
  let conteo = {};
  let estado = "";       // filtro: "" = Todos
  let busqueda = "";
  let hayMas = false;
  let temporizador = null;

  /* --- A) Datos --- */
  function filtros() {
    const partes = [];
    if (estado) partes.push(`estado=eq.${estado}`);
    const q = busqueda.trim().replace(/[(),*]/g, " ").trim();
    if (q) {
      const t = encodeURIComponent(`*${q}*`);
      partes.push(`or=(codigo.ilike.${t},nombre.ilike.${t},apellido.ilike.${t},celular.ilike.${t})`);
    }
    return partes.join("&");
  }

  async function cargar(desde = 0) {
    const f = filtros();
    const lote = await PN.api(`pedidos?select=${CAMPOS}&order=creado_en.desc&limit=${POR_PAGINA + 1}&offset=${desde}${f ? `&${f}` : ""}`);
    hayMas = lote.length > POR_PAGINA;
    const nuevos = lote.slice(0, POR_PAGINA);
    pedidos = desde ? pedidos.concat(nuevos) : nuevos;
  }
  async function cargarConteo() {
    const filas = await PN.api("pedidos?select=estado");
    conteo = { "": filas.length };
    Object.keys(PN.ESTADOS).forEach((e) => { conteo[e] = filas.filter((p) => p.estado === e).length; });
  }

  /* --- B) Pantalla y filtros --- */
  async function dibujar() {
    PN.contenido.innerHTML = `
      ${PN.cabecera("Pedidos", "Los pedidos que llegan de la tienda. Cambia su estado a medida que avanzan.")}
      <div class="pn-filtros" role="tablist" aria-label="Filtrar por estado" data-pe="filtros"></div>
      <div class="pn-tarjeta pn-tarjeta--barra-sola">
        <div class="pn-tarjeta__barra">${PN.buscador("Buscar por código, nombre o celular", busqueda)}</div>
      </div>
      <div class="pn-pedidos" data-pe="lista">${PN.cargandoHtml("Cargando pedidos…")}</div>`;

    const raiz = PN.contenido;
    raiz.querySelector('[data-pe="filtros"]').addEventListener("click", (e) => {
      const b = e.target.closest("[data-estado]");
      if (!b) return;
      estado = b.dataset.estado;
      recargar();
    });
    raiz.querySelector('[data-campo="buscar"]').addEventListener("input", (e) => {
      busqueda = e.target.value;
      clearTimeout(temporizador);
      temporizador = setTimeout(recargar, 350);
    });
    const lista = raiz.querySelector('[data-pe="lista"]');
    lista.addEventListener("change", (e) => {
      const select = e.target.closest("[data-cambiar]");
      if (select) cambiarEstado(Number(select.dataset.cambiar), select);
    });
    lista.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-accion]");
      if (!b) return;
      if (b.dataset.accion === "pdf") {
        const p = pedidos.find((x) => x.id === Number(b.dataset.id));
        try { await pdfPedido(p); } catch (error) { PN.aviso(error.message, "error"); }
      }
      if (b.dataset.accion === "mas") {
        b.disabled = true;
        try { await cargar(pedidos.length); pintar(); } catch (error) { PN.aviso(error.message, "error"); b.disabled = false; }
      }
    });
    await recargar();
  }

  async function recargar() {
    const lista = PN.contenido.querySelector('[data-pe="lista"]');
    try {
      await Promise.all([cargar(0), cargarConteo()]);
      if (PN.abierto("pedidos")) pintar();
    } catch (error) {
      if (lista) lista.innerHTML = PN.errorHtml(error);
    }
  }

  function pintar() {
    const raiz = PN.contenido;
    const caja = raiz.querySelector('[data-pe="filtros"]');
    if (!caja) return;
    caja.innerHTML = [["", "Todos", "todos"], ...Object.entries(PN.ESTADOS).map(([k, e]) => [k, e.nombre, e.color])]
      .map(([k, nombre, color]) => `
        <button class="pn-filtro pn-filtro--${color} ${estado === k ? "is-activo" : ""}" type="button" role="tab"
          aria-selected="${estado === k}" data-estado="${k}">
          ${nombre} <span class="pn-filtro__numero">${conteo[k] ?? 0}</span>
        </button>`).join("");

    const lista = raiz.querySelector('[data-pe="lista"]');
    if (!pedidos.length) {
      lista.innerHTML = `<p class="pn-vacio pn-tarjeta">${busqueda || estado ? "Ningún pedido coincide con el filtro." : "Todavía no llegó ningún pedido."}</p>`;
      return;
    }
    lista.innerHTML = pedidos.map(tarjeta).join("") +
      (hayMas ? `<div class="pn-mas"><button class="pn-btn" type="button" data-accion="mas">Cargar más pedidos</button></div>` : "");
  }

  /* --- C) Tarjeta de pedido --- */
  const numeroWhatsApp = (cel) => {
    const solo = String(cel || "").replace(/\D/g, "");
    return solo.length === 8 ? `591${solo}` : solo;
  };

  function tarjeta(p) {
    const e = PN.ESTADOS[p.estado];
    return `
      <article class="pn-pedido pn-pedido--${e.color} ${p.reabierto ? "is-reabierto" : ""}">
        <header class="pn-pedido__cabeza">
          <div>
            <h2 class="pn-pedido__codigo">${escapar(p.codigo)}</h2>
            <p class="pn-pedido__fecha">${PN.fechaHora(p.creado_en)}</p>
          </div>
          <div class="pn-etiquetas">
            ${p.reabierto ? '<span class="pn-etiqueta pn-etiqueta--rojo-fuerte" title="Fue cancelado y se volvió a abrir">Reabierto</span>' : ""}
            ${p.es_prueba ? '<span class="pn-etiqueta pn-etiqueta--gris">Prueba</span>' : ""}
            <span class="pn-estado pn-estado--${e.color}">${e.nombre}</span>
          </div>
        </header>
        <div class="pn-pedido__cliente">
          <div>
            <strong>${escapar(`${p.nombre} ${p.apellido}`)}</strong>
            <span class="pn-etiqueta pn-etiqueta--gris">${p.cliente_id ? "Cliente registrado" : "Invitado"}</span>
          </div>
          <a href="https://wa.me/${numeroWhatsApp(p.celular)}" target="_blank" rel="noopener" class="pn-enlace">${escapar(p.celular)}</a>
          <span>${escapar(p.correo)}</span>
          <span class="pn-pedido__depto">${escapar(p.departamento)}</span>
        </div>
        <ul class="pn-pedido__productos">
          ${(p.detalle || []).map((d) => `
            <li>
              <span class="pn-pedido__cantidad">${d.cantidad}×</span>
              <span class="pn-pedido__nombre">${escapar(d.nombre_producto)}</span>
              <span class="pn-pedido__precio">${bs(d.precio_unitario)}</span>
              <strong>${bs(d.subtotal)}</strong>
            </li>`).join("")}
        </ul>
        <footer class="pn-pedido__pie">
          <p class="pn-pedido__total">Total <strong>${bs(p.total)}</strong></p>
          <div class="pn-pedido__acciones">
            <label class="pn-selector pn-selector--estado">
              <span class="pn-oculto">Cambiar estado de ${escapar(p.codigo)}</span>
              <select data-cambiar="${p.id}">
                ${Object.entries(PN.ESTADOS).map(([k, x]) => `<option value="${k}" ${k === p.estado ? "selected" : ""}>${x.nombre}</option>`).join("")}
              </select>
            </label>
            <button class="pn-btn pn-btn--chico" type="button" data-accion="pdf" data-id="${p.id}">${PN.ICONO.pdf} PDF</button>
          </div>
        </footer>
      </article>`;
  }

  /* --- D) Cambiar estado --- */
  async function cambiarEstado(id, select) {
    const p = pedidos.find((x) => x.id === id);
    const nuevo = select.value;
    if (!p || nuevo === p.estado) return;
    const de = PN.ESTADOS[p.estado].nombre;
    const a = PN.ESTADOS[nuevo].nombre;
    let extra = "";
    if (PN.ESTADOS_VENTA.includes(nuevo) && !PN.ESTADOS_VENTA.includes(p.estado)) extra = " Se descontará el stock de sus productos.";
    if (!PN.ESTADOS_VENTA.includes(nuevo) && PN.ESTADOS_VENTA.includes(p.estado)) extra = " El stock de sus productos se devolverá al inventario.";
    if (p.estado === "cancelado") extra += " Quedará marcado en rojo como pedido reabierto.";
    const ok = await PN.confirmar({
      titulo: "¿Actualizar pedido?",
      texto: `¿Estás seguro? ${p.codigo} pasará de ${de} a ${a}.${extra}`,
    });
    if (!ok) { select.value = p.estado; return; }
    select.disabled = true;
    try {
      await PN.api(`pedidos?id=eq.${id}`, { metodo: "PATCH", cuerpo: { estado: nuevo }, prefer: "return=minimal" });
      PN.aviso(`${p.codigo}: ${a}.`);
      await recargar();
    } catch (error) {
      select.value = p.estado;
      select.disabled = false;
      PN.aviso(error.message, "error");
    }
  }

  /* --- E) PDF del pedido --- */
  async function pdfPedido(p) {
    const { doc, y } = await PN.nuevoPdf(`Pedido ${p.codigo}`, `${PN.fechaHora(p.creado_en)} · Estado: ${PN.ESTADOS[p.estado].nombre}${p.reabierto ? " · Reabierto" : ""}`);
    doc.autoTable({
      ...PN.ESTILO_TABLA_PDF,
      startY: y + 2,
      theme: "plain",
      styles: { font: "helvetica", fontSize: 10, cellPadding: 1.2 },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 34 } },
      body: [
        ["Cliente", `${p.nombre} ${p.apellido} (${p.cliente_id ? "registrado" : "invitado"})`],
        ["Celular", p.celular],
        ["Correo", p.correo],
        ["Departamento", p.departamento],
      ],
    });
    doc.autoTable({
      ...PN.ESTILO_TABLA_PDF,
      startY: doc.lastAutoTable.finalY + 6,
      head: [["Producto", "Precio unitario", "Cantidad", "Subtotal"]],
      body: (p.detalle || []).map((d) => [d.nombre_producto, bs(d.precio_unitario), d.cantidad, bs(d.subtotal)]),
      foot: [["", "", "Total", bs(p.total)]],
      footStyles: { fillColor: [5, 56, 36], textColor: 255, fontStyle: "bold" },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "center" }, 3: { halign: "right" } },
    });
    doc.setFontSize(9).setTextColor(90);
    doc.text("Gracias por comprar en HOMEVERDE.", 14, doc.lastAutoTable.finalY + 10);
    PN.numerarPaginas(doc);
    doc.save(`pedido-${p.codigo}.pdf`);
  }

  PN.modulo("pedidos", dibujar);
})();
