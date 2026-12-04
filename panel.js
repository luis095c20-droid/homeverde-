/* =============================================================
   HOMEVERDE — Panel administrativo (Paso 5)
   1. Conexión con Supabase y sesión (la misma de la tienda)
   2. Módulos y cargos: qué ve cada uno
   3. Utilidades: escapar texto, avisos y ventana "¿Estás seguro?"
   4. Barra lateral, menú y navegación (#/modulo)
   5. Arranque: comprobar que es trabajador y armar el panel
   6. Cerrar sesión segura
   7. Módulo: Roles de trabajadores
   8. Caja de herramientas "PN" para los demás módulos y arranque
   Los demás módulos viven en la carpeta panel/ (un archivo por módulo) y se
   registran con PN.modulo("id", dibujar). Todos usan las herramientas de aquí.
   ============================================================= */

(() => {
  "use strict";

  /* ---------- 1. Conexión con Supabase y sesión ----------
     El panel no tiene su propio inicio de sesión: usa el pase que guardó la tienda
     al "Continuar con Google" (localStorage "hv-sesion", app.js sección 21).
     · La clave "publishable" es pública a propósito: la seguridad la dan las reglas RLS.
     · El pase dura 1 hora; 1 minuto antes de vencer se pide otro con refresh_token. */
  const SUPABASE_URL = "https://cpntlauasawazttjajky.supabase.co";
  const SUPABASE_KEY = "sb_publishable_HBD55cuDPQmFJvgs_NRJGA_op4OHfhf";
  const AUTH_URL = `${SUPABASE_URL}/auth/v1`;
  const CLAVE_SESION = "hv-sesion";

  const leerSesion = () => {
    try { return JSON.parse(localStorage.getItem(CLAVE_SESION) || "null"); } catch { return null; }
  };
  const guardarSesion = (valor) => {
    try {
      if (valor) localStorage.setItem(CLAVE_SESION, JSON.stringify(valor));
      else localStorage.removeItem(CLAVE_SESION);
    } catch { /* navegador sin almacenamiento */ }
  };

  let sesion = leerSesion(); // { access_token, refresh_token, expires_at, user }
  let renovando = null;

  // Pase vigente (lo renueva si está por vencer). null si ya no hay sesión.
  async function paseVigente() {
    if (!sesion) return null;
    if (sesion.expires_at - 60 > Date.now() / 1000) return sesion.access_token;
    renovando ??= fetch(`${AUTH_URL}/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: sesion.refresh_token }),
    })
      .then(async (res) => {
        const datos = await res.json().catch(() => null);
        if (!res.ok) {
          // Pase rechazado (sesión cerrada en otro lado): se olvida
          if (res.status >= 400 && res.status < 500) { sesion = null; guardarSesion(null); }
          return sesion?.access_token || null;
        }
        sesion = {
          access_token: datos.access_token,
          refresh_token: datos.refresh_token,
          expires_at: datos.expires_at || Math.floor(Date.now() / 1000) + (datos.expires_in || 3600),
          user: datos.user || sesion.user,
        };
        guardarSesion(sesion);
        return sesion.access_token;
      })
      .catch(() => sesion?.access_token || null) // sin internet: se sigue con el pase actual
      .finally(() => { renovando = null; });
    return renovando;
  }

  // Mensajes de la base de datos traducidos a algo que el trabajador entienda
  function mensajeDeError(datos, estado) {
    if (estado === 401) return "Tu sesión venció. Vuelve a iniciar sesión en la tienda.";
    if (datos?.code === "23505") return "Ese correo ya está registrado.";
    if (datos?.code === "42501" || estado === 403) return "Tu cargo no tiene permiso para hacer esto.";
    // Mensajes propios de las reglas (triggers), ej. "No puedes eliminarte a ti mismo."
    if (datos?.code === "P0001" && datos.message) return datos.message;
    return "No se pudo completar. Revisa tu conexión e inténtalo de nuevo.";
  }

  // Llamada a tablas y funciones (REST de Supabase) con el pase del trabajador
  async function api(ruta, { metodo = "GET", cuerpo, prefer } = {}) {
    const pase = await paseVigente();
    if (!pase) throw new Error(mensajeDeError(null, 401));
    const cabeceras = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${pase}`,
      "Content-Type": "application/json",
    };
    if (prefer) cabeceras.Prefer = prefer;
    let res;
    try {
      res = await fetch(`${SUPABASE_URL}/rest/v1/${ruta}`, {
        method: metodo,
        headers: cabeceras,
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      });
    } catch {
      throw new Error(mensajeDeError(null, 0)); // sin internet
    }
    const texto = await res.text();
    let datos = null;
    try { datos = texto ? JSON.parse(texto) : null; } catch { datos = null; }
    if (!res.ok) throw new Error(mensajeDeError(datos, res.status));
    return datos;
  }


  /* ---------- 2. Módulos y cargos ----------
     Cada módulo dice qué cargos lo ven. El menú se arma solo con los permitidos.
     "inicio" = el módulo con el que abre el panel cada cargo.
     Los títulos pueden cambiar según el cargo (ej. el Dashboard del Gestor de Pedidos). */
  const CARGOS = {
    superadmin: { nombre: "Administrador Principal", inicio: "dashboard" },
    inventario: { nombre: "Gestor de Inventario", inicio: "productos" },
    pedidos: { nombre: "Gestor de Pedidos", inicio: "dashboard" },
  };

  // Íconos de línea (24×24) para el menú
  const ICONOS = {
    dashboard: '<path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 4v4h6V4z"/>',
    pedidos: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    productos: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    categorias: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z"/><circle cx="16.5" cy="16.5" r="3.5"/>',
    inventario: '<path d="M3 7h18v13H3zM3 7l2-3h14l2 3"/><path d="M9 12h6"/>',
    clientes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    roles: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/><path d="M17.5 3.5l1 1 2-2"/>',
    reportes: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    configuracion: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    historial: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  };

  const MODULOS = [
    { id: "dashboard", titulo: "Dashboard", roles: ["superadmin", "pedidos"],
      tituloPorCargo: { pedidos: "Dashboard de Pedidos" } },
    { id: "pedidos", titulo: "Pedidos", roles: ["superadmin", "pedidos"] },
    { id: "productos", titulo: "Productos", roles: ["superadmin", "inventario"] },
    { id: "categorias", titulo: "Categorías y Marcas", roles: ["superadmin", "inventario"] },
    { id: "inventario", titulo: "Control de inventario", roles: ["superadmin", "inventario"] },
    { id: "clientes", titulo: "Clientes registrados", roles: ["superadmin", "pedidos"] },
    { id: "roles", titulo: "Roles de trabajadores", roles: ["superadmin"] },
    { id: "reportes", titulo: "Reportes", roles: ["superadmin", "pedidos"] },
    { id: "configuracion", titulo: "Configuración", roles: ["superadmin"] },
    { id: "historial", titulo: "Historial de movimientos", roles: ["superadmin"] },
  ];

  let yo = null; // { nombre, rol, cargo, correo } del trabajador conectado

  const modulosDeMiCargo = () => MODULOS.filter((m) => m.roles.includes(yo.rol));
  const tituloModulo = (m) => m.tituloPorCargo?.[yo.rol] || m.titulo;


  /* ---------- 3. Utilidades ---------- */
  const $ = (clave) => document.querySelector(`[data-pn="${clave}"]`);

  // Texto seguro para meter en HTML (nombres y correos los escribe una persona)
  const escapar = (valor) => String(valor ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  // Aviso corto abajo de la pantalla (tipo: "ok" o "error")
  let temporizadorToast = null;
  function aviso(texto, tipo = "ok") {
    const toast = $("toast");
    toast.textContent = texto;
    toast.dataset.tipo = tipo;
    toast.hidden = false;
    clearTimeout(temporizadorToast);
    temporizadorToast = setTimeout(() => { toast.hidden = true; }, tipo === "error" ? 5000 : 3000);
  }

  // Ventana "¿Estás seguro?". Devuelve una promesa: true (Sí) o false (No / cerrar).
  const dialogoConfirmar = document.getElementById("pn-confirmar");
  function confirmar({ titulo = "¿Estás seguro?", texto = "", si = "Sí", no = "No" } = {}) {
    $("confirmar-titulo").textContent = titulo;
    $("confirmar-texto").textContent = texto;
    $("confirmar-si").textContent = si;
    $("confirmar-no").textContent = no;
    dialogoConfirmar.returnValue = "no";
    dialogoConfirmar.showModal();
    $("confirmar-no").focus();
    return new Promise((resolver) => {
      dialogoConfirmar.addEventListener("close", () => resolver(dialogoConfirmar.returnValue === "si"), { once: true });
    });
  }
  $("confirmar-si").addEventListener("click", () => dialogoConfirmar.close("si"));
  $("confirmar-no").addEventListener("click", () => dialogoConfirmar.close("no"));

  // Todas las ventanas se cierran tocando el fondo oscuro
  document.querySelectorAll("dialog.pn-dialogo").forEach((d) => {
    d.addEventListener("click", (event) => { if (event.target === d) d.close(); });
  });

  // Iniciales para el círculo del usuario ("Luis Pérez" → "LP")
  const iniciales = (nombre) => String(nombre || "").trim().split(/\s+/).slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "").join("") || "HV";

  // Texto para comparar en buscadores: sin mayúsculas ni tildes ("Línea" → "linea")
  const normal = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  // Precio en bolivianos con formato boliviano: 4799.5 → "Bs 4.799,50"
  const bs = (monto) => {
    const [entero, dec] = Number(monto || 0).toFixed(2).split(".");
    return `Bs ${entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${dec}`;
  };

  // Fechas en hora de Bolivia: "04/12/2026 14:35" y "04/12/2026"
  const fechaHora = (iso) => (iso ? new Date(iso).toLocaleString("es-BO", {
    timeZone: "America/La_Paz", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  }) : "—");
  const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString("es-BO", {
    timeZone: "America/La_Paz", day: "2-digit", month: "2-digit", year: "numeric",
  }) : "—");

  // Identificador sin tildes ni espacios para categorías y marcas ("Línea Blanca" → "linea_blanca")
  const crearSlug = (texto) => normal(texto).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "item";


  /* ---------- 3b. Herramientas compartidas por los módulos ----------
     A) Archivos en Supabase Storage (fotos, logos, PDFs)
     B) Librerías que se cargan solo cuando se usan (Excel y PDF)
     C) Ventana genérica de formulario (productos, categorías, marcas…)
     D) Descargar archivos */

  /* --- A) Storage ---
     Carpetas públicas: productos y marcas (Inventario y Administrador), categorias y
     documentos (solo Administrador). La ruta guardada en la tabla es la del archivo dentro
     de su carpeta; la tienda arma la dirección pública con ella. */
  const SIN_FOTO = "assets/homeverde-logo.png";
  const urlArchivo = (ruta, carpeta) => {
    if (!ruta) return SIN_FOTO;
    if (/^(https?:)?\/\//.test(ruta) || ruta.startsWith("assets/")) return ruta;
    return `${SUPABASE_URL}/storage/v1/object/public/${carpeta}/${ruta}`;
  };
  // Solo se borran de Storage los archivos subidos desde el panel (no los de assets/)
  const esDeStorage = (ruta) => Boolean(ruta) && !/^(https?:)?\/\//.test(ruta) && !ruta.startsWith("assets/");

  async function subirArchivo(carpeta, ruta, archivo, tipo) {
    const pase = await paseVigente();
    if (!pase) throw new Error(mensajeDeError(null, 401));
    let res;
    try {
      res = await fetch(`${SUPABASE_URL}/storage/v1/object/${carpeta}/${ruta}`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY, Authorization: `Bearer ${pase}`,
          "Content-Type": tipo || archivo.type || "application/octet-stream", "x-upsert": "true",
        },
        body: archivo,
      });
    } catch {
      throw new Error(mensajeDeError(null, 0));
    }
    if (!res.ok) {
      const datos = await res.json().catch(() => null);
      if (res.status === 413 || /size/i.test(datos?.message || "")) throw new Error("El archivo es demasiado pesado.");
      throw new Error(res.status === 403 || res.status === 400
        ? "No se pudo subir el archivo (revisa el tipo de archivo y tu cargo)."
        : mensajeDeError(datos, res.status));
    }
    return ruta;
  }

  // Borra archivos de Storage. Si falla no detiene nada (solo quedaría un archivo suelto).
  async function borrarArchivos(carpeta, rutas) {
    const lista = rutas.filter(esDeStorage);
    if (!lista.length) return;
    const pase = await paseVigente();
    await fetch(`${SUPABASE_URL}/storage/v1/object/${carpeta}`, {
      method: "DELETE",
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${pase}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: lista }),
    }).catch(() => {});
  }

  // Foto lista para la tienda: se achica (máx. 1400 px) y se convierte a WebP (pesa mucho menos)
  async function aWebp(archivo, maximo = 1400) {
    if (!/^image\//.test(archivo.type)) throw new Error("Elige una imagen (JPG, PNG o WebP).");
    const url = URL.createObjectURL(archivo);
    try {
      const img = await new Promise((ok, mal) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => mal(new Error("No se pudo leer la imagen."));
        i.src = url;
      });
      const escala = Math.min(1, maximo / Math.max(img.naturalWidth, img.naturalHeight));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.round(img.naturalWidth * escala);
      lienzo.height = Math.round(img.naturalHeight * escala);
      lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
      const blob = await new Promise((ok) => lienzo.toBlob(ok, "image/webp", 0.86));
      if (!blob) throw new Error("Tu navegador no pudo convertir la imagen.");
      return blob;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* --- B) Librerías bajo demanda ---
     Excel (SheetJS) y PDF (jsPDF + tablas) pesan; se descargan solo al exportar o importar. */
  const scriptsCargados = {};
  const cargarScript = (src) => (scriptsCargados[src] ??= new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete scriptsCargados[src]; mal(new Error("No se pudo cargar la herramienta. Revisa tu conexión.")); };
    document.head.append(s);
  }));
  async function libreriaExcel() {
    await cargarScript("assets/vendor/xlsx.full.min.js");
    return window.XLSX;
  }
  async function libreriaPdf() {
    await cargarScript("assets/vendor/jspdf.umd.min.js");
    await cargarScript("assets/vendor/jspdf.plugin.autotable.min.js");
    return window.jspdf.jsPDF;
  }
  // Lector de PDF (para importar el inventario desde un PDF)
  async function lectorPdf() {
    const pdfjs = await import(new URL("assets/vendor/pdf.min.mjs", document.baseURI).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("assets/vendor/pdf.worker.min.mjs", document.baseURI).href;
    return pdfjs;
  }

  // Logo para los PDFs: se achica a 480 px de ancho (así el PDF pesa poco) y se guarda
  let logoPdf = null;
  async function logoParaPdf() {
    if (logoPdf) return logoPdf;
    const img = await new Promise((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = mal;
      i.src = "assets/homeverde-logo.png";
    });
    const lienzo = document.createElement("canvas");
    lienzo.width = 480;
    lienzo.height = Math.round((img.naturalHeight / img.naturalWidth) * 480);
    lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
    logoPdf = { datos: lienzo.toDataURL("image/png"), proporcion: lienzo.height / lienzo.width };
    return logoPdf;
  }

  // PDF con el encabezado de Home Verde (logo, título y fecha). Devuelve { doc, y } listo para tablas.
  async function nuevoPdf(titulo, subtitulo = "", horizontal = false) {
    const JsPDF = await libreriaPdf();
    const doc = new JsPDF({ unit: "mm", format: "a4", orientation: horizontal ? "landscape" : "portrait", compress: true });
    const ancho = doc.internal.pageSize.getWidth();
    try {
      const logo = await logoParaPdf();
      doc.addImage(logo.datos, "PNG", 14, 10, 48, 48 * logo.proporcion);
    } catch { /* sin logo: el PDF sale igual */ }
    doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(5, 56, 36).text(titulo, 14, 28);
    doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(90);
    doc.text(`Generado: ${fechaHora(new Date().toISOString())} · ${yo?.nombre || ""}`, ancho - 14, 15, { align: "right" });
    if (subtitulo) doc.text(subtitulo, 14, 34);
    return { doc, y: subtitulo ? 39 : 34 };
  }
  // Estilo común de las tablas de los PDFs
  const ESTILO_TABLA_PDF = {
    styles: { font: "helvetica", fontSize: 8.5, cellPadding: 1.8 },
    headStyles: { fillColor: [5, 56, 36], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [242, 244, 243] },
    margin: { left: 14, right: 14 },
  };
  // Número de página al pie de cada hoja
  function numerarPaginas(doc) {
    const total = doc.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      doc.setPage(i);
      doc.setFontSize(8).setTextColor(120);
      doc.text(`HOMEVERDE · Página ${i} de ${total}`, doc.internal.pageSize.getWidth() / 2,
        doc.internal.pageSize.getHeight() - 7, { align: "center" });
    }
  }

  /* --- C) Ventana genérica de formulario ---
     ventana({ titulo, html, ancho, textoGuardar, alAbrir(form), alGuardar(form) })
     alGuardar puede lanzar un error: el mensaje se muestra dentro de la ventana.
     Si devuelve false, la ventana queda abierta. */
  const dialogoVentana = document.getElementById("pn-ventana");
  const formVentana = $("ventana-form");
  let guardarVentana = null;

  function ventana({ titulo, html, ancho = "", textoGuardar = "Guardar", sinGuardar = false, alAbrir, alGuardar }) {
    $("ventana-titulo").textContent = titulo;
    $("ventana-cuerpo").innerHTML = html;
    $("ventana-fallo").hidden = true;
    dialogoVentana.dataset.ancho = ancho;
    const boton = $("ventana-guardar");
    boton.textContent = textoGuardar;
    boton.hidden = sinGuardar;
    boton.disabled = false;
    guardarVentana = alGuardar;
    alAbrir?.(formVentana);
    dialogoVentana.showModal();
    $("ventana-cuerpo").scrollTop = 0;
    formVentana.querySelector("input:not([type=hidden]):not([disabled]), textarea, select")?.focus();
    return formVentana;
  }
  const cerrarVentana = () => dialogoVentana.close();
  function falloVentana(texto) {
    $("ventana-fallo").textContent = texto;
    $("ventana-fallo").hidden = !texto;
    if (texto) $("ventana-fallo").scrollIntoView({ block: "nearest" });
  }
  dialogoVentana.querySelectorAll('[data-pn="cerrar-ventana"]').forEach((b) => b.addEventListener("click", cerrarVentana));
  formVentana.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!guardarVentana) return;
    const boton = $("ventana-guardar");
    const texto = boton.textContent;
    falloVentana("");
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      const resultado = await guardarVentana(formVentana);
      if (resultado !== false) cerrarVentana();
    } catch (error) {
      falloVentana(error.message);
    } finally {
      boton.disabled = false;
      boton.textContent = texto;
    }
  });

  /* --- D) Descargar ---
     Guarda un archivo en la computadora o celular del trabajador. */
  function descargar(blob, nombre) {
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: nombre });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const hoyArchivo = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/La_Paz" }); // 2026-12-04

  // Cabecera de módulo (título, texto y botones a la derecha)
  const cabecera = (titulo, texto, botones = "") => `
    <div class="pn-cabecera">
      <div>
        <h1 class="pn-cabecera__titulo">${escapar(titulo)}</h1>
        ${texto ? `<p class="pn-cabecera__texto">${texto}</p>` : ""}
      </div>
      ${botones ? `<div class="pn-cabecera__botones">${botones}</div>` : ""}
    </div>`;
  // Buscador reutilizable
  const buscador = (placeholder, valor = "", clave = "buscar") => `
    <label class="pn-buscador">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>
      <span class="pn-oculto">${escapar(placeholder)}</span>
      <input type="search" placeholder="${escapar(placeholder)}" data-campo="${clave}" value="${escapar(valor)}">
    </label>`;
  const cargandoHtml = (texto = "Cargando…") =>
    `<div class="pn-cargando-lista"><span class="pn-spinner" aria-hidden="true"></span> ${escapar(texto)}</div>`;
  const errorHtml = (error) => `<p class="pn-vacio pn-vacio--error">${escapar(error.message || error)}</p>`;
  // Íconos sueltos que repiten varios módulos
  const ICONO = {
    mas: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    excel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12l5 6M14 12l-5 6"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    subir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>',
    bajar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>',
    imprimir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4V9h16v8h-3"/><path d="M7 14h10v7H7z"/></svg>',
  };

  // Color del stock: rojo menos de 5, dorado de 5 a 9
  const nivelStock = (n) => (n < 5 ? "rojo" : n < 10 ? "oro" : "ok");

  // Estados del pedido (nombre visible y color)
  const ESTADOS = {
    pendiente: { nombre: "Pendiente", color: "oro" },
    confirmado: { nombre: "Confirmado", color: "azul" },
    enviado: { nombre: "Enviado", color: "lila" },
    entregado: { nombre: "Entregado", color: "verde" },
    cancelado: { nombre: "Cancelado", color: "rojo" },
  };
  const ESTADOS_VENTA = ["confirmado", "enviado", "entregado"]; // cuentan como venta
  const DEPARTAMENTOS = ["La Paz", "Santa Cruz", "Cochabamba", "Oruro", "Potosí", "Chuquisaca", "Tarija", "Beni", "Pando"];


  /* ---------- 4. Barra lateral, menú y navegación ----------
     La dirección guarda el módulo abierto (#/roles, #/productos…): al recargar se queda
     ahí. Si alguien escribe un módulo que su cargo no ve, va a su módulo de inicio. */
  const app = $("app");
  const contenido = $("contenido");
  const menu = $("menu");

  function dibujarMenu() {
    menu.innerHTML = modulosDeMiCargo().map((m) => `
      <li>
        <a class="pn-menu__item" href="#/${m.id}" data-modulo="${m.id}">
          <svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[m.id]}</svg>
          <span>${escapar(tituloModulo(m))}</span>
        </a>
      </li>`).join("");
  }

  // Menú lateral en celular: se abre con ☰ y se cierra con el fondo, Escape o al elegir
  const velo = $("velo");
  const botonMenu = $("abrir-menu");
  function menuCelular(abrir) {
    app.classList.toggle("is-menu-abierto", abrir);
    velo.hidden = !abrir;
    botonMenu.setAttribute("aria-expanded", String(abrir));
  }
  botonMenu.addEventListener("click", () => menuCelular(!app.classList.contains("is-menu-abierto")));
  velo.addEventListener("click", () => menuCelular(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && app.classList.contains("is-menu-abierto")) menuCelular(false);
  });
  menu.addEventListener("click", () => menuCelular(false));

  // Qué dibuja cada módulo. Roles está en este archivo; los demás se registran
  // desde panel/*.js con PN.modulo() (sección 8).
  const DIBUJAR = {
    roles: () => dibujarRoles(),
  };

  function moduloDeLaDireccion() {
    const id = location.hash.replace(/^#\/?/, "").split("/")[0];
    const permitido = modulosDeMiCargo().find((m) => m.id === id);
    return permitido || MODULOS.find((m) => m.id === CARGOS[yo.rol].inicio);
  }

  function abrirModulo() {
    const modulo = moduloDeLaDireccion();
    if (location.hash !== `#/${modulo.id}`) history.replaceState(null, "", `#/${modulo.id}`);

    menu.querySelectorAll("[data-modulo]").forEach((a) => {
      const activo = a.dataset.modulo === modulo.id;
      a.classList.toggle("is-activo", activo);
      if (activo) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    const titulo = tituloModulo(modulo);
    $("topbar-modulo").textContent = titulo;
    document.title = `${titulo} | Panel HOMEVERDE`;

    cerrarVentana();
    (DIBUJAR[modulo.id] || (() => dibujarPendiente(modulo)))();
    document.getElementById("pn-main").scrollTop = 0;
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", () => { if (yo) abrirModulo(); });


  /* ---------- 5. Arranque ----------
     1) ¿Hay sesión? Si no: mensaje y botón a la tienda.
     2) ¿El correo está en la tabla personal? (función mi_perfil_personal). Si no: sin acceso.
     3) Sí: se pinta el nombre y cargo, el menú y el módulo de la dirección. */
  function bloquear(titulo, texto) {
    $("cargando").hidden = true;
    $("bloqueo").hidden = false;
    $("bloqueo-titulo").textContent = titulo;
    $("bloqueo-texto").textContent = texto;
  }

  async function arrancar() {
    if (!sesion) {
      bloquear("Panel solo para el personal",
        "Primero inicia sesión en la tienda con “Continuar con Google”, usando el correo que te registró el Administrador Principal.");
      return;
    }
    let filas;
    try {
      filas = await api("rpc/mi_perfil_personal", { metodo: "POST", cuerpo: {} });
    } catch (error) {
      bloquear("No se pudo abrir el panel", error.message);
      return;
    }
    const fila = filas?.[0];
    if (!fila || !CARGOS[fila.rol]) {
      bloquear("Tu cuenta no tiene acceso al panel",
        `Entraste como ${sesion.user?.email || "cliente"}. Si eres parte del equipo, pide al Administrador Principal que registre este correo.`);
      return;
    }

    yo = { ...fila, correo: (sesion.user?.email || "").toLowerCase() };
    $("nombre").textContent = yo.nombre;
    $("cargo").textContent = yo.cargo;
    $("avatar").textContent = iniciales(yo.nombre);
    dibujarMenu();
    $("aviso-acceso").hidden = true;
    app.hidden = false;
    abrirModulo();
  }


  /* ---------- 6. Cerrar sesión segura ----------
     Cierra la sesión en Supabase (el pase deja de servir), la borra de este navegador
     y vuelve a la bienvenida de la tienda (el camioncito). */
  $("salir").addEventListener("click", async () => {
    const ok = await confirmar({
      titulo: "¿Cerrar sesión?",
      texto: "Saldrás del panel y de tu cuenta en este navegador.",
      si: "Cerrar sesión",
      no: "Cancelar",
    });
    if (!ok) return;
    const pase = await paseVigente().catch(() => null);
    if (pase) {
      await fetch(`${AUTH_URL}/logout`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${pase}` },
      }).catch(() => {});
    }
    sesion = null;
    guardarSesion(null);
    location.assign("index.html");
  });


  /* ---------- 7. Módulo: Roles de trabajadores ----------
     Solo el Administrador Principal. Lista el personal (cargo, nombre, correo, celular),
     registra trabajadores nuevos, edita y elimina (con "¿Estás seguro?").
     · Nadie puede eliminarse a sí mismo y siempre queda al menos un Administrador Principal
       (lo controla también la base de datos: reglas_personal).
     · Cada cambio queda solo en el Historial de movimientos (trigger de la base de datos).
     A) Lista   B) Buscar   C) Ventana registrar/editar   D) Eliminar */
  const NOTA_CARGO = {
    superadmin: "Ve los 10 módulos y puede registrar trabajadores, cambiar la configuración y ver el historial.",
    inventario: "Ve solo Productos, Categorías y Marcas y Control de inventario.",
    pedidos: "Ve solo el Dashboard de Pedidos, Pedidos, Clientes registrados y Reportes de pedidos.",
  };

  let personal = [];
  let filtroPersonal = "";

  /* --- A) Lista --- */
  async function dibujarRoles() {
    contenido.innerHTML = `
      <div class="pn-cabecera">
        <div>
          <h1 class="pn-cabecera__titulo">Roles de trabajadores</h1>
          <p class="pn-cabecera__texto">El personal que puede entrar al panel. Cada uno ve solo los módulos de su cargo.</p>
        </div>
        <button class="pn-btn pn-btn--primario" type="button" data-accion="nuevo-trabajador">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          Registrar trabajador
        </button>
      </div>

      <div class="pn-resumen" data-roles="resumen"></div>

      <div class="pn-tarjeta">
        <div class="pn-tarjeta__barra">
          <label class="pn-buscador">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>
            <span class="pn-oculto">Buscar trabajador</span>
            <input type="search" placeholder="Buscar por nombre, correo o celular" data-roles="buscar" value="${escapar(filtroPersonal)}">
          </label>
        </div>
        <div data-roles="lista">
          <div class="pn-cargando-lista"><span class="pn-spinner" aria-hidden="true"></span> Cargando personal…</div>
        </div>
      </div>`;

    contenido.querySelector('[data-roles="buscar"]').addEventListener("input", (event) => {
      filtroPersonal = event.target.value;
      pintarListaPersonal();
    });

    try {
      personal = await api("personal?select=id,nombre,correo,celular,rol,creado_en&order=rol,nombre");
      pintarListaPersonal();
    } catch (error) {
      contenido.querySelector('[data-roles="lista"]').innerHTML =
        `<p class="pn-vacio pn-vacio--error">${escapar(error.message)}</p>`;
    }
  }

  function pintarListaPersonal() {
    const lista = contenido.querySelector('[data-roles="lista"]');
    const resumen = contenido.querySelector('[data-roles="resumen"]');
    if (!lista) return;

    // Cuántos hay de cada cargo
    resumen.innerHTML = Object.entries(CARGOS).map(([rol, c]) => `
      <div class="pn-resumen__item pn-resumen__item--${rol}">
        <span class="pn-resumen__numero">${personal.filter((p) => p.rol === rol).length}</span>
        <span class="pn-resumen__texto">${c.nombre}</span>
      </div>`).join("");

    // B) Buscar: nombre, correo o celular (sin importar mayúsculas ni tildes)
    const q = normal(filtroPersonal.trim());
    const filas = q
      ? personal.filter((p) => [p.nombre, p.correo, p.celular].some((v) => normal(v).includes(q)))
      : personal;

    if (!filas.length) {
      lista.innerHTML = `<p class="pn-vacio">${q ? "Ningún trabajador coincide con la búsqueda." : "Todavía no hay trabajadores registrados."}</p>`;
      return;
    }

    lista.innerHTML = `
      <table class="pn-tabla">
        <thead>
          <tr><th>Cargo</th><th>Nombre completo</th><th>Correo electrónico</th><th>Celular</th><th class="pn-tabla__acciones">Acciones</th></tr>
        </thead>
        <tbody>
          ${filas.map((p) => {
            const soyYo = p.correo === yo.correo;
            return `
            <tr>
              <td data-titulo="Cargo"><span class="pn-cargo pn-cargo--${p.rol}">${escapar(CARGOS[p.rol]?.nombre || p.rol)}</span></td>
              <td data-titulo="Nombre"><strong>${escapar(p.nombre)}</strong>${soyYo ? ' <span class="pn-etiqueta">Tú</span>' : ""}</td>
              <td data-titulo="Correo">${escapar(p.correo)}</td>
              <td data-titulo="Celular">${escapar(p.celular || "—")}</td>
              <td class="pn-tabla__acciones">
                <button class="pn-btn pn-btn--chico" type="button" data-accion="editar-trabajador" data-id="${p.id}">Editar</button>
                <button class="pn-btn pn-btn--chico pn-btn--peligro-suave" type="button" data-accion="eliminar-trabajador" data-id="${p.id}"
                  ${soyYo ? 'disabled title="No puedes eliminarte a ti mismo"' : ""}>Eliminar</button>
              </td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>`;
  }

  // Botones del módulo (registrar, editar, eliminar)
  contenido.addEventListener("click", (event) => {
    const boton = event.target.closest("[data-accion]");
    if (!boton) return;
    const trabajador = personal.find((p) => String(p.id) === boton.dataset.id);
    if (boton.dataset.accion === "nuevo-trabajador") abrirTrabajador();
    if (boton.dataset.accion === "editar-trabajador" && trabajador) abrirTrabajador(trabajador);
    if (boton.dataset.accion === "eliminar-trabajador" && trabajador) eliminarTrabajador(trabajador);
  });

  /* --- C) Ventana registrar / editar --- */
  const dialogoTrabajador = document.getElementById("pn-trabajador");
  const formTrabajador = $("form-trabajador");
  let editando = null; // trabajador que se edita (null = nuevo)

  const REGLAS_TRABAJADOR = {
    nombre: (v) => (v.trim().length >= 3 ? "" : "Escribe su nombre completo."),
    correo: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Escribe un correo válido."),
    celular: (v) => (/^[0-9+ ]{7,16}$/.test(v.trim()) ? "" : "Escribe un celular válido (solo números)."),
    rol: (v) => (CARGOS[v] ? "" : "Elige un cargo."),
  };

  function mostrarNotaCargo() {
    const rol = formTrabajador.elements.rol.value;
    $("nota-cargo").hidden = !NOTA_CARGO[rol];
    $("nota-cargo").textContent = NOTA_CARGO[rol] || "";
  }
  formTrabajador.elements.rol.addEventListener("change", mostrarNotaCargo);

  function abrirTrabajador(trabajador = null) {
    editando = trabajador;
    formTrabajador.reset();
    Object.keys(REGLAS_TRABAJADOR).forEach((campo) => {
      formTrabajador.elements[campo].removeAttribute("aria-invalid");
      formTrabajador.querySelector(`[data-error="${campo}"]`).textContent = "";
    });
    $("fallo-trabajador").hidden = true;
    $("trabajador-titulo").textContent = trabajador ? "Editar trabajador" : "Registrar trabajador";
    if (trabajador) {
      ["nombre", "correo", "celular", "rol"].forEach((c) => { formTrabajador.elements[c].value = trabajador[c] || ""; });
    }
    mostrarNotaCargo();
    dialogoTrabajador.showModal();
    formTrabajador.elements.nombre.focus();
  }

  dialogoTrabajador.querySelectorAll('[data-pn="cerrar-dialogo"]').forEach((b) =>
    b.addEventListener("click", () => dialogoTrabajador.close()));

  formTrabajador.addEventListener("submit", async (event) => {
    event.preventDefault();
    const datos = Object.fromEntries(new FormData(formTrabajador));
    let primerError = null;
    Object.entries(REGLAS_TRABAJADOR).forEach(([campo, regla]) => {
      const error = regla(datos[campo] || "");
      formTrabajador.querySelector(`[data-error="${campo}"]`).textContent = error;
      if (error) formTrabajador.elements[campo].setAttribute("aria-invalid", "true");
      else formTrabajador.elements[campo].removeAttribute("aria-invalid");
      if (error && !primerError) primerError = campo;
    });
    if (primerError) { formTrabajador.elements[primerError].focus(); return; }

    const fila = {
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim().toLowerCase(),
      celular: datos.celular.trim(),
      rol: datos.rol,
    };

    // Cambiar su propio cargo le quita módulos: se pide confirmación
    if (editando && editando.correo === yo.correo && fila.rol !== yo.rol) {
      const ok = await confirmar({
        titulo: "¿Cambiar tu propio cargo?",
        texto: `Pasarás a ser ${CARGOS[fila.rol].nombre} y dejarás de ver los módulos de tu cargo actual.`,
      });
      if (!ok) return;
    }

    const boton = $("guardar-trabajador");
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      if (editando) {
        await api(`personal?id=eq.${editando.id}`, { metodo: "PATCH", cuerpo: fila, prefer: "return=minimal" });
      } else {
        await api("personal", { metodo: "POST", cuerpo: fila, prefer: "return=minimal" });
      }
      dialogoTrabajador.close();
      aviso(editando ? "Trabajador actualizado." : `${fila.nombre} quedó registrado como ${CARGOS[fila.rol].nombre}.`);
      // Si cambió su propio cargo, se rearma todo el panel
      if (editando && editando.correo === yo.correo) { location.reload(); return; }
      await dibujarRoles();
    } catch (error) {
      $("fallo-trabajador").textContent = error.message;
      $("fallo-trabajador").hidden = false;
    } finally {
      boton.disabled = false;
      boton.textContent = "Guardar";
    }
  });

  /* --- D) Eliminar --- */
  async function eliminarTrabajador(trabajador) {
    if (trabajador.correo === yo.correo) {
      aviso("No puedes eliminarte a ti mismo.", "error");
      return;
    }
    const ok = await confirmar({
      titulo: "¿Eliminar trabajador?",
      texto: `${trabajador.nombre} (${trabajador.correo}) ya no podrá entrar al panel. Su historial de movimientos se conserva.`,
      si: "Sí, eliminar",
    });
    if (!ok) return;
    try {
      await api(`personal?id=eq.${trabajador.id}`, { metodo: "DELETE", prefer: "return=minimal" });
      aviso(`${trabajador.nombre} fue eliminado del personal.`);
      await dibujarRoles();
    } catch (error) {
      aviso(error.message, "error");
    }
  }


  /* ---------- 8. Caja de herramientas y arranque ----------
     window.PN reúne lo que comparten los módulos de la carpeta panel/.
     El panel arranca cuando ya se leyeron todos los archivos (DOMContentLoaded),
     así cada módulo ya está registrado. */
  function dibujarPendiente(modulo) {
    contenido.innerHTML = cabecera(tituloModulo(modulo), "") +
      `<div class="pn-tarjeta pn-proximamente"><h2>No se pudo cargar este módulo</h2>
       <p>Recarga la página. Si sigue igual, revisa tu conexión.</p></div>`;
  }

  window.PN = {
    // Datos y conexión
    api, SUPABASE_URL, get yo() { return yo; }, esAdmin: () => yo?.rol === "superadmin",
    CARGOS, ESTADOS, ESTADOS_VENTA, DEPARTAMENTOS,
    // Pantalla
    contenido, $, escapar, aviso, confirmar, ventana, cerrarVentana, falloVentana,
    cabecera, buscador, cargandoHtml, errorHtml, ICONO,
    // Formatos
    normal, bs, fecha, fechaHora, crearSlug, nivelStock, hoyArchivo,
    // Archivos
    urlArchivo, esDeStorage, subirArchivo, borrarArchivos, aWebp, descargar,
    libreriaExcel, nuevoPdf, ESTILO_TABLA_PDF, numerarPaginas, lectorPdf,
    // Registro de módulos
    modulo: (id, dibujar) => { DIBUJAR[id] = dibujar; },
    // ¿El módulo sigue abierto? (evita pintar datos que llegaron tarde en otro módulo)
    abierto: (id) => location.hash === `#/${id}`,
  };

  document.addEventListener("DOMContentLoaded", arrancar);
})();
