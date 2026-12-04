/* =============================================================
   HOMEVERDE — Panel · Módulo CLIENTES REGISTRADOS
   Lo ven: Administrador Principal y Gestor de Pedidos (solo lectura).
   Los clientes se registran solos en la tienda al entrar con Google.
   A) Datos   B) Buscador por nombre o celular   C) Tabla
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, normal } = PN;

  let clientes = [];
  let pedidosPorCliente = new Map();
  let filtro = "";
  let filtroDepto = "";

  async function dibujar() {
    PN.contenido.innerHTML = `
      ${PN.cabecera("Clientes registrados", "Las personas que crearon su cuenta en la tienda (con Google).")}
      <div class="pn-resumen" data-cl="resumen"></div>
      <div class="pn-tarjeta">
        <div class="pn-tarjeta__barra">
          ${PN.buscador("Buscar por nombre o celular", filtro)}
          <label class="pn-selector"><span class="pn-oculto">Departamento</span>
            <select data-cl="depto">
              <option value="">Todos los departamentos</option>
              ${PN.DEPARTAMENTOS.map((d) => `<option>${d}</option>`).join("")}
            </select>
          </label>
        </div>
        <div data-cl="lista">${PN.cargandoHtml("Cargando clientes…")}</div>
      </div>`;
    const raiz = PN.contenido;
    raiz.querySelector('[data-cl="depto"]').value = filtroDepto;
    raiz.querySelector('[data-campo="buscar"]').addEventListener("input", (e) => { filtro = e.target.value; pintar(); });
    raiz.querySelector('[data-cl="depto"]').addEventListener("change", (e) => { filtroDepto = e.target.value; pintar(); });

    try {
      const [lista, pedidos] = await Promise.all([
        PN.api("clientes?select=id,nombre,apellido,correo,celular,departamento,es_prueba,creado_en&order=creado_en.desc"),
        PN.api("pedidos?select=cliente_id&cliente_id=not.is.null"),
      ]);
      clientes = lista;
      pedidosPorCliente = new Map();
      pedidos.forEach((p) => pedidosPorCliente.set(p.cliente_id, (pedidosPorCliente.get(p.cliente_id) || 0) + 1));
      if (PN.abierto("clientes")) pintar();
    } catch (error) {
      raiz.querySelector('[data-cl="lista"]').innerHTML = PN.errorHtml(error);
    }
  }

  function pintar() {
    const raiz = PN.contenido;
    const lista = raiz.querySelector('[data-cl="lista"]');
    if (!lista) return;

    const hace30 = Date.now() - 30 * 864e5;
    const nuevos = clientes.filter((c) => new Date(c.creado_en).getTime() >= hace30).length;
    const conPedido = clientes.filter((c) => pedidosPorCliente.has(c.id)).length;
    raiz.querySelector('[data-cl="resumen"]').innerHTML = `
      <div class="pn-resumen__item"><span class="pn-resumen__numero">${clientes.length}</span><span class="pn-resumen__texto">Clientes registrados</span></div>
      <div class="pn-resumen__item pn-resumen__item--azul"><span class="pn-resumen__numero">${nuevos}</span><span class="pn-resumen__texto">Nuevos (30 días)</span></div>
      <div class="pn-resumen__item pn-resumen__item--oro"><span class="pn-resumen__numero">${conPedido}</span><span class="pn-resumen__texto">Con al menos un pedido</span></div>`;

    const q = normal(filtro.trim());
    const qNum = filtro.replace(/\D/g, "");
    const filas = clientes.filter((c) => {
      if (filtroDepto && c.departamento !== filtroDepto) return false;
      if (!q) return true;
      return normal(`${c.nombre} ${c.apellido}`).includes(q) || (qNum && c.celular.replace(/\D/g, "").includes(qNum));
    });
    if (!filas.length) {
      lista.innerHTML = `<p class="pn-vacio">${clientes.length ? "Ningún cliente coincide." : "Todavía no hay clientes registrados."}</p>`;
      return;
    }
    lista.innerHTML = `
      <table class="pn-tabla">
        <thead><tr><th>Nombre</th><th>Correo</th><th>Celular</th><th>Departamento</th><th>Pedidos</th><th>Registrado</th></tr></thead>
        <tbody>
          ${filas.map((c) => `
            <tr>
              <td data-titulo="Nombre"><strong>${escapar(`${c.nombre} ${c.apellido}`)}</strong>${c.es_prueba ? ' <span class="pn-etiqueta pn-etiqueta--gris">Prueba</span>' : ""}</td>
              <td data-titulo="Correo">${escapar(c.correo)}</td>
              <td data-titulo="Celular">${escapar(c.celular)}</td>
              <td data-titulo="Departamento">${escapar(c.departamento)}</td>
              <td data-titulo="Pedidos">${pedidosPorCliente.get(c.id) || 0}</td>
              <td data-titulo="Registrado">${PN.fecha(c.creado_en)}</td>
            </tr>`).join("")}
        </tbody>
      </table>`;
  }

  PN.modulo("clientes", dibujar);
})();
