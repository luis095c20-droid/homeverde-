/* =============================================================
   HOMEVERDE — Panel · Módulo HISTORIAL DE MOVIMIENTOS
   Solo el Administrador Principal. Es una bitácora que llena sola la base de datos
   cada vez que alguien crea, edita, elimina o cambia el estado de algo.
   Nadie puede editarla ni borrarla (ni siquiera el Administrador).
   A) Datos con filtros (módulo, trabajador y fechas), de 100 en 100
   B) Tarjetas de resumen (hoy, 7 días, por módulo)
   C) Lista con "Ver cambios" (antes → después)
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar } = PN;

  const POR_PAGINA = 100;
  const MODULOS = ["Productos", "Categorías y Marcas", "Control de inventario", "Pedidos", "Roles de trabajadores", "Configuración"];
  const ACCIONES = { Crear: "verde", Editar: "azul", Eliminar: "rojo", "Cambio de estado": "oro" };

  const f = { modulo: "", nombre: "", desde: "", hasta: "" };
  let movimientos = [];
  let hayMas = false;
  let nombres = [];

  const inicioDia = (d) => encodeURIComponent(`${d}T00:00:00-04:00`);
  const finDia = (d) => encodeURIComponent(`${d}T23:59:59.999-04:00`);

  async function dibujar() {
    PN.contenido.innerHTML = `
      ${PN.cabecera("Historial de movimientos", "Todo lo que hace el personal queda registrado aquí. No se puede editar ni borrar.")}
      <div class="pn-datos" data-hi="resumen">${PN.cargandoHtml()}</div>
      <div class="pn-tarjeta">
        <div class="pn-tarjeta__barra pn-reporte__filtros" data-hi="filtros"></div>
        <div data-hi="lista">${PN.cargandoHtml("Cargando historial…")}</div>
      </div>`;
    const raiz = PN.contenido;
    raiz.querySelector('[data-hi="filtros"]').addEventListener("change", (e) => {
      const campo = e.target.dataset.filtro;
      if (!campo) return;
      f[campo] = e.target.value;
      cargar(0);
    });
    raiz.querySelector('[data-hi="filtros"]').addEventListener("click", (e) => {
      if (!e.target.closest('[data-accion="limpiar"]')) return;
      Object.keys(f).forEach((k) => { f[k] = ""; });
      pintarFiltros();
      cargar(0);
    });
    raiz.querySelector('[data-hi="lista"]').addEventListener("click", (e) => {
      if (e.target.closest('[data-accion="mas"]')) cargar(movimientos.length);
    });

    try {
      // Nombres para el filtro de trabajador: el personal actual y quien ya dejó movimientos
      const [personal, resumen] = await Promise.all([
        PN.api("personal?select=nombre&order=nombre"),
        PN.api(`historial_movimientos?select=modulo,nombre,fecha&fecha=gte.${encodeURIComponent(new Date(Date.now() - 30 * 864e5).toISOString())}&order=fecha.desc&limit=5000`),
      ]);
      nombres = [...new Set([...personal.map((p) => p.nombre), ...resumen.map((m) => m.nombre)])].sort((a, b) => a.localeCompare(b, "es"));
      if (!PN.abierto("historial")) return;
      pintarResumen(resumen);
      pintarFiltros();
      await cargar(0);
    } catch (error) {
      raiz.querySelector('[data-hi="lista"]').innerHTML = PN.errorHtml(error);
      raiz.querySelector('[data-hi="resumen"]').innerHTML = "";
    }
  }

  /* --- B) Resumen (últimos 30 días) --- */
  function pintarResumen(lista) {
    const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/La_Paz" });
    const deHoy = lista.filter((m) => new Date(m.fecha).toLocaleDateString("en-CA", { timeZone: "America/La_Paz" }) === hoy).length;
    const semana = lista.filter((m) => new Date(m.fecha).getTime() >= Date.now() - 7 * 864e5).length;
    const porModulo = Object.entries(lista.reduce((a, m) => ({ ...a, [m.modulo]: (a[m.modulo] || 0) + 1 }), {}))
      .sort((a, b) => b[1] - a[1]);
    const personas = new Set(lista.filter((m) => new Date(m.fecha).getTime() >= Date.now() - 7 * 864e5).map((m) => m.nombre)).size;
    PN.contenido.querySelector('[data-hi="resumen"]').innerHTML = `
      <div class="pn-dato pn-dato--verde"><span class="pn-dato__titulo">Movimientos de hoy</span><strong class="pn-dato__valor">${deHoy}</strong></div>
      <div class="pn-dato"><span class="pn-dato__titulo">Últimos 7 días</span><strong class="pn-dato__valor">${semana}</strong>
        <span class="pn-dato__nota">${personas} persona${personas === 1 ? "" : "s"} con actividad</span></div>
      <div class="pn-dato pn-dato--ancho"><span class="pn-dato__titulo">Por módulo (30 días)</span>
        <span class="pn-etiquetas">${porModulo.length
          ? porModulo.map(([m, n]) => `<span class="pn-etiqueta pn-etiqueta--gris">${escapar(m)}: ${n}</span>`).join("")
          : '<span class="pn-nota">Sin movimientos.</span>'}</span></div>`;
  }

  /* --- A) Filtros y datos --- */
  function pintarFiltros() {
    const sel = (clave, texto, opciones) => `
      <label class="pn-campo pn-campo--linea"><span>${texto}</span>
        <select data-filtro="${clave}"><option value="">Todos</option>
          ${opciones.map((o) => `<option ${f[clave] === o ? "selected" : ""}>${escapar(o)}</option>`).join("")}</select></label>`;
    PN.contenido.querySelector('[data-hi="filtros"]').innerHTML =
      sel("modulo", "Módulo", MODULOS) + sel("nombre", "Trabajador", nombres) +
      `<label class="pn-campo pn-campo--linea"><span>Desde</span><input type="date" data-filtro="desde" value="${f.desde}"></label>
       <label class="pn-campo pn-campo--linea"><span>Hasta</span><input type="date" data-filtro="hasta" value="${f.hasta}"></label>
       <button class="pn-btn pn-btn--chico" type="button" data-accion="limpiar">Limpiar filtros</button>`;
  }

  async function cargar(desde) {
    const lista = PN.contenido.querySelector('[data-hi="lista"]');
    if (!desde) lista.innerHTML = PN.cargandoHtml("Cargando historial…");
    const q = ["select=*", "order=fecha.desc", `limit=${POR_PAGINA + 1}`, `offset=${desde}`];
    if (f.modulo) q.push(`modulo=eq.${encodeURIComponent(f.modulo)}`);
    if (f.nombre) q.push(`nombre=eq.${encodeURIComponent(f.nombre)}`);
    if (f.desde) q.push(`fecha=gte.${inicioDia(f.desde)}`);
    if (f.hasta) q.push(`fecha=lte.${finDia(f.hasta)}`);
    try {
      const lote = await PN.api(`historial_movimientos?${q.join("&")}`);
      hayMas = lote.length > POR_PAGINA;
      movimientos = (desde ? movimientos : []).concat(lote.slice(0, POR_PAGINA));
      if (PN.abierto("historial")) pintar();
    } catch (error) {
      lista.innerHTML = PN.errorHtml(error);
    }
  }

  /* --- C) Lista --- */
  // Qué campos cambiaron entre "antes" y "después"
  const OCULTOS = new Set(["actualizado_en", "creado_en", "stock_descontado"]);
  function cambios(m) {
    const antes = m.antes || {};
    const despues = m.despues || {};
    const claves = [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter((k) => !OCULTOS.has(k));
    const valor = (v) => (v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));
    const filas = claves
      .filter((k) => JSON.stringify(antes[k]) !== JSON.stringify(despues[k]))
      .map((k) => `<tr><th>${escapar(k)}</th><td>${escapar(valor(antes[k]))}</td><td>${escapar(valor(despues[k]))}</td></tr>`);
    if (!filas.length) return "";
    return `
      <details class="pn-movimiento__cambios">
        <summary>Ver cambios</summary>
        <table><thead><tr><th>Campo</th><th>Antes</th><th>Después</th></tr></thead><tbody>${filas.join("")}</tbody></table>
      </details>`;
  }

  function pintar() {
    const lista = PN.contenido.querySelector('[data-hi="lista"]');
    if (!movimientos.length) {
      lista.innerHTML = '<p class="pn-vacio">No hay movimientos con estos filtros.</p>';
      return;
    }
    lista.innerHTML = `
      <ol class="pn-movimientos">
        ${movimientos.map((m) => `
          <li class="pn-movimiento">
            <span class="pn-movimiento__fecha">${PN.fechaHora(m.fecha)}</span>
            <div class="pn-movimiento__cuerpo">
              <div class="pn-movimiento__linea">
                <span class="pn-etiqueta pn-etiqueta--${ACCIONES[m.accion] || "gris"}">${escapar(m.accion)}</span>
                <span class="pn-etiqueta pn-etiqueta--gris">${escapar(m.modulo)}</span>
                ${m.registro ? `<strong>${escapar(m.registro)}</strong>` : ""}
              </div>
              <p class="pn-movimiento__detalle">${escapar(m.detalle)}</p>
              <p class="pn-movimiento__quien">${escapar(m.nombre)} · ${escapar(m.cargo)}</p>
              ${cambios(m)}
            </div>
          </li>`).join("")}
      </ol>
      ${hayMas ? '<div class="pn-mas"><button class="pn-btn" type="button" data-accion="mas">Cargar más movimientos</button></div>' : ""}`;
  }

  PN.modulo("historial", dibujar);
})();
