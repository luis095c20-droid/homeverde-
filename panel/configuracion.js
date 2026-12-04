/* =============================================================
   HOMEVERDE — Panel · Módulo CONFIGURACIÓN
   Solo el Administrador Principal. Lo que se guarda aquí lo usa la tienda:
   A) WhatsApp: La Paz, otros departamentos y Servicio técnico (un solo número general)
   B) Redes sociales: TikTok, Facebook e Instagram
   C) Documentos legales (PDF): subir uno nuevo o volver al original
   D) Categorías de respaldo para los botones del encabezado (mientras no haya ventas)
   E) "Guardar Configuración Oficial" (con confirmación)
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar } = PN;

  const WHATSAPP = [
    ["whatsapp_lapaz", "WhatsApp de La Paz", "Pedidos y atención al cliente de La Paz."],
    ["whatsapp_interior", "WhatsApp de otros departamentos", "Pedidos y atención al cliente fuera de La Paz."],
    ["whatsapp_servicio_tecnico", "WhatsApp de Servicio técnico", "Un solo número general para todo el país."],
  ];
  const REDES = [
    ["tiktok_url", "TikTok", "https://www.tiktok.com/@homeverde"],
    ["facebook_url", "Facebook", "https://www.facebook.com/…"],
    ["instagram_url", "Instagram", "https://www.instagram.com/…"],
  ];
  // Columna → archivo original (en assets/legal de la página)
  const DOCUMENTOS = [
    ["pdf_privacidad", "Política de privacidad", "politica-de-privacidad"],
    ["pdf_terminos", "Términos y condiciones", "terminos-y-condiciones"],
    ["pdf_garantia", "Política de garantía", "politica-de-garantia"],
    ["pdf_servicio_tecnico", "Política de servicio técnico", "politica-de-servicio-tecnico"],
  ];

  let config = {};
  let categorias = [];
  let pdfNuevos = {}; // columna → File (nuevo) | null (volver al original)

  async function dibujar() {
    pdfNuevos = {};
    PN.contenido.innerHTML = `
      ${PN.cabecera("Configuración", "Datos oficiales que usa la tienda. Los cambios se ven en la página apenas guardas.")}
      <div data-co="cuerpo">${PN.cargandoHtml()}</div>`;
    const cuerpo = PN.contenido.querySelector('[data-co="cuerpo"]');
    try {
      const [filas, cats] = await Promise.all([
        PN.api("configuracion?select=*&id=eq.1"),
        PN.api("categorias?select=id,nombre&order=nombre"),
      ]);
      config = filas[0] || {};
      categorias = cats;
      if (!PN.abierto("configuracion")) return;
      pintar(cuerpo);
    } catch (error) {
      cuerpo.innerHTML = PN.errorHtml(error);
    }
  }

  const sin591 = (n) => String(n || "").replace(/\D/g, "").replace(/^591/, "");
  const urlDocumento = (col, archivo) => (config[col] ? PN.urlArchivo(config[col], "documentos") : `assets/legal/${archivo}.pdf`);

  function pintar(cuerpo) {
    cuerpo.innerHTML = `
      <form class="pn-config" data-co="form" novalidate>
        <section class="pn-tarjeta pn-bloque">
          <h2 class="pn-bloque__titulo">Números de WhatsApp</h2>
          <div class="pn-config__grilla">
            ${WHATSAPP.map(([col, titulo, ayuda]) => `
              <label class="pn-campo">
                <span>${titulo}</span>
                <span class="pn-prefijo"><b>+591</b>
                  <input name="${col}" type="tel" inputmode="numeric" maxlength="8" placeholder="70000000" value="${escapar(sin591(config[col]))}">
                </span>
                <small class="pn-campo__ayuda">${ayuda}</small>
              </label>`).join("")}
          </div>
        </section>

        <section class="pn-tarjeta pn-bloque">
          <h2 class="pn-bloque__titulo">Redes sociales</h2>
          <p class="pn-nota">Si un enlace queda vacío, su ícono se sigue viendo en la tienda pero no abre nada.</p>
          <div class="pn-config__grilla">
            ${REDES.map(([col, titulo, ejemplo]) => `
              <label class="pn-campo"><span>${titulo}</span>
                <input name="${col}" type="url" inputmode="url" placeholder="${escapar(ejemplo)}" value="${escapar(config[col])}"></label>`).join("")}
          </div>
        </section>

        <section class="pn-tarjeta pn-bloque">
          <h2 class="pn-bloque__titulo">Documentos legales (PDF)</h2>
          <p class="pn-nota">Sube un PDF nuevo para reemplazar el documento que ven los clientes (máximo 10 MB). “Volver al original” usa el que vino con la página.</p>
          <ul class="pn-documentos">
            ${DOCUMENTOS.map(([col, titulo, archivo]) => `
              <li class="pn-documento" data-doc="${col}">
                <div>
                  <strong>${titulo}</strong>
                  <small data-estado-doc="${col}">${config[col] ? "PDF subido desde el panel" : "Documento original"}</small>
                </div>
                <div class="pn-documento__botones">
                  <a class="pn-btn pn-btn--chico" href="${escapar(urlDocumento(col, archivo))}" target="_blank" rel="noopener">Ver</a>
                  <button class="pn-btn pn-btn--chico" type="button" data-subir-doc="${col}">${PN.ICONO.subir} Subir PDF</button>
                  <button class="pn-btn pn-btn--chico pn-btn--peligro-suave" type="button" data-original-doc="${col}" ${config[col] ? "" : "hidden"}>Volver al original</button>
                  <input type="file" accept="application/pdf,.pdf" hidden data-archivo-doc="${col}">
                </div>
              </li>`).join("")}
          </ul>
        </section>

        <section class="pn-tarjeta pn-bloque">
          <h2 class="pn-bloque__titulo">Categorías de respaldo del encabezado</h2>
          <p class="pn-nota">Los dos botones del encabezado muestran las categorías más vendidas. Mientras no haya ventas, se usan estas.</p>
          <div class="pn-config__grilla">
            ${["categoria_respaldo_1", "categoria_respaldo_2"].map((col, i) => `
              <label class="pn-campo"><span>Respaldo ${i + 1}</span>
                <select name="${col}"><option value="">Ninguna</option>
                  ${categorias.map((c) => `<option value="${c.id}" ${config[col] === c.id ? "selected" : ""}>${escapar(c.nombre)}</option>`).join("")}
                </select></label>`).join("")}
          </div>
        </section>

        <p class="pn-dialogo__fallo" data-co="fallo" role="alert" hidden></p>
        <div class="pn-config__guardar">
          ${config.actualizado_en ? `<span class="pn-nota">Última actualización: ${PN.fechaHora(config.actualizado_en)}</span>` : ""}
          <button class="pn-btn pn-btn--primario pn-btn--grande" type="submit" data-co="guardar">Guardar Configuración Oficial</button>
        </div>
      </form>`;

    const form = cuerpo.querySelector('[data-co="form"]');
    form.addEventListener("click", (e) => {
      const subir = e.target.closest("[data-subir-doc]");
      const original = e.target.closest("[data-original-doc]");
      if (subir) form.querySelector(`[data-archivo-doc="${subir.dataset.subirDoc}"]`).click();
      if (original) {
        const col = original.dataset.originalDoc;
        pdfNuevos[col] = null;
        form.querySelector(`[data-estado-doc="${col}"]`).textContent = "Volverá al documento original al guardar";
        original.hidden = true;
      }
    });
    form.addEventListener("change", (e) => {
      const input = e.target.closest("[data-archivo-doc]");
      if (!input) return;
      const col = input.dataset.archivoDoc;
      const archivo = input.files[0];
      input.value = "";
      if (!archivo) return;
      if (archivo.type !== "application/pdf" && !/\.pdf$/i.test(archivo.name)) { PN.aviso("Elige un archivo PDF.", "error"); return; }
      if (archivo.size > 10 * 1024 * 1024) { PN.aviso("El PDF pesa más de 10 MB.", "error"); return; }
      pdfNuevos[col] = archivo;
      form.querySelector(`[data-estado-doc="${col}"]`).textContent = `Nuevo: ${archivo.name} (se sube al guardar)`;
      form.querySelector(`[data-original-doc="${col}"]`).hidden = false;
    });
    form.addEventListener("submit", (e) => { e.preventDefault(); guardar(form); });
  }

  /* --- E) Guardar --- */
  async function guardar(form) {
    const fallo = form.querySelector('[data-co="fallo"]');
    const mostrarFallo = (t) => { fallo.textContent = t; fallo.hidden = !t; if (t) fallo.scrollIntoView({ block: "nearest" }); };
    mostrarFallo("");
    const d = Object.fromEntries(new FormData(form));
    const fila = {};

    for (const [col, titulo] of WHATSAPP) {
      const n = String(d[col] || "").replace(/\D/g, "");
      if (n && !/^[67]\d{7}$/.test(n)) { mostrarFallo(`${titulo}: escribe un celular boliviano de 8 dígitos (empieza con 6 o 7).`); return; }
      fila[col] = n ? `591${n}` : null;
    }
    for (const [col, titulo] of REDES) {
      const url = String(d[col] || "").trim();
      if (url && !/^https:\/\/[^\s]+\.[^\s]+/.test(url)) { mostrarFallo(`${titulo}: el enlace debe empezar con https://`); return; }
      fila[col] = url || null;
    }
    fila.categoria_respaldo_1 = d.categoria_respaldo_1 ? Number(d.categoria_respaldo_1) : null;
    fila.categoria_respaldo_2 = d.categoria_respaldo_2 ? Number(d.categoria_respaldo_2) : null;

    const ok = await PN.confirmar({
      titulo: "¿Guardar la configuración oficial?",
      texto: "Los números de WhatsApp, redes y documentos que ves aquí pasarán a usarse en la tienda.",
      si: "Sí, guardar",
    });
    if (!ok) return;

    const boton = form.querySelector('[data-co="guardar"]');
    boton.disabled = true;
    boton.textContent = "Guardando…";
    const viejos = [];
    try {
      // Documentos: se suben primero; si algo falla no se cambia nada en la tabla
      for (const [col, , archivo] of DOCUMENTOS) {
        if (!(col in pdfNuevos)) continue;
        if (config[col]) viejos.push(config[col]);
        fila[col] = pdfNuevos[col]
          ? await PN.subirArchivo("documentos", `legal/${archivo}-${Date.now()}.pdf`, pdfNuevos[col], "application/pdf")
          : null;
      }
      await PN.api("configuracion?id=eq.1", { metodo: "PATCH", cuerpo: fila, prefer: "return=minimal" });
      await PN.borrarArchivos("documentos", viejos);
      PN.aviso("Configuración oficial guardada.");
      await dibujar();
    } catch (error) {
      mostrarFallo(error.message);
      boton.disabled = false;
      boton.textContent = "Guardar Configuración Oficial";
    }
  }

  PN.modulo("configuracion", dibujar);
})();
