/* =============================================================
   HOMEVERDE — Panel · Módulo DASHBOARD
   · Administrador Principal: ingresos confirmados, monto pendiente, total de productos y
     categorías, pedidos por estado, más vendidos y alertas de stock (rojo < 5, dorado 5–9).
   · Gestor de Pedidos ("Dashboard de Pedidos"): solo cantidades de pedidos por estado,
     La Paz frente al resto de departamentos y los últimos pendientes. Sin montos ni stock.
   A) Datos   B) Piezas comunes   C) Dashboard del administrador   D) Dashboard de pedidos
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, bs } = PN;

  async function dibujar() {
    const admin = PN.esAdmin();
    PN.contenido.innerHTML = `
      ${PN.cabecera(admin ? "Dashboard" : "Dashboard de Pedidos",
        admin ? "Cómo va la tienda hoy: ventas, pedidos y alertas de inventario."
              : "Cuántos pedidos hay en cada estado y de dónde llegan.")}
      <div data-db="cuerpo">${PN.cargandoHtml("Calculando…")}</div>`;
    const cuerpo = PN.contenido.querySelector('[data-db="cuerpo"]');
    try {
      const datos = await cargar(admin);
      if (!PN.abierto("dashboard")) return;
      cuerpo.innerHTML = admin ? vistaAdmin(datos) : vistaPedidos(datos);
    } catch (error) {
      cuerpo.innerHTML = PN.errorHtml(error);
    }
  }

  /* --- A) Datos --- */
  async function cargar(admin) {
    const pedidos = await PN.api(`pedidos?select=id,codigo,nombre,apellido,departamento,estado,${admin ? "total," : ""}reabierto,creado_en&order=creado_en.desc`);
    if (!admin) return { pedidos };
    const [productos, categorias, ventas] = await Promise.all([
      PN.api("productos?select=id,nombre,stock,precio&order=stock"),
      PN.api("categorias?select=id"),
      PN.api("rpc/ventas_por_producto", { metodo: "POST", cuerpo: {} }),
    ]);
    return { pedidos, productos, categorias, ventas };
  }

  /* --- B) Piezas comunes --- */
  const tarjetaDato = (titulo, valor, nota = "", color = "") => `
    <div class="pn-dato ${color ? `pn-dato--${color}` : ""}">
      <span class="pn-dato__titulo">${titulo}</span>
      <strong class="pn-dato__valor">${valor}</strong>
      ${nota ? `<span class="pn-dato__nota">${nota}</span>` : ""}
    </div>`;

  // Pedidos por estado (con o sin montos)
  function bloqueEstados(pedidos, conMontos) {
    return `
      <section class="pn-tarjeta pn-bloque">
        <h2 class="pn-bloque__titulo">Pedidos por estado</h2>
        <div class="pn-estados">
          ${Object.entries(PN.ESTADOS).map(([k, e]) => {
            const lista = pedidos.filter((p) => p.estado === k);
            return `
            <a class="pn-estado-caja pn-estado-caja--${e.color}" href="#/pedidos">
              <span class="pn-estado pn-estado--${e.color}">${e.nombre}</span>
              <strong>${lista.length}</strong>
              ${conMontos ? `<small>${bs(lista.reduce((s, p) => s + Number(p.total), 0))}</small>` : ""}
            </a>`;
          }).join("")}
        </div>
      </section>`;
  }

  // La Paz frente al resto (barras por departamento)
  function bloqueDepartamentos(pedidos) {
    const activos = pedidos.filter((p) => p.estado !== "cancelado");
    const lapaz = activos.filter((p) => p.departamento === "La Paz").length;
    const otros = activos.length - lapaz;
    const porDepto = PN.DEPARTAMENTOS.map((d) => [d, activos.filter((p) => p.departamento === d).length])
      .filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...porDepto.map(([, n]) => n));
    const pct = (n) => (activos.length ? Math.round((n / activos.length) * 100) : 0);
    return `
      <section class="pn-tarjeta pn-bloque">
        <h2 class="pn-bloque__titulo">La Paz y otros departamentos <small>(sin cancelados)</small></h2>
        <div class="pn-comparar">
          <div><strong>${lapaz}</strong><span>La Paz · ${pct(lapaz)}%</span></div>
          <div><strong>${otros}</strong><span>Otros departamentos · ${pct(otros)}%</span></div>
        </div>
        <div class="pn-comparar__barra" aria-hidden="true"><span style="width:${pct(lapaz)}%"></span></div>
        ${porDepto.length ? `
        <ul class="pn-barras">
          ${porDepto.map(([d, n]) => `
            <li><span class="pn-barras__nombre">${d}</span>
              <span class="pn-barras__pista"><span style="width:${Math.round((n / max) * 100)}%"></span></span>
              <strong>${n}</strong></li>`).join("")}
        </ul>` : '<p class="pn-vacio">Aún no hay pedidos.</p>'}
      </section>`;
  }

  // Pedidos de los últimos 14 días (cantidad por día)
  function bloqueUltimosDias(pedidos) {
    const dias = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5);
      dias.push({ clave: d.toLocaleDateString("en-CA", { timeZone: "America/La_Paz" }),
        etiqueta: d.toLocaleDateString("es-BO", { timeZone: "America/La_Paz", day: "2-digit", month: "2-digit" }), n: 0 });
    }
    pedidos.forEach((p) => {
      const clave = new Date(p.creado_en).toLocaleDateString("en-CA", { timeZone: "America/La_Paz" });
      const dia = dias.find((d) => d.clave === clave);
      if (dia) dia.n++;
    });
    const max = Math.max(1, ...dias.map((d) => d.n));
    return `
      <section class="pn-tarjeta pn-bloque">
        <h2 class="pn-bloque__titulo">Pedidos de los últimos 14 días</h2>
        <div class="pn-columnas-dias">
          ${dias.map((d) => `
            <div class="pn-columnas-dias__dia" title="${d.etiqueta}: ${d.n} pedido${d.n === 1 ? "" : "s"}">
              <span class="pn-columnas-dias__n">${d.n || ""}</span>
              <span class="pn-columnas-dias__barra" style="height:${Math.round((d.n / max) * 100)}%"></span>
              <span class="pn-columnas-dias__fecha">${d.etiqueta}</span>
            </div>`).join("")}
        </div>
      </section>`;
  }

  // Últimos pedidos pendientes
  function bloquePendientes(pedidos, conMontos) {
    const pendientes = pedidos.filter((p) => p.estado === "pendiente").slice(0, 6);
    return `
      <section class="pn-tarjeta pn-bloque">
        <h2 class="pn-bloque__titulo">Últimos pedidos pendientes <a class="pn-enlace" href="#/pedidos">Ver todos</a></h2>
        ${pendientes.length ? `
        <ul class="pn-lista-simple">
          ${pendientes.map((p) => `
            <li>
              <strong>${escapar(p.codigo)}</strong>
              <span>${escapar(`${p.nombre} ${p.apellido}`)} · ${escapar(p.departamento)}</span>
              <small>${PN.fechaHora(p.creado_en)}</small>
              ${conMontos ? `<strong>${bs(p.total)}</strong>` : ""}
            </li>`).join("")}
        </ul>` : '<p class="pn-vacio">No hay pedidos pendientes. ¡Todo al día!</p>'}
      </section>`;
  }

  /* --- C) Administrador Principal --- */
  function vistaAdmin({ pedidos, productos, categorias, ventas }) {
    const ventasConfirmadas = pedidos.filter((p) => PN.ESTADOS_VENTA.includes(p.estado));
    const pendientes = pedidos.filter((p) => p.estado === "pendiente");
    const suma = (lista) => lista.reduce((s, p) => s + Number(p.total), 0);

    const nombres = new Map(productos.map((p) => [p.id, p.nombre]));
    const top = [...ventas].filter((v) => nombres.has(v.producto_id))
      .sort((a, b) => b.unidades - a.unidades).slice(0, 5);
    const maxTop = Math.max(1, ...top.map((t) => t.unidades));
    const alertas = productos.filter((p) => p.stock < 10).sort((a, b) => a.stock - b.stock);

    return `
      <div class="pn-datos">
        ${tarjetaDato("Ingresos confirmados", bs(suma(ventasConfirmadas)), `${ventasConfirmadas.length} pedidos confirmados, enviados o entregados`, "verde")}
        ${tarjetaDato("Monto pendiente", bs(suma(pendientes)), `${pendientes.length} pedidos por confirmar`, "oro")}
        ${tarjetaDato("Total de productos", productos.length, `${productos.filter((p) => p.stock === 0).length} agotados`)}
        ${tarjetaDato("Total de categorías", categorias.length)}
      </div>
      ${bloqueEstados(pedidos, true)}
      <div class="pn-dos-columnas">
        <section class="pn-tarjeta pn-bloque">
          <h2 class="pn-bloque__titulo">Productos más vendidos</h2>
          ${top.length ? `
          <ul class="pn-barras pn-barras--ancho">
            ${top.map((t, i) => `
              <li><span class="pn-barras__nombre"><b>${i + 1}.</b> ${escapar(nombres.get(t.producto_id))}</span>
                <span class="pn-barras__pista"><span style="width:${Math.round((t.unidades / maxTop) * 100)}%"></span></span>
                <strong>${t.unidades} u.</strong></li>`).join("")}
          </ul>` : '<p class="pn-vacio">Todavía no hay ventas confirmadas.</p>'}
        </section>
        <section class="pn-tarjeta pn-bloque">
          <h2 class="pn-bloque__titulo">Alertas de stock <a class="pn-enlace" href="#/inventario">Reponer</a></h2>
          ${alertas.length ? `
          <ul class="pn-lista-simple pn-lista-simple--alertas">
            ${alertas.slice(0, 12).map((p) => `
              <li><span>${escapar(p.nombre)}</span>
                <span class="pn-stock pn-stock--${PN.nivelStock(p.stock)}">${p.stock === 0 ? "Agotado" : `${p.stock} u.`}</span></li>`).join("")}
          </ul>
          ${alertas.length > 12 ? `<p class="pn-nota">Y ${alertas.length - 12} más en Control de inventario.</p>` : ""}
          <p class="pn-leyenda"><span class="pn-stock pn-stock--rojo">rojo</span> menos de 5 · <span class="pn-stock pn-stock--oro">dorado</span> de 5 a 9</p>`
          : '<p class="pn-vacio">Todo el inventario tiene 10 unidades o más.</p>'}
        </section>
      </div>
      <div class="pn-dos-columnas">
        ${bloqueDepartamentos(pedidos)}
        ${bloqueUltimosDias(pedidos)}
      </div>
      ${bloquePendientes(pedidos, true)}`;
  }

  /* --- D) Gestor de Pedidos --- */
  function vistaPedidos({ pedidos }) {
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/La_Paz" });
    const deHoy = pedidos.filter((p) => new Date(p.creado_en).toLocaleDateString("en-CA", { timeZone: "America/La_Paz" }) === hoy).length;
    return `
      <div class="pn-datos">
        ${tarjetaDato("Pedidos de hoy", deHoy, "", "verde")}
        ${tarjetaDato("Por confirmar", pedidos.filter((p) => p.estado === "pendiente").length, "Pendientes", "oro")}
        ${tarjetaDato("En camino", pedidos.filter((p) => p.estado === "enviado").length, "Enviados")}
        ${tarjetaDato("Reabiertos", pedidos.filter((p) => p.reabierto).length, "Pedidos cancelados que se volvieron a abrir", "rojo")}
      </div>
      ${bloqueEstados(pedidos, false)}
      <div class="pn-dos-columnas">
        ${bloqueDepartamentos(pedidos)}
        ${bloqueUltimosDias(pedidos)}
      </div>
      ${bloquePendientes(pedidos, false)}`;
  }

  PN.modulo("dashboard", dibujar);
})();
