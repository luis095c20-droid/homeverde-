/* =============================================================
   HOMEVERDE — Panel · Módulo CATEGORÍAS Y MARCAS
   Lo ven: Administrador Principal y Gestor de Inventario.
   Dos columnas: categorías a la izquierda, marcas a la derecha.
   A) Datos            B) Columna de categorías (buscar, ver productos, editar, eliminar)
   C) Ventana de categoría (el diseño de portada es solo del Administrador Principal)
   D) Columna de marcas (buscar, editar; las marcas NO se eliminan)
   E) Ventana de marca (logo; "En portada" solo el Administrador Principal, máximo 8)
   ============================================================= */
(() => {
  "use strict";
  const PN = window.PN;
  const { escapar, normal } = PN;

  let categorias = [];
  let marcas = [];
  let productos = []; // id, nombre, categoria_id, marca_id (para contar y la vista rápida)
  let filtroCat = "";
  let filtroMarca = "";
  let abiertaVista = null; // categoría con la vista rápida desplegada

  const PLANTILLAS = {
    A: "Plantilla A — banner con tarjetas y sello",
    B: "Plantilla B — encabezado y carrusel",
    C: "Plantilla C — producto destacado (Top 4)",
  };

  /* --- A) Datos --- */
  async function cargarDatos() {
    [categorias, marcas, productos] = await Promise.all([
      PN.api("categorias?select=*&order=nombre"),
      PN.api("marcas?select=*&order=nombre"),
      PN.api("productos?select=id,nombre,categoria_id,marca_id,stock&order=nombre"),
    ]);
  }
  const productosDe = (campo, id) => productos.filter((p) => p[campo] === id);

  async function dibujar() {
    abiertaVista = null;
    PN.contenido.innerHTML = `
      ${PN.cabecera("Categorías y Marcas",
        "Organiza el catálogo. Al eliminar una categoría, sus productos pasan a <strong>Sin categoría</strong>. Las marcas no se eliminan.")}
      <div class="pn-dos-columnas">
        <section class="pn-tarjeta" aria-labelledby="pn-tit-cat">
          <div class="pn-tarjeta__cabeza">
            <h2 id="pn-tit-cat">Categorías</h2>
            <button class="pn-btn pn-btn--primario pn-btn--chico" type="button" data-cm="nueva-cat">${PN.ICONO.mas} Nueva categoría</button>
          </div>
          <div class="pn-tarjeta__barra">${PN.buscador("Buscar categoría", filtroCat, "buscar-cat")}</div>
          <div data-cm="categorias">${PN.cargandoHtml()}</div>
        </section>
        <section class="pn-tarjeta" aria-labelledby="pn-tit-mar">
          <div class="pn-tarjeta__cabeza">
            <h2 id="pn-tit-mar">Marcas</h2>
            <button class="pn-btn pn-btn--primario pn-btn--chico" type="button" data-cm="nueva-marca">${PN.ICONO.mas} Nueva marca</button>
          </div>
          <div class="pn-tarjeta__barra">${PN.buscador("Buscar marca", filtroMarca, "buscar-marca")}</div>
          <div data-cm="marcas">${PN.cargandoHtml()}</div>
        </section>
      </div>`;

    const raiz = PN.contenido;
    raiz.querySelector('[data-campo="buscar-cat"]').addEventListener("input", (e) => { filtroCat = e.target.value; pintarCategorias(); });
    raiz.querySelector('[data-campo="buscar-marca"]').addEventListener("input", (e) => { filtroMarca = e.target.value; pintarMarcas(); });
    raiz.querySelector('[data-cm="nueva-cat"]').addEventListener("click", () => abrirCategoria());
    raiz.querySelector('[data-cm="nueva-marca"]').addEventListener("click", () => abrirMarca());
    raiz.querySelector('[data-cm="categorias"]').addEventListener("click", (e) => {
      const b = e.target.closest("[data-accion]");
      if (!b) return;
      const id = b.dataset.id === "sin" ? "sin" : Number(b.dataset.id);
      const c = categorias.find((x) => x.id === id);
      if (b.dataset.accion === "ver") { abiertaVista = abiertaVista === id ? null : id; pintarCategorias(); }
      if (b.dataset.accion === "editar" && c) abrirCategoria(c);
      if (b.dataset.accion === "eliminar" && c) eliminarCategoria(c);
    });
    raiz.querySelector('[data-cm="marcas"]').addEventListener("click", (e) => {
      const b = e.target.closest("[data-accion]");
      const m = b && marcas.find((x) => x.id === Number(b.dataset.id));
      if (m && b.dataset.accion === "editar") abrirMarca(m);
    });

    try {
      await cargarDatos();
      if (!PN.abierto("categorias")) return;
      pintarCategorias();
      pintarMarcas();
    } catch (error) {
      raiz.querySelector('[data-cm="categorias"]').innerHTML = PN.errorHtml(error);
      raiz.querySelector('[data-cm="marcas"]').innerHTML = "";
    }
  }

  async function recargar() {
    try {
      await cargarDatos();
      if (PN.abierto("categorias")) { pintarCategorias(); pintarMarcas(); }
    } catch (error) {
      PN.aviso(error.message, "error");
    }
  }

  /* --- B) Columna de categorías --- */
  function pintarCategorias() {
    const caja = PN.contenido.querySelector('[data-cm="categorias"]');
    if (!caja) return;
    const q = normal(filtroCat.trim());
    const filas = categorias.filter((c) => !q || normal(c.nombre).includes(q));
    const sinCat = productos.filter((p) => !p.categoria_id);

    const vistaRapida = (lista) => `
      <ul class="pn-vista-rapida">
        ${lista.length
          ? lista.map((p) => `<li><span>${escapar(p.nombre)}</span><span class="pn-stock pn-stock--${PN.nivelStock(p.stock)}">${p.stock}</span></li>`).join("")
          : "<li class=\"pn-vista-rapida__vacia\">Sin productos.</li>"}
      </ul>`;

    caja.innerHTML = `
      <ul class="pn-lista-items">
        ${filas.map((c) => {
          const suyos = productosDe("categoria_id", c.id);
          return `
          <li class="pn-item">
            <div class="pn-item__fila">
              <div class="pn-item__texto">
                <strong>${escapar(c.nombre)}</strong>
                <span class="pn-etiquetas">
                  <span class="pn-etiqueta pn-etiqueta--gris">${suyos.length} producto${suyos.length === 1 ? "" : "s"}</span>
                  ${c.mostrar_en_portada ? `<span class="pn-etiqueta">En página · Plantilla ${escapar(c.plantilla)}</span>` : ""}
                  ${c.mostrar_en_explora ? '<span class="pn-etiqueta pn-etiqueta--azul">Explora</span>' : ""}
                  ${c.es_prueba ? '<span class="pn-etiqueta pn-etiqueta--gris">Prueba</span>' : ""}
                </span>
              </div>
              <div class="pn-item__botones">
                <button class="pn-btn pn-btn--chico" type="button" data-accion="ver" data-id="${c.id}" aria-expanded="${abiertaVista === c.id}">${abiertaVista === c.id ? "Ocultar" : "Ver productos"}</button>
                <button class="pn-btn pn-btn--chico" type="button" data-accion="editar" data-id="${c.id}">Editar</button>
                <button class="pn-btn pn-btn--chico pn-btn--peligro-suave" type="button" data-accion="eliminar" data-id="${c.id}">Eliminar</button>
              </div>
            </div>
            ${abiertaVista === c.id ? vistaRapida(suyos) : ""}
          </li>`;
        }).join("")}
        ${!q || normal("sin categoria").includes(q) ? `
          <li class="pn-item pn-item--sin">
            <div class="pn-item__fila">
              <div class="pn-item__texto">
                <strong>Sin categoría</strong>
                <span class="pn-etiquetas"><span class="pn-etiqueta pn-etiqueta--rojo">${sinCat.length} producto${sinCat.length === 1 ? "" : "s"} · no se ven en la tienda</span></span>
              </div>
              <div class="pn-item__botones">
                <button class="pn-btn pn-btn--chico" type="button" data-accion="ver" data-id="sin">${abiertaVista === "sin" ? "Ocultar" : "Ver productos"}</button>
              </div>
            </div>
            ${abiertaVista === "sin" ? vistaRapida(sinCat) : ""}
          </li>` : ""}
      </ul>
      ${!filas.length && q ? '<p class="pn-vacio">Ninguna categoría coincide.</p>' : ""}`;
  }

  /* --- C) Ventana de categoría ---
     El Gestor de Inventario solo pone el nombre. El Administrador Principal además decide
     si se muestra en la página de inicio, con qué plantilla y sus textos e imágenes. */
  let editandoCat = null;
  let imagenesCat = {}; // { icono|imagen_pc|imagen_movil: { blob, url } | null (quitar) }

  function campoImagen(nombre, etiqueta, ruta) {
    return `
      <div class="pn-campo pn-campo--imagen" data-imagen="${nombre}">
        <span>${etiqueta}</span>
        <div class="pn-imagen-elegir">
          <img src="${escapar(PN.urlArchivo(ruta, "categorias"))}" alt="" data-vista="${nombre}">
          <div>
            <button class="pn-btn pn-btn--chico" type="button" data-elegir="${nombre}">${PN.ICONO.subir} Elegir imagen</button>
            <button class="pn-btn pn-btn--chico pn-btn--peligro-suave" type="button" data-quitar="${nombre}" ${ruta ? "" : "hidden"}>Quitar</button>
          </div>
          <input type="file" accept="image/*" hidden data-archivo="${nombre}">
        </div>
      </div>`;
  }

  function abrirCategoria(c = null) {
    editandoCat = c;
    imagenesCat = {};
    const admin = PN.esAdmin();
    const v = (campo) => escapar(c?.[campo] ?? "");
    const diseño = admin ? `
      <fieldset class="pn-grupo">
        <legend>Diseño en la tienda (solo Administrador Principal)</legend>
        <label class="pn-interruptor">
          <input type="checkbox" name="mostrar_en_explora" ${c?.mostrar_en_explora ? "checked" : ""}>
          <span class="pn-interruptor__pista" aria-hidden="true"></span>
          <span>Mostrar en “Explora” (fila principal de categorías)</span>
        </label>
        ${campoImagen("icono", "Ícono de la categoría", c?.icono)}
        <label class="pn-interruptor">
          <input type="checkbox" name="mostrar_en_portada" data-cm="portada" ${c?.mostrar_en_portada ? "checked" : ""}>
          <span class="pn-interruptor__pista" aria-hidden="true"></span>
          <span>Mostrar en página (sección propia en el inicio)</span>
        </label>
        <div data-cm="bloque-portada">
          <div class="pn-plantillas" role="radiogroup" aria-label="Plantilla">
            ${Object.entries(PLANTILLAS).map(([letra, texto]) => `
              <label class="pn-plantilla">
                <input type="radio" name="plantilla" value="${letra}" ${c?.plantilla === letra ? "checked" : ""}>
                <span class="pn-plantilla__letra">${letra}</span>
                <span class="pn-plantilla__texto">${escapar(texto.split(" — ")[1])}</span>
              </label>`).join("")}
          </div>
          <div class="pn-fila-campos">
            <label class="pn-campo"><span>Orden en el inicio (1 y 2 van arriba)</span>
              <input name="orden_portada" type="number" min="0" step="1" value="${c?.orden_portada ?? 0}"></label>
            <label class="pn-campo"><span>Texto del botón</span>
              <input name="texto_boton" type="text" maxlength="30" value="${v("texto_boton") || "Ver más"}"></label>
          </div>
          <div class="pn-fila-campos">
            <label class="pn-campo"><span>Título (vacío = nombre)</span><input name="titulo" type="text" maxlength="80" value="${v("titulo")}"></label>
            <label class="pn-campo" data-solo="A"><span>Subtítulo</span><input name="subtitulo" type="text" maxlength="120" value="${v("subtitulo")}"></label>
          </div>
          <div class="pn-fila-campos" data-solo="B C">
            <label class="pn-campo"><span>Encabezado (parte en negrita)</span><input name="encabezado_negrita" type="text" maxlength="80" value="${v("encabezado_negrita")}"></label>
            <label class="pn-campo"><span>Encabezado (resto)</span><input name="encabezado" type="text" maxlength="120" value="${v("encabezado")}"></label>
          </div>
          <div class="pn-fila-campos">
            <label class="pn-campo" data-solo="C"><span>Texto pequeño sobre el producto</span><input name="kicker" type="text" maxlength="80" value="${v("kicker")}"></label>
            <label class="pn-campo" data-solo="A"><span>Sello de las tarjetas</span><input name="sello" type="text" maxlength="40" value="${v("sello")}"></label>
          </div>
          <div data-solo="C">
            <span class="pn-campo__titulo">Productos de la Plantilla C</span>
            <div class="pn-opciones">
              <label><input type="radio" name="seleccion_c" value="automatico" ${c?.seleccion_c !== "manual" ? "checked" : ""}> Automático (los más vendidos)</label>
              <label><input type="radio" name="seleccion_c" value="manual" ${c?.seleccion_c === "manual" ? "checked" : ""}> Manual (los 4 que marques en Productos)</label>
            </div>
          </div>
          <label class="pn-campo"><span>Botones de filtro (separados por coma, ej. 32", QLED, Smart)</span>
            <input name="palabras_filtro" type="text" value="${escapar((c?.palabras_filtro || []).join(", "))}"></label>
          <div class="pn-fila-campos">
            ${campoImagen("imagen_pc", "Imagen para computadora", c?.imagen_pc)}
            ${campoImagen("imagen_movil", "Imagen para celular", c?.imagen_movil)}
          </div>
        </div>
      </fieldset>` : `
      <p class="pn-nota">El diseño en la tienda (mostrar en página, plantilla A, B o C y Explora) lo define el Administrador Principal.</p>`;

    PN.ventana({
      titulo: c ? "Editar categoría" : "Nueva categoría",
      ancho: admin ? "grande" : "",
      textoGuardar: c ? "Guardar cambios" : "Crear categoría",
      html: `
        <label class="pn-campo">
          <span>Nombre de la categoría</span>
          <input name="nombre" type="text" maxlength="60" required value="${v("nombre")}">
        </label>
        ${diseño}`,
      alAbrir: (form) => {
        if (!admin) return;
        const actualizar = () => {
          const portada = form.elements.mostrar_en_portada.checked;
          form.querySelector('[data-cm="bloque-portada"]').hidden = !portada;
          const letra = form.querySelector('input[name="plantilla"]:checked')?.value || "";
          form.querySelectorAll("[data-solo]").forEach((el) => { el.hidden = !el.dataset.solo.split(" ").includes(letra); });
        };
        // (se escucha en el grupo de diseño, que se crea de nuevo en cada ventana)
        form.querySelector('[data-cm="bloque-portada"]').closest("fieldset").addEventListener("change", actualizar);
        actualizar();
        form.querySelectorAll("[data-elegir]").forEach((b) => b.addEventListener("click", () =>
          form.querySelector(`[data-archivo="${b.dataset.elegir}"]`).click()));
        form.querySelectorAll("[data-archivo]").forEach((input) => input.addEventListener("change", async () => {
          const campo = input.dataset.archivo;
          const archivo = input.files[0];
          input.value = "";
          if (!archivo) return;
          try {
            const blob = await PN.aWebp(archivo, campo === "icono" ? 400 : 2000);
            imagenesCat[campo] = { blob, url: URL.createObjectURL(blob) };
            form.querySelector(`[data-vista="${campo}"]`).src = imagenesCat[campo].url;
            form.querySelector(`[data-quitar="${campo}"]`).hidden = false;
          } catch (error) { PN.falloVentana(error.message); }
        }));
        form.querySelectorAll("[data-quitar]").forEach((b) => b.addEventListener("click", () => {
          imagenesCat[b.dataset.quitar] = null;
          form.querySelector(`[data-vista="${b.dataset.quitar}"]`).src = PN.urlArchivo("", "categorias");
          b.hidden = true;
        }));
      },
      alGuardar: guardarCategoria,
    });
  }

  async function guardarCategoria(form) {
    const d = Object.fromEntries(new FormData(form));
    const nombre = (d.nombre || "").trim();
    if (nombre.length < 2) throw new Error("Escribe el nombre de la categoría (mínimo 2 letras).");
    if (categorias.some((c) => c.id !== editandoCat?.id && normal(c.nombre) === normal(nombre))) {
      throw new Error("Ya existe una categoría con ese nombre.");
    }
    const fila = { nombre };
    if (!editandoCat) {
      // Identificador único para la dirección de la tienda (no cambia al renombrar)
      let slug = PN.crearSlug(nombre);
      let n = 2;
      while (categorias.some((c) => c.slug === slug)) slug = `${PN.crearSlug(nombre)}_${n++}`;
      fila.slug = slug;
    }

    if (PN.esAdmin()) {
      const portada = Boolean(d.mostrar_en_portada);
      if (portada && !d.plantilla) throw new Error("Elige la plantilla (A, B o C) para mostrarla en la página.");
      Object.assign(fila, {
        mostrar_en_explora: Boolean(d.mostrar_en_explora),
        mostrar_en_portada: portada,
        plantilla: d.plantilla || null,
        orden_portada: Number(d.orden_portada) || 0,
        texto_boton: (d.texto_boton || "").trim() || "Ver más",
        titulo: (d.titulo || "").trim() || null,
        subtitulo: (d.subtitulo || "").trim() || null,
        encabezado_negrita: (d.encabezado_negrita || "").trim() || null,
        encabezado: (d.encabezado || "").trim() || null,
        kicker: (d.kicker || "").trim() || null,
        sello: (d.sello || "").trim() || null,
        seleccion_c: d.seleccion_c === "manual" ? "manual" : "automatico",
        palabras_filtro: (d.palabras_filtro || "").split(",").map((t) => t.trim()).filter(Boolean),
      });
      // Imágenes: se suben a la carpeta "categorias"
      const viejas = [];
      for (const [campo, valor] of Object.entries(imagenesCat)) {
        if (editandoCat?.[campo]) viejas.push(editandoCat[campo]);
        if (valor === null) { fila[campo] = null; continue; }
        const ruta = `${fila.slug || editandoCat.slug}/${campo}-${Date.now()}.webp`;
        fila[campo] = await PN.subirArchivo("categorias", ruta, valor.blob, "image/webp");
      }
      imagenesCat = {};
      if (editandoCat) {
        await PN.api(`categorias?id=eq.${editandoCat.id}`, { metodo: "PATCH", cuerpo: fila, prefer: "return=minimal" });
      } else {
        await PN.api("categorias", { metodo: "POST", cuerpo: fila, prefer: "return=minimal" });
      }
      await PN.borrarArchivos("categorias", viejas);
    } else if (editandoCat) {
      await PN.api(`categorias?id=eq.${editandoCat.id}`, { metodo: "PATCH", cuerpo: fila, prefer: "return=minimal" });
    } else {
      await PN.api("categorias", { metodo: "POST", cuerpo: fila, prefer: "return=minimal" });
    }
    PN.aviso(editandoCat ? "Categoría actualizada." : `Categoría “${nombre}” creada.`);
    await recargar();
  }

  async function eliminarCategoria(c) {
    const n = productosDe("categoria_id", c.id).length;
    const ok = await PN.confirmar({
      titulo: "¿Estás seguro?",
      texto: n
        ? `Se eliminará la categoría “${c.nombre}”. Sus ${n} producto${n === 1 ? "" : "s"} pasarán a “Sin categoría” y dejarán de verse en la tienda hasta que les asignes otra.`
        : `Se eliminará la categoría “${c.nombre}”.`,
      si: "Sí, eliminar",
    });
    if (!ok) return;
    try {
      await PN.api(`categorias?id=eq.${c.id}`, { metodo: "DELETE", prefer: "return=minimal" });
      await PN.borrarArchivos("categorias", [c.icono, c.imagen_pc, c.imagen_movil]);
      PN.aviso(`Categoría “${c.nombre}” eliminada.`);
      await recargar();
    } catch (error) {
      PN.aviso(error.message, "error");
    }
  }

  /* --- D) Columna de marcas --- */
  function pintarMarcas() {
    const caja = PN.contenido.querySelector('[data-cm="marcas"]');
    if (!caja) return;
    const q = normal(filtroMarca.trim());
    const filas = marcas.filter((m) => !q || normal(m.nombre).includes(q));
    const enPortada = marcas.filter((m) => m.en_portada).length;
    caja.innerHTML = `
      <p class="pn-nota pn-nota--barra">${enPortada} de 8 marcas en la portada (“Conoce las marcas”).</p>
      ${filas.length ? `
      <ul class="pn-marcas">
        ${filas.map((m) => {
          const n = productosDe("marca_id", m.id).length;
          return `
          <li class="pn-marca">
            <img src="${escapar(PN.urlArchivo(m.logo, "marcas"))}" alt="" loading="lazy">
            <div class="pn-marca__texto">
              <strong>${escapar(m.nombre)}</strong>
              <small>${n} producto${n === 1 ? "" : "s"}</small>
              ${m.en_portada ? `<span class="pn-etiqueta">Portada · ${m.orden_portada}</span>` : ""}
            </div>
            <button class="pn-btn pn-btn--chico" type="button" data-accion="editar" data-id="${m.id}">Editar</button>
          </li>`;
        }).join("")}
      </ul>` : `<p class="pn-vacio">${q ? "Ninguna marca coincide." : "Todavía no hay marcas."}</p>`}`;
  }

  /* --- E) Ventana de marca --- */
  let editandoMarca = null;
  let logoNuevo; // undefined = sin cambio · null = quitar · { blob, url } = nuevo

  function abrirMarca(m = null) {
    editandoMarca = m;
    logoNuevo = undefined;
    const admin = PN.esAdmin();
    PN.ventana({
      titulo: m ? "Editar marca" : "Nueva marca",
      textoGuardar: m ? "Guardar cambios" : "Crear marca",
      html: `
        <label class="pn-campo">
          <span>Nombre de la marca</span>
          <input name="nombre" type="text" maxlength="60" required value="${escapar(m?.nombre)}">
        </label>
        <div class="pn-campo pn-campo--imagen">
          <span>Logo (sin logo, la tienda muestra el de Home Verde)</span>
          <div class="pn-imagen-elegir pn-imagen-elegir--logo">
            <img src="${escapar(PN.urlArchivo(m?.logo, "marcas"))}" alt="" data-cm="vista-logo">
            <div>
              <button class="pn-btn pn-btn--chico" type="button" data-cm="elegir-logo">${PN.ICONO.subir} Subir logo</button>
              <button class="pn-btn pn-btn--chico pn-btn--peligro-suave" type="button" data-cm="quitar-logo" ${m?.logo ? "" : "hidden"}>Quitar</button>
            </div>
            <input type="file" accept="image/*" hidden data-cm="archivo-logo">
          </div>
        </div>
        ${admin ? `
        <fieldset class="pn-grupo">
          <legend>Portada (solo Administrador Principal)</legend>
          <label class="pn-interruptor">
            <input type="checkbox" name="en_portada" ${m?.en_portada ? "checked" : ""}>
            <span class="pn-interruptor__pista" aria-hidden="true"></span>
            <span>Mostrar en “Conoce las marcas” (máximo 8)</span>
          </label>
          <label class="pn-campo"><span>Orden en la portada</span>
            <input name="orden_portada" type="number" min="0" step="1" value="${m?.orden_portada ?? 0}"></label>
        </fieldset>` : ""}
        <p class="pn-nota">Las marcas no se pueden eliminar, solo editar.</p>`,
      alAbrir: (form) => {
        const input = form.querySelector('[data-cm="archivo-logo"]');
        form.querySelector('[data-cm="elegir-logo"]').addEventListener("click", () => input.click());
        input.addEventListener("change", async () => {
          const archivo = input.files[0];
          input.value = "";
          if (!archivo) return;
          try {
            const blob = await PN.aWebp(archivo, 600);
            logoNuevo = { blob, url: URL.createObjectURL(blob) };
            form.querySelector('[data-cm="vista-logo"]').src = logoNuevo.url;
            form.querySelector('[data-cm="quitar-logo"]').hidden = false;
          } catch (error) { PN.falloVentana(error.message); }
        });
        form.querySelector('[data-cm="quitar-logo"]').addEventListener("click", (e) => {
          logoNuevo = null;
          form.querySelector('[data-cm="vista-logo"]').src = PN.urlArchivo("", "marcas");
          e.currentTarget.hidden = true;
        });
      },
      alGuardar: guardarMarca,
    });
  }

  async function guardarMarca(form) {
    const d = Object.fromEntries(new FormData(form));
    const nombre = (d.nombre || "").trim();
    if (!nombre) throw new Error("Escribe el nombre de la marca.");
    if (marcas.some((m) => m.id !== editandoMarca?.id && normal(m.nombre) === normal(nombre))) {
      throw new Error("Ya existe una marca con ese nombre.");
    }
    const fila = { nombre };
    if (!editandoMarca) {
      let slug = PN.crearSlug(nombre);
      let n = 2;
      while (marcas.some((m) => m.slug === slug)) slug = `${PN.crearSlug(nombre)}_${n++}`;
      fila.slug = slug;
    }
    if (PN.esAdmin()) {
      fila.en_portada = Boolean(d.en_portada);
      fila.orden_portada = Number(d.orden_portada) || 0;
    }
    const logoViejo = editandoMarca?.logo;
    if (logoNuevo === null) fila.logo = null;
    if (logoNuevo) {
      fila.logo = await PN.subirArchivo("marcas", `${fila.slug || editandoMarca.slug}-${Date.now()}.webp`, logoNuevo.blob, "image/webp");
    }
    if (editandoMarca) {
      await PN.api(`marcas?id=eq.${editandoMarca.id}`, { metodo: "PATCH", cuerpo: fila, prefer: "return=minimal" });
    } else {
      await PN.api("marcas", { metodo: "POST", cuerpo: fila, prefer: "return=minimal" });
    }
    if (logoNuevo !== undefined && logoViejo) await PN.borrarArchivos("marcas", [logoViejo]);
    logoNuevo = undefined;
    PN.aviso(editandoMarca ? "Marca actualizada." : `Marca “${nombre}” creada.`);
    await recargar();
  }

  PN.modulo("categorias", dibujar);
})();
