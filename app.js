/* =============================================================
   HOMEVERDE — Comportamiento
   1. Referencias y preferencias
   2. Marcas y mensajes del camión (de uno en uno, bucle infinito)
   3. Pausa de los carruseles al salir de la bienvenida
   4. Botón "Bienvenido": salida de la bienvenida y entrada al panel
   5. Panel superior: texto animado "HOME VERDE - BOLIVIA"
   6. Panel superior: paridad táctil y botones solo visuales
   7. Panel superior: desplegable de ubicación (9 departamentos)
   8. Carrusel principal (Fase 4): rotación, bucle, barritas y deslizamiento táctil
   9. Contador de promociones (Fase 5): cuenta regresiva y carrusel de 4 tarjetas
  10. Banner 3 con video (Fase 7): reproducción en bucle y pausa fuera de pantalla
  11. Categorías con plantillas (Fases 8, 9 y 11): configuración, Diseños A, B y C y despachador A/B/C
  12. Conoce las marcas (Fase 10): arreglo MARCAS y renderSeccionMarcas()
  13. Banner 4 informativo (Fase 12): textos editables BANNER4_TEXTOS
  14. ¿Necesitas ayuda? (Fase 13): órbita en CSS; Servicio técnico, Pedidos y Atención → WhatsApp
  15. Pie de página (Fase 14): desplegables del acordeón en celular
  16. Datos de la tienda desde Supabase (catálogo y marcas, con respaldo local)
  17. Catálogo: direcciones (#/catalogo…), buscador, filtros y todas las marcas
  18. Detalle de producto (ventana con fotos, precio, garantía y descripción)
  19. Carrito: guardado en el navegador, contador del panel y vista #/carrito
  20. Nota de venta: datos del cliente, pedido en Supabase, PDF y WhatsApp
  21. Sesión: entrar con Google, invitado, datos del cliente y regla del pedido
  22. Favoritos: corazón, listas "Para mi hogar" / "Futuros regalos" y vista #/favoritos
  23. Ventana de documentos: Privacidad, Términos, Garantía y Servicio técnico
  24. Arranque: vuelta de Google, datos de la tienda y vista según la dirección
   ============================================================= */

(() => {
  "use strict";

  /* ---------- 1. Referencias y preferencias ---------- */
  const intro = document.getElementById("intro");
  const startBtn = document.getElementById("start-btn");
  const home = document.getElementById("home");
  const header = home.querySelector(".hv-header");

  // Si el usuario pide menos movimiento, el camión no sale animado.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Convierte un tiempo CSS ("3s" o "800ms") a milisegundos.
  const toMs = (value) => {
    const v = value.trim();
    return v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000;
  };


  /* ---------- 1.1 Carrusel con clases (marcas y mensajes del camión) ----------
     Muestra un elemento a la vez y lo cambia cada "step" ms:
     el actual recibe .is-leaving (sale), el siguiente .is-active (entra).
     Cuando el que salió termina, vuelve a su posición de espera sin animación.
     Devuelve el id del intervalo para poder detenerlo. */
  const startCycler = (items, step, leaveMs) => {
    if (!items.length) return null;
    let index = 0;
    items[0].classList.add("is-active");
    return setInterval(() => {
      const current = items[index];
      index = (index + 1) % items.length;
      current.classList.remove("is-active");
      current.classList.add("is-leaving");
      setTimeout(() => {
        current.style.transition = "none";
        current.classList.remove("is-leaving");
        current.getBoundingClientRect(); // aplica la posición de espera antes de reactivar la transición
        current.style.transition = "";
      }, leaveMs);
      items[index].classList.add("is-active");
    }, step);
  };


  /* ---------- 2. Marcas (arriba) y mensajes de la caja del camión ----------
     - Marcas: cada 2,2 s entra una desde la derecha y la anterior sale por la izquierda.
     - Caja del camión: cada 2 s el mensaje sube y entra el siguiente desde abajo
       (HOME VERDE -> ¿Lo quieres? -> ¡Lo tienes! -> ...).
     Las transiciones están en style.css (secciones 6 y 7). */
  const brandTimer = startCycler(Array.from(intro.querySelectorAll(".intro-brands__logo")), 2200, 950);
  const adTimer = startCycler(Array.from(intro.querySelectorAll(".truck__ad")), 2000, 750);


  /* ---------- 3. Pausa de los carruseles al salir de la bienvenida ---------- */
  const stopCycle = () => {
    clearInterval(brandTimer);
    clearInterval(adTimer);
  };


  /* ---------- 4. Botón "Bienvenido": salida de la bienvenida ----------
     1) Detiene el paso de marcas.
     2) Añade .is-leaving: el camión arranca, logo y botón se desvanecen y la intro se funde.
     3) Muestra la vista principal con el panel superior (Fase 2) y,
        al terminar, retira la bienvenida del documento. */
  const LEAVE_TOTAL = reduceMotion ? 700 : 1500; // coincide con los tiempos de la sección 8 de style.css

  startBtn.addEventListener("click", () => {
    stopCycle();
    startBtn.disabled = true;

    // Prepara la vista principal debajo de la bienvenida.
    home.hidden = false;
    intro.classList.add("is-leaving");

    // El panel aparece (animación de entrada en style.css, sección 9.1) mientras la bienvenida se desvanece.
    setTimeout(() => home.classList.add("is-visible"), reduceMotion ? 0 : 700);

    // Al terminar: se quita la bienvenida (deja de animarse) y se libera el scroll.
    setTimeout(() => {
      intro.hidden = true;
      document.body.classList.remove("is-intro");
      // Barra del navegador del celular en verde bosque, igual que el panel superior
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#053824");
      header.focus({ preventScroll: true }); // lleva el foco al panel para lectores de pantalla y teclado
    }, LEAVE_TOTAL);
  }, { once: true });


  /* ---------- 5. Panel superior: texto animado "HOME VERDE - BOLIVIA" ----------
     Divide el texto en un <span> por letra. Cada letra recibe un retardo
     escalonado, así el brillo recorre la frase de izquierda a derecha
     (animación hv-letter-glow en style.css, sección 9.5). */
  const sweep = home.querySelector(".hv-brand-sweep");

  if (sweep) {
    const LETTER_STEP = 0.1; // segundos entre una letra y la siguiente

    [...sweep.dataset.text].forEach((char, i) => {
      const letter = document.createElement("span");
      letter.className = "hv-brand-sweep__letter";
      letter.setAttribute("aria-hidden", "true"); // el texto completo ya está en aria-label
      if (char === " ") {
        letter.classList.add("hv-brand-sweep__letter--space");
      } else {
        letter.textContent = char;
      }
      letter.style.animationDelay = `${(i * LETTER_STEP).toFixed(1)}s`;
      sweep.appendChild(letter);
    });
  }


  /* ---------- 6. Panel superior: paridad táctil ----------
     En celular no hay cursor, así que al tocar un botón se le añade .is-touched
     (mismo aspecto que el hover en computadora). Al soltar, la clase se mantiene
     un instante para que el estiramiento elástico y el cambio de color se aprecien. */
  const TOUCH_HOLD = 350; // ms que dura el efecto después de levantar el dedo

  home.querySelectorAll(".hv-touch").forEach((el) => {
    let releaseTimer = null;

    const press = () => {
      clearTimeout(releaseTimer);
      el.classList.add("is-touched");
    };

    const release = () => {
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => el.classList.remove("is-touched"), TOUCH_HOLD);
    };

    el.addEventListener("touchstart", press, { passive: true });
    el.addEventListener("touchend", release);
    el.addEventListener("touchcancel", release);
  });

  // El buscador, el logo y los botones de categoría se programan en la sección 17.


  /* ---------- 7. Panel superior: desplegable de ubicación ----------
     El botón "Ingresa tu ubicación" abre la lista de los 9 departamentos.
     - Al elegir uno, el botón muestra ese departamento y la lista se cierra.
     - Se cierra también al tocar fuera, con Escape o al salir con Tab.
     - Con teclado: flechas para moverse, Enter o Espacio para elegir.
     La elección se guarda en este navegador (localStorage "hv-departamento"): se recuerda
     al volver, llena el departamento de la nota de venta y elige el número de WhatsApp
     del pedido (La Paz o interior). No filtra productos. */
  const CLAVE_DEPARTAMENTO = "hv-departamento";
  const leerDepartamento = () => {
    try { return localStorage.getItem(CLAVE_DEPARTAMENTO) || ""; } catch { return ""; }
  };
  // Muestra un departamento en el botón (y lo guarda). La define el selector de abajo;
  // la nota de venta (sección 20) la usa para que el panel y el formulario coincidan.
  let marcarDepartamento = () => {};

  const locationWrap = home.querySelector(".hv-location-wrap");

  if (locationWrap) {
    const locationBtn = locationWrap.querySelector(".hv-location");
    const locationText = locationWrap.querySelector(".hv-location__text");
    const options = [...locationWrap.querySelectorAll(".hv-location-menu__option")];

    const isOpen = () => locationWrap.hasAttribute("data-open");

    // Abre la lista y enfoca el departamento elegido (o el primero).
    const openMenu = (focusOption = true) => {
      locationWrap.setAttribute("data-open", "");
      locationBtn.setAttribute("aria-expanded", "true");
      if (focusOption) {
        const current = options.find((o) => o.getAttribute("aria-selected") === "true") || options[0];
        current.focus({ preventScroll: true });
      }
    };

    // Cierra la lista; si se pide, devuelve el foco al botón.
    const closeMenu = (returnFocus = false) => {
      locationWrap.removeAttribute("data-open");
      locationBtn.setAttribute("aria-expanded", "false");
      if (returnFocus) locationBtn.focus({ preventScroll: true });
    };

    // Marca un departamento por su nombre, lo muestra en el botón y lo guarda en el navegador.
    marcarDepartamento = (nombre, guardar = true) => {
      const option = options.find((o) => o.textContent.trim() === nombre);
      if (!option) return;
      options.forEach((o) => o.setAttribute("aria-selected", String(o === option)));
      locationText.textContent = nombre;
      if (guardar) {
        try { localStorage.setItem(CLAVE_DEPARTAMENTO, nombre); } catch { /* navegador sin almacenamiento */ }
      }
    };

    // Elegido desde la lista: se marca y se cierra la lista.
    const selectOption = (option) => {
      marcarDepartamento(option.textContent.trim());
      closeMenu(true);
    };

    // Al cargar la página: el departamento que eligió la última vez
    marcarDepartamento(leerDepartamento(), false);

    locationBtn.addEventListener("click", () => (isOpen() ? closeMenu() : openMenu()));

    // Flecha abajo / arriba sobre el botón también abre la lista.
    locationBtn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openMenu();
      }
    });

    options.forEach((option, index) => {
      option.addEventListener("click", () => selectOption(option));

      option.addEventListener("keydown", (event) => {
        const go = (i) => options[(i + options.length) % options.length].focus({ preventScroll: true });
        switch (event.key) {
          case "ArrowDown": event.preventDefault(); go(index + 1); break;
          case "ArrowUp":   event.preventDefault(); go(index - 1); break;
          case "Home":      event.preventDefault(); go(0); break;
          case "End":       event.preventDefault(); go(options.length - 1); break;
          case "Enter":
          case " ":         event.preventDefault(); selectOption(option); break;
          case "Escape":    event.preventDefault(); closeMenu(true); break;
          case "Tab":       closeMenu(); break;
        }
      });

      // Paridad táctil: resalta la opción mientras se toca.
      option.addEventListener("touchstart", () => option.classList.add("is-touched"), { passive: true });
      option.addEventListener("touchend", () => option.classList.remove("is-touched"));
      option.addEventListener("touchcancel", () => option.classList.remove("is-touched"));
    });

    // Tocar o hacer clic fuera del selector lo cierra.
    document.addEventListener("pointerdown", (event) => {
      if (isOpen() && !locationWrap.contains(event.target)) closeMenu();
    });
  }


  /* ---------- 8. Carrusel principal (Fase 4 · Carrusel 1) ----------
     - Rota solo cada --hv-carousel-interval (3 s, en style.css) con un desplazamiento suave.
     - Bucle continuo 1 → 2 → 3 → 4 → 5 → 1: al final hay una copia del banner 1;
       al llegar a ella se salta sin animación al banner 1 real (el cambio no se nota).
     - Barritas: al tocar una se salta a ese banner y el temporizador vuelve a empezar.
     - Celular: se puede deslizar con el dedo; mientras se arrastra, la rotación se pausa.
     - Solo rota cuando el carrusel está a la vista y la pestaña está activa (ahorra batería).
     - Si falta una imagen, se muestra un marco con el nombre del archivo esperado. */
  const carousel = home.querySelector(".hv-hero-carousel");

  if (carousel) {
    const viewport = carousel.querySelector(".hv-carousel-viewport");
    const track = carousel.querySelector(".hv-carousel-track");
    const slides = [...track.querySelectorAll(".hv-carousel-slide")];
    const dots = [...carousel.querySelectorAll(".hv-carousel-dot")];
    const total = slides.length;
    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const SWIPE_THRESHOLD = 0.15; // fracción del ancho que hay que deslizar para cambiar de banner

    // Copia del banner 1 al final de la pista (decorativa: oculta a lectores y al teclado).
    const clone = slides[0].cloneNode(true);
    clone.classList.add("is-clone");
    clone.setAttribute("aria-hidden", "true");
    clone.removeAttribute("aria-label");
    clone.inert = true;
    track.appendChild(clone);

    const interval = toMs(getComputedStyle(carousel).getPropertyValue("--hv-carousel-interval"));

    let index = 0;          // posición en la pista (0 a total; "total" es la copia del banner 1)
    let timer = null;
    let inView = false;     // el carrusel está en pantalla
    let focusPaused = false;
    let dragging = false;

    // Mueve la pista a la posición actual, más un desplazamiento opcional (arrastre con el dedo).
    const setPosition = (offsetPx = 0) => {
      track.style.transform = `translateX(calc(${-index * 100}% + ${offsetPx}px))`;
    };

    // ¿La pista se anima? (con movimiento reducido no hay transición)
    const animates = () => parseFloat(getComputedStyle(track).transitionDuration) > 0;

    // Marca la barrita activa y reinicia su relleno; solo el banner visible es accesible por teclado.
    const updateState = () => {
      const active = index % total;
      dots.forEach((dot, i) => {
        const isActive = i === active;
        dot.classList.remove("is-active");
        if (isActive) {
          void dot.offsetWidth; // reinicia la animación de relleno desde cero
          dot.classList.add("is-active");
          dot.setAttribute("aria-current", "true");
        } else {
          dot.removeAttribute("aria-current");
        }
      });
      slides.forEach((slide, i) => { slide.inert = i !== active; });
    };

    // Va a una posición de la pista, con o sin animación.
    const goTo = (newIndex, animate = true) => {
      if (!animate) track.classList.add("is-jumping");
      index = newIndex;
      setPosition();
      updateState();
      if (!animate) {
        void track.offsetWidth; // aplica la posición antes de devolver la transición
        track.classList.remove("is-jumping");
      }
      // Con movimiento reducido no hay transición: al avanzar a la copia, se pasa al instante al banner 1.
      if (index === total && animate && !animates()) goTo(0, false);
    };

    const next = () => goTo(index + 1);

    const prev = () => {
      if (index === 0) goTo(total, false); // desde el banner 1, la copia permite retroceder sin saltos
      goTo(index - 1);
    };

    // Al terminar de llegar a la copia del banner 1, se pasa al banner 1 real sin que se note.
    track.addEventListener("transitionend", (event) => {
      if (event.target === track && event.propertyName === "transform" && index === total) {
        goTo(0, false);
      }
    });

    // Temporizador: programa el siguiente cambio solo si el carrusel debe estar rotando.
    const canRotate = () => inView && !dragging && !focusPaused && !document.hidden;

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        if (canRotate()) next(); // por si se abrió el menú del corazón mientras esperaba
        schedule();
      }, interval);
    };

    const pause = () => {
      clearTimeout(timer);
      carousel.classList.add("is-paused");
    };

    const resume = () => {
      carousel.classList.remove("is-paused");
      updateState(); // el relleno de la barrita vuelve a empezar junto con el temporizador
      schedule();
    };

    // Barritas: saltan al banner elegido y reinician el temporizador.
    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => {
        if (index === total) goTo(0, false);
        goTo(i);
        schedule();
      });
    });

    // Rota solo mientras el carrusel está a la vista (también tras cerrar la bienvenida).
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? resume() : pause();
    }, { threshold: 0.25 }).observe(carousel);

    // Pestaña oculta: se detiene; al volver, sigue desde donde estaba.
    document.addEventListener("visibilitychange", () => (document.hidden ? pause() : resume()));

    // Con el teclado dentro del carrusel, la rotación se pausa para poder elegir con calma.
    carousel.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) {
        focusPaused = true;
        pause();
      }
    });
    carousel.addEventListener("focusout", (event) => {
      if (focusPaused && !carousel.contains(event.relatedTarget)) {
        focusPaused = false;
        resume();
      }
    });

    // Deslizamiento con el dedo (celular).
    let startX = 0;
    let startY = 0;
    let deltaX = 0;
    let axis = null; // "x" si el gesto es horizontal, "y" si es scroll vertical

    viewport.addEventListener("touchstart", (event) => {
      const t = event.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      deltaX = 0;
      axis = null;
    }, { passive: true });

    viewport.addEventListener("touchmove", (event) => {
      const t = event.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      // Decide la dirección del gesto en los primeros píxeles.
      if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (axis === "x") {
          dragging = true;
          pause();
          if (index === total) goTo(0, false);
          if (index === 0 && dx > 0) goTo(total, false); // permite arrastrar hacia el banner 5
          track.classList.add("is-dragging");
        }
      }

      if (dragging) {
        deltaX = dx;
        setPosition(deltaX); // la pista sigue al dedo
      }
    }, { passive: true });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("is-dragging");
      const limit = viewport.clientWidth * SWIPE_THRESHOLD;
      if (deltaX < -limit) next();
      else if (deltaX > limit) prev();
      else goTo(index); // no alcanzó: vuelve a su lugar
      resume();
    };

    viewport.addEventListener("touchend", endDrag);
    viewport.addEventListener("touchcancel", endDrag);

    // Relleno difuminado y respaldo de imagen para cada diapositiva (incluida la copia).
    track.querySelectorAll(".hv-carousel-slide").forEach((slide) => {
      const btn = slide.querySelector(".hv-carousel-btn");
      const img = slide.querySelector(".hv-carousel-img");
      const source = slide.querySelector("source");
      const fallback = slide.querySelector(".hv-carousel-fallback");

      const onLoad = () => {
        slide.classList.remove("is-missing");
        btn.style.setProperty("--hv-slide-bg", `url("${img.currentSrc || img.src}")`);
      };

      const onError = () => {
        const expected = mobileQuery.matches ? source.getAttribute("srcset") : img.getAttribute("src");
        fallback.textContent = `Falta la imagen: ${expected}`;
        slide.classList.add("is-missing");
      };

      img.addEventListener("load", onLoad);
      img.addEventListener("error", onError);
      if (img.complete) (img.naturalWidth ? onLoad : onError)();
    });

    goTo(0, false);
  }


  /* ---------- 9. Contador de promociones (Fase 5) ----------
     A) Reloj en cuenta regresiva (Hrs : Mins : Segs).
     B) Carrusel de 4 tarjetas que rota cada --hv-countdown-interval (3 s, en style.css):
        en cada giro la primera tarjeta se desliza y pasa al final (bucle infinito).
        Se puede deslizar con el dedo; se pausa al arrastrar, fuera de pantalla,
        con la pestaña oculta o al navegar con teclado. */

  // ▼▼▼ CONFIGURACIÓN DEL CONTADOR ▼▼▼
  // null  → la oferta "vence" cada día a medianoche (hora de Bolivia) y el reloj vuelve a empezar.
  // fecha → cuenta hasta esa fecha y hora exacta. Ejemplo: "2026-12-24T23:59:59-04:00"
  const COUNTDOWN_END = null;
  const BOLIVIA_UTC_OFFSET_MIN = -240; // Bolivia = UTC-4
  // ▲▲▲ CONFIGURACIÓN DEL CONTADOR ▲▲▲

  const countdown = home.querySelector(".hv-countdown-section");

  if (countdown) {
    /* --- A) Reloj --- */
    const clock = countdown.querySelector(".hv-countdown-clock");
    const digits = {
      hours: clock.querySelector('[data-unit="hours"]'),
      minutes: clock.querySelector('[data-unit="minutes"]'),
      seconds: clock.querySelector('[data-unit="seconds"]'),
    };
    const pad = (n) => String(n).padStart(2, "0");

    // Próxima medianoche en Bolivia, expresada como instante absoluto (ms).
    const nextBoliviaMidnight = () => {
      const offsetMs = BOLIVIA_UTC_OFFSET_MIN * 60000;
      const bolivia = new Date(Date.now() + offsetMs); // sus campos UTC = hora local de Bolivia
      return Date.UTC(bolivia.getUTCFullYear(), bolivia.getUTCMonth(), bolivia.getUTCDate() + 1) - offsetMs;
    };

    let target = COUNTDOWN_END ? Date.parse(COUNTDOWN_END) : nextBoliviaMidnight();
    let lastLabelMinute = -1;

    const tick = () => {
      let remaining = target - Date.now();
      if (remaining <= 0) {
        if (COUNTDOWN_END) {
          remaining = 0;
          countdown.classList.add("is-finished");
        } else {
          target = nextBoliviaMidnight(); // empieza un nuevo día de oferta
          remaining = target - Date.now();
        }
      }
      const totalSec = Math.floor(remaining / 1000);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;

      digits.hours.textContent = pad(h);
      digits.minutes.textContent = pad(m);
      digits.seconds.textContent = pad(s);

      // Para lectores de pantalla se actualiza una vez por minuto (no cada segundo).
      if (m !== lastLabelMinute) {
        lastLabelMinute = m;
        clock.setAttribute("aria-label", `Tiempo restante de la oferta: ${h} horas y ${m} minutos`);
      }
    };

    tick();
    setInterval(tick, 1000);

    /* --- B) Carrusel de 4 tarjetas --- */
    const viewport = countdown.querySelector(".hv-countdown-viewport");
    const track = countdown.querySelector(".hv-countdown-track");
    const originals = [...track.children];

    // Copias decorativas al final: así, al girar, nunca queda un hueco vacío a la derecha.
    originals.forEach((item) => {
      const copy = item.cloneNode(true);
      copy.classList.add("is-clone");
      copy.setAttribute("aria-hidden", "true");
      copy.querySelector("button").tabIndex = -1;
      track.appendChild(copy);
    });

    const cardInterval = toMs(getComputedStyle(countdown).getPropertyValue("--hv-countdown-interval"));
    let cardTimer = null;
    let cardsInView = false;
    let cardsFocusPaused = false;
    let cardsDragging = false;
    let busy = false; // hay un desplazamiento en curso

    // Distancia de un paso: ancho de una tarjeta + separación.
    const stepWidth = () => {
      const first = track.firstElementChild.getBoundingClientRect().width;
      return first + parseFloat(getComputedStyle(track).columnGap || 0);
    };

    const setOffset = (px) => { track.style.transform = `translateX(${px}px)`; };
    const trackAnimates = () => parseFloat(getComputedStyle(track).transitionDuration) > 0;

    // Aplica un cambio de posición o de orden sin animación.
    const jump = (fn) => {
      track.classList.add("is-jumping");
      fn();
      void track.offsetWidth;
      track.classList.remove("is-jumping");
    };

    // Mueve la pista a un desplazamiento con animación y luego ejecuta "done".
    const animateTo = (px, done) => {
      const current = parseFloat(track.style.transform.slice(11)) || 0; // "translateX(" = 11 caracteres
      if (!trackAnimates() || Math.abs(current - px) < 0.5) { // sin movimiento real no hay transitionend
        setOffset(px);
        done && done();
        return;
      }
      const onEnd = (event) => {
        if (event.target !== track || event.propertyName !== "transform") return;
        track.removeEventListener("transitionend", onEnd);
        done && done();
      };
      track.addEventListener("transitionend", onEnd);
      setOffset(px);
    };

    // Siguiente: la primera tarjeta sale por la izquierda y pasa al final.
    const nextCard = () => {
      if (busy) return;
      busy = true;
      animateTo(-stepWidth(), () => {
        jump(() => { track.appendChild(track.firstElementChild); setOffset(0); });
        busy = false;
      });
    };

    // Anterior: la última tarjeta pasa al inicio y entra desde la izquierda.
    const prevCard = () => {
      if (busy) return;
      busy = true;
      jump(() => { track.prepend(track.lastElementChild); setOffset(-stepWidth()); });
      animateTo(0, () => { busy = false; });
    };

    const canRotateCards = () => cardsInView && !cardsDragging && !cardsFocusPaused && !document.hidden;

    const scheduleCards = () => {
      clearTimeout(cardTimer);
      if (!canRotateCards()) return;
      cardTimer = setTimeout(() => {
        nextCard();
        scheduleCards();
      }, cardInterval);
    };

    new IntersectionObserver(([entry]) => {
      cardsInView = entry.isIntersecting;
      scheduleCards();
    }, { threshold: 0.3 }).observe(viewport);

    document.addEventListener("visibilitychange", scheduleCards);

    countdown.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) {
        cardsFocusPaused = true;
        clearTimeout(cardTimer);
      }
    });
    countdown.addEventListener("focusout", (event) => {
      if (cardsFocusPaused && !countdown.contains(event.relatedTarget)) {
        cardsFocusPaused = false;
        scheduleCards();
      }
    });

    // Deslizamiento con el dedo (celular).
    let sx = 0, sy = 0, dx = 0, axis = null, base = 0;

    viewport.addEventListener("touchstart", (event) => {
      const t = event.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      dx = 0;
      axis = null;
    }, { passive: true });

    viewport.addEventListener("touchmove", (event) => {
      if (busy && !cardsDragging) return;
      const t = event.touches[0];
      const mx = t.clientX - sx;
      const my = t.clientY - sy;

      if (!axis && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
        axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (axis === "x") {
          cardsDragging = true;
          clearTimeout(cardTimer);
          track.classList.add("is-dragging");
          base = 0;
          if (mx > 0) { // hacia la derecha: trae la última tarjeta a la izquierda
            track.prepend(track.lastElementChild);
            base = -stepWidth();
          }
        }
      }

      if (cardsDragging) {
        dx = mx;
        setOffset(base + dx);
      }
    }, { passive: true });

    const endCardDrag = () => {
      if (!cardsDragging) return;
      cardsDragging = false;
      track.classList.remove("is-dragging");
      const limit = stepWidth() * 0.2;
      busy = true;

      if (base === 0) {
        if (dx < -limit) { // avanzó: termina el paso y manda la primera al final
          animateTo(-stepWidth(), () => {
            jump(() => { track.appendChild(track.firstElementChild); setOffset(0); });
            busy = false;
          });
        } else {
          animateTo(0, () => { busy = false; });
        }
      } else if (dx > limit) { // retrocedió
        animateTo(0, () => { busy = false; });
      } else { // no alcanzó: devuelve la tarjeta traída a su lugar
        animateTo(base, () => {
          jump(() => { track.appendChild(track.firstElementChild); setOffset(0); });
          busy = false;
        });
      }
      scheduleCards();
    };

    viewport.addEventListener("touchend", endCardDrag);
    viewport.addEventListener("touchcancel", endCardDrag);

    // Para todas las tarjetas (incluidas las copias): relleno difuminado, aviso si falta
    // la imagen y respuesta visual al tocar.
    track.querySelectorAll(".hv-countdown-card").forEach((card) => {
      const media = card.querySelector(".hv-countdown-card__media");
      const img = card.querySelector(".hv-countdown-card__img");

      const onLoad = () => {
        media.classList.remove("is-missing");
        media.style.setProperty("--hv-card-bg", `url("${img.currentSrc || img.src}")`);
      };
      const onError = () => {
        media.dataset.missing = img.getAttribute("src");
        media.classList.add("is-missing");
      };
      img.addEventListener("load", onLoad);
      img.addEventListener("error", onError);
      if (img.complete) (img.naturalWidth ? onLoad : onError)();

      if (card.closest(".is-clone")) {
        let release = null;
        card.addEventListener("touchstart", () => { clearTimeout(release); card.classList.add("is-touched"); }, { passive: true });
        const up = () => { release = setTimeout(() => card.classList.remove("is-touched"), 350); };
        card.addEventListener("touchend", up);
        card.addEventListener("touchcancel", up);
      }
    });
  }


  /* ---------- 10. Banner 3 con video (Fase 7) ----------
     - Asegura la reproducción automática: si el navegador bloquea video.play(),
       la promesa rechazada se ignora en silencio (el video queda en su primer cuadro).
     - Pausa el video cuando el banner sale de la pantalla y lo reanuda al volver
       (ahorra batería en celular). También se pausa con la pestaña oculta.
     - Con "reducir movimiento" activado, el video no se reproduce. */
  const banner3 = home.querySelector(".hv-banner3-section");
  const banner3Video = banner3 ? banner3.querySelector(".hv-banner3-video") : null;

  if (banner3 && banner3Video) {
    banner3Video.muted = true; // requisito de los navegadores para reproducir solo

    const tryPlay = () => {
      if (reduceMotion || document.hidden) return;
      const promise = banner3Video.play();
      if (promise) promise.catch(() => {});
    };

    if (reduceMotion) {
      banner3Video.removeAttribute("autoplay");
      banner3Video.pause();
    }

    let banner3Visible = false;
    new IntersectionObserver(([entry]) => {
      banner3Visible = entry.isIntersecting;
      if (banner3Visible) tryPlay();
      else banner3Video.pause();
    }, { threshold: 0.2 }).observe(banner3);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) banner3Video.pause();
      else if (banner3Visible) tryPlay();
    });
  }


  /* ---------- 11. Categorías con plantillas (Fases 8 y 9): Diseño A, B y C ----------
     A) CONFIGURACIÓN: una entrada por categoría. Es lo único que se edita para
        agregar categorías o productos (a futuro, estos datos vendrán de la base de datos
        con exactamente los mismos campos).
     B) Utilidades: textos seguros y formato de precios en Bs.
     C) Diseño A: genera el HTML (banner-botón + carrusel de tarjetas).
     D) Diseño A: carrusel automático (3 s) + flechas + puntitos + deslizamiento táctil.
     F) Diseño B: genera el HTML (encabezado + cupón, banner horizontal y tarjetas estilo paris.cl).
     G) Diseño B: carrusel (PC de 1 en 1; celular en bloques 2×2 de 4 en 4).
     H) Diseño C: genera el HTML (encabezado + cupón y carrusel hero de 1 producto a la vez).
     I) Diseño C: carrusel hero (3,5 s) + puntitos + deslizamiento táctil (Top 4 más vendidos).
     E) Despachador: elige la plantilla de cada categoría ("A", "B" o "C") y la dibuja
        en su zona de la página ("zona": antes o después de "Conoce las marcas").
     Los botones solo llevan atributos data-* (data-categoria, data-action, data-producto-id).
     Sus clics se atienden todos juntos en la sección 17 (H): "Ver más" abre el catálogo
     de la categoría y tocar un producto abre su detalle (sección 18). El carrito llega después. */

  // ▼▼▼ A) CONFIGURACIÓN DE CATEGORÍAS (RESPALDO LOCAL) ▼▼▼
  // Los datos reales vienen de Supabase (sección 16). Este arreglo solo se usa si la base
  // de datos no responde, para que la portada nunca quede vacía.
  // Campos de cada producto: id, nombre, marca, codigo, precioAntes, precio, imagen, categoria, ventas.
  // El carrusel muestra los más vendidos primero ("ventas" de mayor a menor), hasta MAX_DESTACADOS.
  const MAX_DESTACADOS = 15;

  const CATEGORIAS_DESTACADAS = [
    {
      id: "linea_blanca",
      plantilla: "A",                                   // "A", "B" o "C"
      orden: 1,                                         // posición en la página
      titulo: "Línea Blanca",
      subtitulo: "Grandes productos en nuestra línea blanca",
      textoBoton: "Ver más",
      imagenPc: "assets/categorias/linea_blanca/prod_blpc.jpg",
      imagenMovil: "assets/categorias/linea_blanca/prod_blmovil.jpg",
      encabezado: "Los destacados de esta semana",
      sello: "Productos Home Verde",
      productos: [
        {
          id: 1,
          nombre: "Refrigerador No Frost 2 puertas 360 L acero inoxidable",
          marca: "generica",
          codigo: "HV-LB-001",
          precioAntes: 5499,
          precio: 4799,
          imagen: "assets/categorias/linea_blanca/prod_bl1.png",
          categoria: "linea_blanca",
          ventas: 128,
        },
        {
          id: 2,
          nombre: "Aire acondicionado split Inverter 12000 BTU frío/calor",
          marca: "generica",
          codigo: "HV-LB-002",
          precioAntes: 3999,
          precio: 3399,
          imagen: "assets/categorias/linea_blanca/prod_bl2.png",
          categoria: "linea_blanca",
          ventas: 96,
        },
        {
          id: 3,
          nombre: "Horno microondas digital 25 L con grill",
          marca: "generica",
          codigo: "HV-LB-003",
          precioAntes: 1199,
          precio: 949,
          imagen: "assets/categorias/linea_blanca/prod_bl3.png",
          categoria: "linea_blanca",
          ventas: 74,
        },
        {
          id: 4,
          nombre: "Cocina a gas 4 hornallas con horno 60 cm inox",
          marca: "generica",
          codigo: "HV-LB-004",
          precioAntes: 3299,
          precio: 2799,
          imagen: "assets/categorias/linea_blanca/prodbl4.png",   // sin guion bajo (nombre real del archivo)
          categoria: "linea_blanca",
          ventas: 52,
        },
      ],
    },
    {
      id: "linea_negra",
      plantilla: "B",                                   // "A", "B" o "C"
      orden: 2,                                         // debajo de Línea Blanca
      titulo: "Línea Negra",
      // Encabezado del Diseño B: parte en negrita + parte en peso regular
      encabezadoNegrita: "Equípate",
      encabezado: "con nuestra línea de televisores",
      textoBoton: "Ver más",                            // texto del botón cupón
      imagenPc: "assets/categorias/linea_negra/prod_lnpc.jpg",
      imagenMovil: "assets/categorias/linea_negra/prod_lnmovil.jpg",
      // Valores ficticios de referencia (a futuro vendrán de la base de datos)
      productos: [
        {
          id: 101,
          nombre: "Televisor 43 pulgadas LG Smart TV Full HD webOS",
          marca: "lg",
          codigo: "HV-LN-001",
          precioAntes: 2999,
          precio: 2499,
          imagen: "assets/categorias/linea_negra/prod_ln1.png",
          categoria: "linea_negra",
          ventas: 140,
        },
        {
          id: 102,
          nombre: "Televisor 55 pulgadas Samsung Crystal UHD 4K",
          marca: "samsung",
          codigo: "HV-LN-002",
          precioAntes: 5499,
          precio: 4699,
          imagen: "assets/categorias/linea_negra/prod_ln2.png",
          categoria: "linea_negra",
          ventas: 118,
        },
        {
          id: 103,
          nombre: "Televisor 65 pulgadas Xiaomi A Pro QLED 4K Google TV",
          marca: "xiaomi",
          codigo: "HV-LN-003",
          precioAntes: 7999,
          precio: 6799,
          imagen: "assets/categorias/linea_negra/prod_ln3.png",
          categoria: "linea_negra",
          ventas: 97,
        },
        {
          id: 104,
          nombre: "Televisor 32 pulgadas JVC HD Android TV",
          marca: "jvc",
          codigo: "HV-LN-004",
          precioAntes: 1899,
          precio: 1499,
          imagen: "assets/categorias/linea_negra/prod_ln4.png",
          categoria: "linea_negra",
          ventas: 85,
        },
      ],
    },
    {
      id: "tecnologia_hogar",
      plantilla: "C",                                   // "A", "B" o "C"
      orden: 3,
      zona: "bajo-marcas",                              // se dibuja debajo de "Conoce las marcas"
      titulo: "Tecnología",
      // Encabezado del Diseño C: parte en negrita + parte en peso regular
      encabezadoNegrita: "Conoce",
      encabezado: "nuestros productos tecnológicos",
      textoBoton: "Ver más",                            // texto del botón cupón
      kicker: "Tecnología en Home Verde",               // texto pequeño sobre el nombre del producto
      imagenPc: "assets/categorias/tecnologia_hogar/prod_tecfondopc.jpg",     // fondo del carrusel (PC)
      imagenMovil: "assets/categorias/tecnologia_hogar/prod_tecmovil.jpg",    // fondo del carrusel (celular)
      // Valores ficticios de referencia (a futuro vendrán de la base de datos).
      // El Diseño C solo muestra los 4 más vendidos, aunque la lista tenga muchos más.
      productos: [
        {
          id: 201,
          nombre: "Parlante Bluetooth JBL Boombox",
          marca: "jbl",
          codigo: "HV-TEC-001",
          precioAntes: 3999,
          precio: 3299,
          imagen: "assets/categorias/tecnologia_hogar/prod_tec1.png",
          categoria: "tecnologia_hogar",
          ventas: 162,
        },
        {
          id: 202,
          nombre: "Consola de videojuegos 1 TB + control",
          marca: "generica",
          codigo: "HV-TEC-002",
          precioAntes: 6499,
          precio: 5799,
          imagen: "assets/categorias/tecnologia_hogar/prod_tec2.png",
          categoria: "tecnologia_hogar",
          ventas: 151,
        },
        {
          id: 203,
          nombre: "Tablet 11 pulgadas 128 GB con lápiz",
          marca: "generica",
          codigo: "HV-TEC-003",
          precioAntes: 2899,
          precio: 2399,
          imagen: "assets/categorias/tecnologia_hogar/prod_tec3.png",
          categoria: "tecnologia_hogar",
          ventas: 109,
        },
        {
          id: 204,
          nombre: "Laptop ultradelgada 13 pulgadas 8 GB / 256 GB",
          marca: "generica",
          codigo: "HV-TEC-004",
          precioAntes: 7999,
          precio: 6999,
          imagen: "assets/categorias/tecnologia_hogar/prod_tec4.png",
          categoria: "tecnologia_hogar",
          ventas: 88,
        },
      ],
    },
  ];
  // ▲▲▲ A) CONFIGURACIÓN DE CATEGORÍAS ▲▲▲



  /* --- B) Utilidades --- */

  // Escapa texto antes de insertarlo como HTML (los datos vendrán de una base de datos).
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  // 4799 → { entero: "4.799", decimales: "00" } (formato boliviano: punto de miles, coma decimal).
  const splitBs = (amount) => {
    const [entero, decimales] = Number(amount).toFixed(2).split(".");
    return { entero: entero.replace(/\B(?=(\d{3})+(?!\d))/g, "."), decimales };
  };
  const priceHtml = (amount) => {
    const p = splitBs(amount);
    return `Bs ${p.entero}<small>,${p.decimales}</small>`;
  };
  const priceText = (amount) => {
    const p = splitBs(amount);
    return `Bs ${p.entero},${p.decimales}`;
  };

  // Los más vendidos primero, sin modificar el arreglo original.
  const topVendidos = (productos = []) =>
    [...productos].sort((a, b) => (b.ventas || 0) - (a.ventas || 0)).slice(0, MAX_DESTACADOS);

  // Convierte un texto HTML en un elemento del DOM.
  const htmlToElement = (html) => {
    const tpl = document.createElement("template");
    tpl.innerHTML = html.trim();
    return tpl.content.firstElementChild;
  };

  // Paridad táctil: al tocar, el elemento recibe .is-touched (mismo aspecto que el hover).
  const addTouchFeedback = (el) => {
    let releaseTimer = null;
    el.addEventListener("touchstart", () => {
      clearTimeout(releaseTimer);
      el.classList.add("is-touched");
    }, { passive: true });
    const release = () => {
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => el.classList.remove("is-touched"), TOUCH_HOLD);
    };
    el.addEventListener("touchend", release);
    el.addEventListener("touchcancel", release);
  };

  // Íconos SVG reutilizados por las plantillas.
  const ICONS = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#8CC63F"/><path d="M4.6 8.2l2.2 2.2 4.6-4.7" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  };


  /* Sello de confianza: TODOS los productos lo llevan (tarjetas A y B, catálogo,
     favoritos, Diseño C y detalle). Check verde en círculo + "Productos Home Verde". */
  const SELLO_HV = "Productos Home Verde";
  const selloHtml = (clase) => `<p class="${clase}">${ICONS.check}<span>${SELLO_HV}</span></p>`;


  /* --- C) Diseño A: estructura HTML --- */

  // Tarjeta de producto (3 capas del estilo Uiverse.io: contenedor → resplandor → interior).
  const renderTarjetaA = (producto, sello) => `
    <article class="cat-tpl-a__card" data-producto-id="${escapeHtml(producto.id)}">
      <div class="cat-tpl-a__card-glow" aria-hidden="true"></div>
      <div class="cat-tpl-a__card-inner">
        <button class="cat-tpl-a__fav" type="button" data-action="favorito"
                data-producto-id="${escapeHtml(producto.id)}"
                aria-label="Agregar ${escapeHtml(producto.nombre)} a favoritos">${ICONS.heart}</button>
        <div class="cat-tpl-a__media">
          <img class="cat-tpl-a__img" src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}"
               loading="lazy" decoding="async">
        </div>
        <p class="cat-tpl-a__seal">${ICONS.check}<span>${escapeHtml(sello)}</span></p>
        <h3 class="cat-tpl-a__name" title="${escapeHtml(producto.nombre)}">${escapeHtml(producto.nombre)}</h3>
        <p class="cat-tpl-a__code">${escapeHtml(producto.marcaNombre || producto.codigo || "")}</p>
        <div class="cat-tpl-a__prices">
          ${producto.precioAntes > producto.precio
            ? `<s class="cat-tpl-a__price-old"><span class="hv-sr-only">Antes: </span>${priceText(producto.precioAntes)}</s>`
            : ""}
          <strong class="cat-tpl-a__price"><span class="hv-sr-only">Precio: </span>${priceHtml(producto.precio)}</strong>
        </div>
        <button class="cat-tpl-a__cart" type="button" data-action="agregar-carrito"
                data-producto-id="${escapeHtml(producto.id)}">Agregar al carrito</button>
      </div>
    </article>`;

  // Sección completa del Diseño A para una categoría.
  const renderPlantillaA = (cat) => {
    const productos = topVendidos(cat.productos);
    const headingId = `cat-tpl-a-title-${escapeHtml(cat.id)}`;

    const section = htmlToElement(`
      <section class="cat-tpl cat-tpl-a" data-plantilla="A" data-categoria="${escapeHtml(cat.id)}"
               aria-labelledby="${headingId}">
        <div class="cat-tpl-a__inner">

          <button class="cat-tpl-a__banner" type="button" data-action="ver-categoria"
                  data-categoria="${escapeHtml(cat.id)}">
            <picture class="cat-tpl-a__banner-media">
              <source media="(max-width: 900px)" srcset="${escapeHtml(cat.imagenMovil)}">
              <img class="cat-tpl-a__banner-img" src="${escapeHtml(cat.imagenPc)}" alt=""
                   loading="lazy" decoding="async">
            </picture>
            <span class="cat-tpl-a__banner-text">
              <span class="cat-tpl-a__banner-title">${escapeHtml(cat.titulo)}</span>
              <span class="cat-tpl-a__banner-sub">${escapeHtml(cat.subtitulo)}</span>
              <span class="cat-tpl-a__banner-cta">${escapeHtml(cat.textoBoton || "Ver más")}</span>
            </span>
          </button>

          <div class="cat-tpl-a__products">
            <h2 class="cat-tpl-a__heading" id="${headingId}">
              ${escapeHtml(cat.encabezado)}<span class="hv-sr-only"> · ${escapeHtml(cat.titulo)}</span>
            </h2>
            <div class="cat-tpl-a__carousel" role="region" aria-roledescription="carrusel"
                 aria-label="Productos destacados de ${escapeHtml(cat.titulo)}">
              <div class="cat-tpl-a__viewport">
                <div class="cat-tpl-a__track">
                  ${productos.map((p) => renderTarjetaA(p, cat.sello || SELLO_HV)).join("")}
                </div>
              </div>
              <div class="cat-tpl-a__controls">
                <button class="cat-tpl-a__arrow" type="button" data-dir="prev" aria-label="Producto anterior">${ICONS.prev}</button>
                <div class="cat-tpl-a__dots">
                  ${productos.map((p, i) => `
                    <button class="cat-tpl-a__dot" type="button" data-index="${i}"
                            aria-label="Ir al producto ${i + 1} de ${productos.length}"></button>`).join("")}
                </div>
                <button class="cat-tpl-a__arrow" type="button" data-dir="next" aria-label="Producto siguiente">${ICONS.next}</button>
              </div>
            </div>
          </div>

        </div>
      </section>`);

    // Los botones aún no hacen nada: quedan listos (data-*) para conectar navegación y carrito.
    section.querySelectorAll(".cat-tpl-a__banner, .cat-tpl-a__fav, .cat-tpl-a__cart").forEach(addTouchFeedback);
    return section;
  };


  /* --- D) Diseño A: carrusel ---
     Bucle continuo de 1 en 1. A cada lado de las tarjetas reales se ponen copias
     (tantas como tarjetas visibles); al llegar a una copia, la pista salta sin animación
     a la tarjeta real equivalente, así el giro nunca se nota. */
  const initCarruselA = (section) => {
    const carousel = section.querySelector(".cat-tpl-a__carousel");
    const viewport = carousel.querySelector(".cat-tpl-a__viewport");
    const track = carousel.querySelector(".cat-tpl-a__track");
    const dots = [...carousel.querySelectorAll(".cat-tpl-a__dot")];
    const originals = [...track.children];
    const total = originals.length;
    if (!total) return;

    const interval = toMs(getComputedStyle(section).getPropertyValue("--cat-tpl-a-interval") || "3s");

    let visible = 0;      // tarjetas visibles (3 en PC, 2 en celular: lo decide style.css)
    let pos = 0;          // posición en la pista, contando las copias del inicio
    let offset = 0;       // desplazamiento actual en px
    let busy = false;     // hay un deslizamiento en curso
    let timer = null;
    let inView = false, hoverPaused = false, touchPaused = false, focusPaused = false, dragging = false;

    const readVisible = () => parseInt(getComputedStyle(section).getPropertyValue("--cat-tpl-a-visible"), 10) || 3;
    const stepWidth = () => originals[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const isStatic = () => total <= visible;
    const realIndex = () => (((pos - visible) % total) + total) % total;

    const setOffset = (px) => {
      offset = px;
      track.style.transform = `translate3d(${px}px, 0, 0)`;
    };

    // Aplica un cambio sin animación.
    const jump = (fn) => {
      track.classList.add("is-jumping");
      fn();
      void track.offsetWidth;
      track.classList.remove("is-jumping");
    };

    const place = () => jump(() => setOffset(isStatic() ? 0 : -pos * stepWidth()));

    // Desliza hasta "px" y luego ejecuta "done" (con respaldo por si no llega transitionend).
    const animateTo = (px, done) => {
      const animates = parseFloat(getComputedStyle(track).transitionDuration) > 0;
      if (!animates || Math.abs(offset - px) < 0.5) {
        setOffset(px);
        done();
        return;
      }
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        track.removeEventListener("transitionend", onEnd);
        clearTimeout(fallback);
        done();
      };
      const onEnd = (event) => {
        if (event.target === track && event.propertyName === "transform") finish();
      };
      const fallback = setTimeout(finish, toMs(getComputedStyle(section).getPropertyValue("--cat-tpl-a-speed") || "600ms") + 200);
      track.addEventListener("transitionend", onEnd);
      setOffset(px);
    };

    // Si quedó sobre una copia, salta a la tarjeta real equivalente.
    const normalize = () => {
      if (pos >= total + visible) pos -= total;
      else if (pos < visible) pos += total;
      place();
    };

    const updateDots = () => {
      const current = realIndex();
      dots.forEach((dot, i) => {
        if (i === current) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    };

    const goTo = (newPos) => {
      if (busy || isStatic()) return;
      busy = true;
      pos = newPos;
      updateDots();
      animateTo(-pos * stepWidth(), () => {
        normalize();
        busy = false;
      });
    };

    const next = () => goTo(pos + 1);
    const prev = () => goTo(pos - 1);

    // Copias decorativas: no se leen ni se pueden enfocar (inert).
    const makeClone = (card) => {
      const clone = card.cloneNode(true);
      clone.classList.add("is-clone");
      clone.setAttribute("aria-hidden", "true");
      clone.inert = true;
      return clone;
    };

    // (Re)arma las copias según cuántas tarjetas se ven (cambia al girar o redimensionar).
    const build = () => {
      const index = visible ? realIndex() : 0;
      visible = readVisible();
      track.querySelectorAll(".is-clone").forEach((clone) => clone.remove());
      carousel.classList.toggle("is-static", isStatic());
      if (!isStatic()) {
        track.prepend(...originals.slice(-visible).map(makeClone));
        track.append(...originals.slice(0, visible).map(makeClone));
      }
      pos = visible + index;
      place();
      updateDots();
    };

    /* Rotación automática cada 3 s: se pausa con el cursor encima, al tocar, al arrastrar,
       al navegar con teclado, fuera de pantalla o con la pestaña oculta.
       Con "reducir movimiento" no gira sola (las flechas y puntitos siguen funcionando). */
    const canRotate = () => !reduceMotion && !isStatic() && inView && !hoverPaused &&
      !touchPaused && !focusPaused && !dragging && !document.hidden &&
      !document.documentElement.hasAttribute("data-favmenu-abierto"); // menú del corazón abierto

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        if (canRotate()) next(); // por si se abrió el menú del corazón mientras esperaba
        schedule();
      }, interval);
    };

    // Flechas y puntitos (reinician la cuenta de 3 s).
    carousel.querySelectorAll(".cat-tpl-a__arrow").forEach((arrow) => {
      arrow.addEventListener("click", () => {
        if (arrow.dataset.dir === "next") next();
        else prev();
        schedule();
      });
    });

    dots.forEach((dot, i) => {
      dot.addEventListener("click", () => {
        goTo(visible + i);
        schedule();
      });
    });

    // Pausa con el cursor encima.
    carousel.addEventListener("mouseenter", () => { hoverPaused = true; clearTimeout(timer); });
    carousel.addEventListener("mouseleave", () => { hoverPaused = false; schedule(); });
    // Al cerrar el menú del corazón (sección 22), la rotación sigue.
    document.addEventListener("hv:favmenu-cerrado", schedule);

    // Pausa al navegar con teclado dentro del carrusel.
    carousel.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) {
        focusPaused = true;
        clearTimeout(timer);
      }
    });
    carousel.addEventListener("focusout", (event) => {
      if (focusPaused && !carousel.contains(event.relatedTarget)) {
        focusPaused = false;
        schedule();
      }
    });

    // Solo gira cuando está en pantalla y la pestaña está visible.
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }, { threshold: 0.3 }).observe(viewport);
    document.addEventListener("visibilitychange", schedule);

    // Deslizamiento con el dedo: la pista sigue al dedo y al soltar avanza o vuelve.
    let sx = 0, sy = 0, dx = 0, axis = null;

    viewport.addEventListener("touchstart", (event) => {
      touchPaused = true;
      clearTimeout(timer);
      const t = event.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      dx = 0;
      axis = null;
    }, { passive: true });

    viewport.addEventListener("touchmove", (event) => {
      if (isStatic() || (busy && !dragging)) return;
      const t = event.touches[0];
      const mx = t.clientX - sx;
      const my = t.clientY - sy;

      if (!axis && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
        axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (axis === "x") {
          dragging = true;
          track.classList.add("is-dragging");
        }
      }

      if (dragging) {
        const limit = stepWidth() * visible - 1; // nunca deja ver un hueco vacío
        dx = Math.max(-limit, Math.min(limit, mx));
        setOffset(-pos * stepWidth() + dx);
      }
    }, { passive: true });

    const endTouch = () => {
      touchPaused = false;
      if (dragging) {
        dragging = false;
        track.classList.remove("is-dragging");
        const step = stepWidth();
        // Basta con arrastrar el 20% de una tarjeta para cambiar; un arrastre largo salta varias.
        const steps = Math.abs(dx) > step * 0.2 ? Math.max(1, Math.round(Math.abs(dx) / step)) : 0;
        busy = true;
        pos -= Math.sign(dx) * steps;
        updateDots();
        animateTo(-pos * step, () => {
          normalize();
          busy = false;
        });
      }
      schedule();
    };

    viewport.addEventListener("touchend", endTouch);
    viewport.addEventListener("touchcancel", endTouch);

    // Al cambiar el tamaño de la ventana: recalcula copias (2 ↔ 3 visibles) y la posición.
    let resizeFrame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (busy || dragging) return;
        if (readVisible() !== visible) build();
        else place();
      });
    }).observe(viewport);

    build();
  };


  /* --- F) Diseño B: estructura HTML ---
     Encabezado (negrita + regular) con botón cupón "Ver más", banner horizontal-botón
     y tarjetas grises como las de Línea Blanca: corazón, imagen y textos superpuestos.
     La misma tarjeta se usa en el catálogo (sección 17, F): así toda la tienda tiene un solo estilo.
     Lleva la marca arriba del nombre. Precios: solo el precio normal tachado y el precio
     de descuento (los dos se escriben a mano en el panel); nunca se muestra un porcentaje. */

  const renderTarjetaB = (producto) => `
    <article class="cat-tpl-b__card" data-producto-id="${escapeHtml(producto.id)}">
      <div class="cat-tpl-b__card-glow" aria-hidden="true"></div>
      <div class="cat-tpl-b__card-inner">
        <button class="cat-tpl-b__link" type="button" data-action="ver-producto"
                data-producto-id="${escapeHtml(producto.id)}"
                aria-label="Ver ${escapeHtml(producto.nombre)}"></button>
        <button class="cat-tpl-b__fav" type="button" data-action="favorito"
                data-producto-id="${escapeHtml(producto.id)}"
                aria-label="Agregar ${escapeHtml(producto.nombre)} a favoritos">${ICONS.heart}</button>
        <div class="cat-tpl-b__media">
          <img class="cat-tpl-b__img" src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}"
               loading="lazy" decoding="async">
          <div class="cat-tpl-b__info">
            ${selloHtml("cat-tpl-b__seal")}
            ${producto.marcaNombre ? `<p class="cat-tpl-b__brand">${escapeHtml(producto.marcaNombre)}</p>` : ""}
            <h3 class="cat-tpl-b__name" title="${escapeHtml(producto.nombre)}">${escapeHtml(producto.nombre)}</h3>
            ${producto.precioAntes > producto.precio
              ? `<s class="cat-tpl-b__price-old"><span class="hv-sr-only">Antes: </span>${priceText(producto.precioAntes)}</s>`
              : ""}
            <strong class="cat-tpl-b__price"><span class="hv-sr-only">Precio: </span>${priceHtml(producto.precio)}</strong>
            <button class="cat-tpl-b__cart" type="button" data-action="agregar-carrito"
                    data-producto-id="${escapeHtml(producto.id)}">Agregar al carrito</button>
          </div>
        </div>
      </div>
    </article>`;

  // Sección completa del Diseño B para una categoría.
  const renderPlantillaB = (cat) => {
    const productos = topVendidos(cat.productos);
    const headingId = `cat-tpl-b-title-${escapeHtml(cat.id)}`;
    const textoBoton = cat.textoBoton || "Ver más";

    const section = htmlToElement(`
      <section class="cat-tpl cat-tpl-b" data-plantilla="B" data-categoria="${escapeHtml(cat.id)}"
               aria-labelledby="${headingId}">
        <div class="cat-tpl-b__inner">

          <header class="cat-tpl-b__header">
            <h2 class="cat-tpl-b__heading" id="${headingId}">
              ${cat.encabezadoNegrita ? `<strong>${escapeHtml(cat.encabezadoNegrita)}</strong> ` : ""}${escapeHtml(cat.encabezado)}
            </h2>
            <button class="cat-tpl-b__coupon" type="button" data-action="ver-categoria"
                    data-categoria="${escapeHtml(cat.id)}"
                    aria-label="${escapeHtml(textoBoton)}: ${escapeHtml(cat.titulo)}">
              <span class="cat-tpl-b__coupon-body">${escapeHtml(textoBoton)}</span>
            </button>
          </header>

          <button class="cat-tpl-b__banner" type="button" data-action="ver-categoria"
                  data-categoria="${escapeHtml(cat.id)}" aria-label="Ver toda la categoría ${escapeHtml(cat.titulo)}">
            <picture class="cat-tpl-b__banner-media">
              <source media="(max-width: 640px)" srcset="${escapeHtml(cat.imagenMovil)}">
              <img class="cat-tpl-b__banner-img" src="${escapeHtml(cat.imagenPc)}" alt=""
                   loading="lazy" decoding="async">
            </picture>
          </button>

          <div class="cat-tpl-b__carousel" role="region" aria-roledescription="carrusel"
               aria-label="Productos de ${escapeHtml(cat.titulo)}">
            <button class="cat-tpl-b__arrow" type="button" data-dir="prev" aria-label="Producto anterior">${ICONS.prev}</button>
            <div class="cat-tpl-b__viewport">
              <div class="cat-tpl-b__track">
                ${productos.map(renderTarjetaB).join("")}
              </div>
            </div>
            <button class="cat-tpl-b__arrow" type="button" data-dir="next" aria-label="Producto siguiente">${ICONS.next}</button>
          </div>

        </div>
      </section>`);

    // Los botones aún no hacen nada: quedan listos (data-*) para conectar navegación y carrito.
    section.querySelectorAll(".cat-tpl-b__coupon, .cat-tpl-b__banner, .cat-tpl-b__link, .cat-tpl-b__fav, .cat-tpl-b__cart")
      .forEach(addTouchFeedback);
    return section;
  };


  /* --- G) Diseño B: carrusel ---
     PC/tablet: tarjetas en fila (4 o 3, lo decide style.css) que avanzan de 1 en 1 en bucle
     continuo, también con exactamente 4 productos (1 → 2 → 3 → 4 → 1).
     Celular: se agrupan las tarjetas en bloques de 4 (cuadrícula 2×2). Con 4 productos o
     menos queda fija; con más, rota de bloque en bloque cada 3 s y se puede deslizar.
     El bucle usa copias a cada lado, igual que el Diseño A. */
  const initCarruselB = (section) => {
    const carousel = section.querySelector(".cat-tpl-b__carousel");
    const viewport = carousel.querySelector(".cat-tpl-b__viewport");
    const track = carousel.querySelector(".cat-tpl-b__track");
    const cards = [...track.children];
    if (!cards.length) return;

    const sectionVar = (name, fallback) => getComputedStyle(section).getPropertyValue(name).trim() || fallback;
    const interval = toMs(sectionVar("--cat-tpl-b-interval", "3s"));
    const speed = () => toMs(sectionVar("--cat-tpl-b-speed", "600ms"));

    let slides = [];      // lo que se desliza: tarjetas (PC) o bloques 2×2 (celular)
    let mode = "";        // "fila" o "bloques-N"
    let visible = 0;      // diapositivas visibles a la vez
    let pos = 0;          // posición en la pista, contando las copias del inicio
    let offset = 0;       // desplazamiento actual en px
    let busy = false;     // hay un deslizamiento en curso
    let timer = null;
    let inView = false, hoverPaused = false, touchPaused = false, focusPaused = false, dragging = false;

    const readAgrupar = () => parseInt(sectionVar("--cat-tpl-b-agrupar", "0"), 10) || 0;
    const readVisible = () => parseInt(sectionVar("--cat-tpl-b-visible", "4"), 10) || 4;
    const readMode = () => (readAgrupar() > 0 ? `bloques-${readAgrupar()}` : "fila");
    const total = () => slides.length;
    // En fila se mueve aunque haya justo 4 (lo pide el diseño); en bloques, solo con más de 1 bloque.
    const isStatic = () => (mode === "fila" ? total() < visible : total() <= 1);
    const stepWidth = () => slides[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const realIndex = () => (((pos - visible) % total()) + total()) % total();

    const setOffset = (px) => {
      offset = px;
      track.style.transform = `translate3d(${px}px, 0, 0)`;
    };

    // Aplica un cambio sin animación.
    const jump = (fn) => {
      track.classList.add("is-jumping");
      fn();
      void track.offsetWidth;
      track.classList.remove("is-jumping");
    };

    const place = () => jump(() => setOffset(isStatic() ? 0 : -pos * stepWidth()));

    // Desliza hasta "px" y luego ejecuta "done" (con respaldo por si no llega transitionend).
    const animateTo = (px, done) => {
      const animates = parseFloat(getComputedStyle(track).transitionDuration) > 0;
      if (!animates || Math.abs(offset - px) < 0.5) {
        setOffset(px);
        done();
        return;
      }
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        track.removeEventListener("transitionend", onEnd);
        clearTimeout(fallback);
        done();
      };
      const onEnd = (event) => {
        if (event.target === track && event.propertyName === "transform") finish();
      };
      const fallback = setTimeout(finish, speed() + 200);
      track.addEventListener("transitionend", onEnd);
      setOffset(px);
    };

    // Si quedó sobre una copia, salta a la diapositiva real equivalente.
    const normalize = () => {
      if (pos >= total() + visible) pos -= total();
      else if (pos < visible) pos += total();
      place();
    };

    const goTo = (newPos) => {
      if (busy || isStatic()) return;
      busy = true;
      pos = newPos;
      animateTo(-pos * stepWidth(), () => {
        normalize();
        busy = false;
      });
    };

    const next = () => goTo(pos + 1);
    const prev = () => goTo(pos - 1);

    // Copias decorativas: no se leen ni se pueden enfocar (inert).
    const makeClone = (node) => {
      const clone = node.cloneNode(true);
      clone.classList.add("is-clone");
      clone.setAttribute("aria-hidden", "true");
      clone.inert = true;
      return clone;
    };

    // (Re)arma la pista según el modo: fila de tarjetas o bloques 2×2.
    const build = () => {
      const agrupar = readAgrupar();
      const newMode = readMode();
      const keepIndex = newMode === mode && slides.length ? realIndex() : 0;

      // Limpia: quita copias y deshace los bloques (las tarjetas vuelven a la pista en orden).
      track.querySelectorAll(".is-clone").forEach((clone) => clone.remove());
      track.append(...cards);
      track.querySelectorAll(".cat-tpl-b__page").forEach((page) => page.remove());

      if (agrupar > 0) {
        slides = [];
        for (let i = 0; i < cards.length; i += agrupar) {
          const page = document.createElement("div");
          page.className = "cat-tpl-b__page";
          page.append(...cards.slice(i, i + agrupar));
          slides.push(page);
        }
        track.append(...slides);
      } else {
        slides = cards;
      }

      mode = newMode;
      visible = agrupar > 0 ? 1 : readVisible();
      carousel.classList.toggle("is-static", isStatic());
      if (!isStatic()) {
        track.prepend(...slides.slice(-visible).map(makeClone));
        track.append(...slides.slice(0, visible).map(makeClone));
      }
      pos = visible + keepIndex;
      place();
    };

    /* Rotación automática cada 3 s: se pausa con el cursor encima, al tocar, al arrastrar,
       al navegar con teclado, fuera de pantalla o con la pestaña oculta.
       Con "reducir movimiento" no gira sola (las flechas y el deslizamiento siguen funcionando). */
    const canRotate = () => !reduceMotion && !isStatic() && inView && !hoverPaused &&
      !touchPaused && !focusPaused && !dragging && !document.hidden &&
      !document.documentElement.hasAttribute("data-favmenu-abierto"); // menú del corazón abierto

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        if (canRotate()) next(); // por si se abrió el menú del corazón mientras esperaba
        schedule();
      }, interval);
    };

    // Control manual con flechas (reinician la cuenta de 3 s).
    carousel.querySelectorAll(".cat-tpl-b__arrow").forEach((arrow) => {
      arrow.addEventListener("click", () => {
        if (arrow.dataset.dir === "next") next();
        else prev();
        schedule();
      });
    });

    // Pausa con el cursor encima.
    carousel.addEventListener("mouseenter", () => { hoverPaused = true; clearTimeout(timer); });
    carousel.addEventListener("mouseleave", () => { hoverPaused = false; schedule(); });
    // Al cerrar el menú del corazón (sección 22), la rotación sigue.
    document.addEventListener("hv:favmenu-cerrado", schedule);

    // Pausa al navegar con teclado dentro del carrusel.
    carousel.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) {
        focusPaused = true;
        clearTimeout(timer);
      }
    });
    carousel.addEventListener("focusout", (event) => {
      if (focusPaused && !carousel.contains(event.relatedTarget)) {
        focusPaused = false;
        schedule();
      }
    });

    // Solo gira cuando está en pantalla y la pestaña está visible.
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }, { threshold: 0.3 }).observe(viewport);
    document.addEventListener("visibilitychange", schedule);

    // Deslizamiento con el dedo (swipe): la pista sigue al dedo y al soltar avanza o vuelve.
    let sx = 0, sy = 0, dx = 0, axis = null;

    viewport.addEventListener("touchstart", (event) => {
      touchPaused = true;
      clearTimeout(timer);
      const t = event.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      dx = 0;
      axis = null;
    }, { passive: true });

    viewport.addEventListener("touchmove", (event) => {
      if (isStatic() || (busy && !dragging)) return;
      const t = event.touches[0];
      const mx = t.clientX - sx;
      const my = t.clientY - sy;

      if (!axis && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
        axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (axis === "x") {
          dragging = true;
          track.classList.add("is-dragging");
        }
      }

      if (dragging) {
        const limit = stepWidth() * visible - 1; // nunca deja ver un hueco vacío
        dx = Math.max(-limit, Math.min(limit, mx));
        setOffset(-pos * stepWidth() + dx);
      }
    }, { passive: true });

    const endTouch = () => {
      touchPaused = false;
      if (dragging) {
        dragging = false;
        track.classList.remove("is-dragging");
        const step = stepWidth();
        // Basta con arrastrar el 20% de una diapositiva para cambiar.
        const steps = Math.abs(dx) > step * 0.2 ? Math.max(1, Math.round(Math.abs(dx) / step)) : 0;
        busy = true;
        pos -= Math.sign(dx) * steps;
        animateTo(-pos * step, () => {
          normalize();
          busy = false;
        });
      }
      schedule();
    };

    viewport.addEventListener("touchend", endTouch);
    viewport.addEventListener("touchcancel", endTouch);

    // Al cambiar el tamaño: si cambia el modo (fila ↔ bloques) o las visibles, rearma la pista.
    let resizeFrame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (busy || dragging) return;
        if (readMode() !== mode || (mode === "fila" && readVisible() !== visible)) build();
        else place();
      });
    }).observe(viewport);

    build();
  };


  /* --- H) Diseño C: estructura HTML ---
     Inspirado en el carrusel hero de sony.com.bo, en colores HOME VERDE:
       1) encabezado (negrita + regular) con el mismo botón cupón amarillo del Diseño B
       2) carrusel de ancho completo sobre la imagen de fondo de la categoría:
          un producto por diapositiva → textos, precios y "Agregar al carrito" a la izquierda;
          la imagen grande del producto a la derecha.
     Regla de negocio: solo los 4 más vendidos (MAX_DESTACADOS_C), aunque haya muchos más. */
  const MAX_DESTACADOS_C = 4;

  const renderDiapositivaC = (producto, kicker, index, total) => `
    <article class="cat-tpl-c__slide" data-producto-id="${escapeHtml(producto.id)}"
             role="group" aria-roledescription="diapositiva" aria-label="${index + 1} de ${total}">
      <!-- Zona clickeable de toda la diapositiva: a futuro abrirá el detalle del producto -->
      <button class="cat-tpl-c__link" type="button" data-action="ver-producto"
              data-producto-id="${escapeHtml(producto.id)}"
              aria-label="Ver detalles de ${escapeHtml(producto.nombre)}"></button>
      <!-- Corazón: guardar en "Para mi hogar" o "Futuros regalos" (sección 22) -->
      <button class="cat-tpl-c__fav" type="button" data-action="favorito"
              data-producto-id="${escapeHtml(producto.id)}"
              aria-label="Agregar ${escapeHtml(producto.nombre)} a favoritos">${ICONS.heart}</button>

      <!-- Columna izquierda: textos, precios y acción -->
      <div class="cat-tpl-c__info">
        <p class="cat-tpl-c__kicker">${escapeHtml(kicker)}</p>
        ${selloHtml("cat-tpl-c__seal")}
        <h3 class="cat-tpl-c__name">${escapeHtml(producto.nombre)}</h3>
        <div class="cat-tpl-c__prices">
          ${producto.precioAntes > producto.precio
            ? `<s class="cat-tpl-c__price-old"><span class="hv-sr-only">Antes: </span>${priceText(producto.precioAntes)}</s>`
            : ""}
          <strong class="cat-tpl-c__price"><span class="hv-sr-only">Precio: </span>${priceHtml(producto.precio)}</strong>
        </div>
        <button class="cat-tpl-c__cart" type="button" data-action="agregar-carrito"
                data-producto-id="${escapeHtml(producto.id)}">Agregar al carrito</button>
      </div>

      <!-- Columna derecha: imagen protagonista del producto -->
      <div class="cat-tpl-c__media">
        <img class="cat-tpl-c__img" src="${escapeHtml(producto.imagen)}" alt="${escapeHtml(producto.nombre)}"
             decoding="async"><!-- sin lazy: las diapositivas fuera de vista deben estar listas al entrar -->
      </div>
    </article>`;

  // Sección completa del Diseño C para una categoría.
  const renderPlantillaC = (cat) => {
    const productos = topVendidos(cat.productos).slice(0, MAX_DESTACADOS_C);
    const headingId = `cat-tpl-c-title-${escapeHtml(cat.id)}`;
    const textoBoton = cat.textoBoton || "Ver más";
    const kicker = cat.kicker || `${cat.titulo} en Home Verde`;

    const section = htmlToElement(`
      <section class="cat-tpl cat-tpl-c" data-plantilla="C" data-categoria="${escapeHtml(cat.id)}"
               aria-labelledby="${headingId}">
        <div class="cat-tpl-c__inner">

          <header class="cat-tpl-c__header">
            <h2 class="cat-tpl-c__heading" id="${headingId}">
              ${cat.encabezadoNegrita ? `<strong>${escapeHtml(cat.encabezadoNegrita)}</strong> ` : ""}${escapeHtml(cat.encabezado)}
            </h2>
            <button class="cat-tpl-c__coupon" type="button" data-action="ver-categoria"
                    data-categoria="${escapeHtml(cat.id)}"
                    aria-label="${escapeHtml(textoBoton)}: ${escapeHtml(cat.titulo)}">
              <span class="cat-tpl-c__coupon-body">${escapeHtml(textoBoton)}</span>
            </button>
          </header>

          <div class="cat-tpl-c__hero" role="region" aria-roledescription="carrusel"
               aria-label="Más vendidos de ${escapeHtml(cat.titulo)}">
            <picture class="cat-tpl-c__bg" aria-hidden="true">
              <source media="(max-width: 640px)" srcset="${escapeHtml(cat.imagenMovil)}">
              <img class="cat-tpl-c__bg-img" src="${escapeHtml(cat.imagenPc)}" alt=""
                   loading="lazy" decoding="async">
            </picture>

            <div class="cat-tpl-c__viewport">
              <div class="cat-tpl-c__track">
                ${productos.map((p, i) => renderDiapositivaC(p, kicker, i, productos.length)).join("")}
              </div>
            </div>

            <div class="cat-tpl-c__dots">
              ${productos.map((p, i) => `
                <button class="cat-tpl-c__dot" type="button" data-index="${i}"
                        aria-label="Ir al producto ${i + 1} de ${productos.length}"></button>`).join("")}
            </div>
          </div>

        </div>
      </section>`);

    section.querySelectorAll(".cat-tpl-c__coupon, .cat-tpl-c__link, .cat-tpl-c__cart").forEach(addTouchFeedback);

    // Clic en cualquier parte de la diapositiva: abre el detalle del producto (sección 17, H).
    // "Agregar al carrito" es una acción aparte: no abre el detalle (la sección 17 lo distingue
    // por su data-action, que se revisa antes que la diapositiva).

    return section;
  };


  /* --- I) Diseño C: carrusel hero ---
     Una diapositiva a la vez, en bucle continuo (1 → 2 → 3 → 4 → 1) cada 3,5 s
     (--cat-tpl-c-interval en style.css). Hay una copia a cada lado de las reales:
     al llegar a una copia, la pista salta sin animación a la real equivalente.
     Las diapositivas miden el 100% del visor, así que el desplazamiento se calcula en %. */
  const initCarruselC = (section) => {
    const hero = section.querySelector(".cat-tpl-c__hero");
    const viewport = hero.querySelector(".cat-tpl-c__viewport");
    const track = hero.querySelector(".cat-tpl-c__track");
    const dots = [...hero.querySelectorAll(".cat-tpl-c__dot")];
    const slides = [...track.children];
    const total = slides.length;
    if (!total) return;

    const sectionVar = (name, fallback) => getComputedStyle(section).getPropertyValue(name).trim() || fallback;
    const interval = toMs(sectionVar("--cat-tpl-c-interval", "3.5s"));
    const speed = () => toMs(sectionVar("--cat-tpl-c-speed", "700ms"));

    const isStatic = total < 2;
    hero.classList.toggle("is-static", isStatic);

    let pos = isStatic ? 0 : 1; // posición en la pista (la 1 es la primera real, después de la copia)
    let offset = 0;             // desplazamiento actual en % del visor
    let busy = false;
    let timer = null;
    let inView = false, hoverPaused = false, touchPaused = false, focusPaused = false, dragging = false;

    const realIndex = () => (((pos - 1) % total) + total) % total;

    const setOffset = (percent) => {
      offset = percent;
      track.style.transform = `translate3d(${percent}%, 0, 0)`;
    };

    // Puntito activo y solo la diapositiva visible se puede enfocar o leer.
    const updateState = (index) => {
      dots.forEach((dot, i) => dot.setAttribute("aria-current", i === index ? "true" : "false"));
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle("is-active", active);
        slide.inert = !active;
        slide.setAttribute("aria-hidden", active ? "false" : "true");
      });
    };

    const jump = (fn) => {
      track.classList.add("is-jumping");
      fn();
      void track.offsetWidth;
      track.classList.remove("is-jumping");
    };

    const place = () => jump(() => setOffset(-pos * 100));

    // Desliza hasta "percent" y luego ejecuta "done" (con respaldo si no llega transitionend).
    const animateTo = (percent, done) => {
      const animates = parseFloat(getComputedStyle(track).transitionDuration) > 0;
      if (!animates || Math.abs(offset - percent) < 0.01) {
        setOffset(percent);
        done();
        return;
      }
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        track.removeEventListener("transitionend", onEnd);
        clearTimeout(fallback);
        done();
      };
      const onEnd = (event) => {
        if (event.target === track && event.propertyName === "transform") finish();
      };
      const fallback = setTimeout(finish, speed() + 200);
      track.addEventListener("transitionend", onEnd);
      setOffset(percent);
    };

    // Si quedó sobre una copia, salta a la diapositiva real equivalente.
    const normalize = () => {
      if (pos > total) pos -= total;
      else if (pos < 1) pos += total;
      place();
    };

    const goTo = (newPos) => {
      if (busy || isStatic) return;
      busy = true;
      pos = newPos;
      updateState(realIndex());
      animateTo(-pos * 100, () => {
        normalize();
        busy = false;
      });
    };

    const next = () => goTo(pos + 1);

    // Copias decorativas a cada lado (no se leen ni se pueden enfocar).
    if (!isStatic) {
      const makeClone = (node) => {
        const clone = node.cloneNode(true);
        clone.classList.add("is-clone");
        clone.setAttribute("aria-hidden", "true");
        clone.inert = true;
        return clone;
      };
      track.prepend(makeClone(slides[total - 1]));
      track.append(makeClone(slides[0]));
    }

    /* Rotación automática cada 3,5 s: se pausa con el cursor encima, al tocar, al arrastrar,
       al navegar con teclado, fuera de pantalla o con la pestaña oculta.
       Con "reducir movimiento" no gira sola (los puntitos y el deslizamiento siguen funcionando). */
    const canRotate = () => !reduceMotion && !isStatic && inView && !hoverPaused &&
      !touchPaused && !focusPaused && !dragging && !document.hidden &&
      !document.documentElement.hasAttribute("data-favmenu-abierto"); // menú del corazón abierto

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        if (canRotate()) next(); // por si se abrió el menú del corazón mientras esperaba
        schedule();
      }, interval);
    };

    // Puntitos: navegación manual (reinician la cuenta de 3,5 s).
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const index = Number(dot.dataset.index);
        if (index !== realIndex()) goTo(index + 1);
        schedule();
      });
    });

    // Pausa con el cursor encima.
    hero.addEventListener("mouseenter", () => { hoverPaused = true; clearTimeout(timer); });
    hero.addEventListener("mouseleave", () => { hoverPaused = false; schedule(); });
    // Al cerrar el menú del corazón (sección 22), la rotación sigue.
    document.addEventListener("hv:favmenu-cerrado", schedule);

    // Pausa al navegar con teclado dentro del carrusel.
    hero.addEventListener("focusin", (event) => {
      if (event.target.matches(":focus-visible")) {
        focusPaused = true;
        clearTimeout(timer);
      }
    });
    hero.addEventListener("focusout", (event) => {
      if (focusPaused && !hero.contains(event.relatedTarget)) {
        focusPaused = false;
        schedule();
      }
    });

    // Solo gira cuando está en pantalla y la pestaña está visible.
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }, { threshold: 0.3 }).observe(hero);
    document.addEventListener("visibilitychange", schedule);

    // Deslizamiento con el dedo (swipe): la pista sigue al dedo y al soltar avanza o vuelve.
    let sx = 0, sy = 0, dx = 0, axis = null;

    viewport.addEventListener("touchstart", (event) => {
      touchPaused = true;
      clearTimeout(timer);
      const t = event.touches[0];
      sx = t.clientX;
      sy = t.clientY;
      dx = 0;
      axis = null;
    }, { passive: true });

    viewport.addEventListener("touchmove", (event) => {
      if (isStatic || (busy && !dragging)) return;
      const t = event.touches[0];
      const mx = t.clientX - sx;
      const my = t.clientY - sy;

      if (!axis && (Math.abs(mx) > 8 || Math.abs(my) > 8)) {
        axis = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (axis === "x") {
          dragging = true;
          track.classList.add("is-dragging");
        }
      }

      if (dragging) {
        const width = viewport.clientWidth || 1;
        dx = Math.max(-width + 1, Math.min(width - 1, mx)); // nunca deja ver un hueco vacío
        setOffset(-pos * 100 + (dx / width) * 100);
      }
    }, { passive: true });

    const endTouch = () => {
      touchPaused = false;
      if (dragging) {
        dragging = false;
        track.classList.remove("is-dragging");
        // Basta con arrastrar el 20% de la diapositiva para cambiar.
        const changes = Math.abs(dx) > viewport.clientWidth * 0.2;
        busy = true;
        if (changes) pos -= Math.sign(dx);
        updateState(realIndex());
        animateTo(-pos * 100, () => {
          normalize();
          busy = false;
        });
      }
      schedule();
    };

    viewport.addEventListener("touchend", endTouch);
    viewport.addEventListener("touchcancel", endTouch);

    updateState(realIndex());
    place();
  };


  /* --- E) Despachador de plantillas ---
     Cada plantilla define cómo se dibuja (render) y qué comportamiento tiene (init).
     Para una categoría nueva basta con poner plantilla: "A", "B" o "C" en su configuración
     (a futuro, elegida desde el panel administrativo).
     "zona" indica dónde va en la página: sin zona → debajo del Banner 3 (#hv-cat-templates);
     "bajo-marcas" → debajo de "Conoce las marcas" (#hv-cat-templates-bajo-marcas). */
  const PLANTILLAS = {
    A: { render: renderPlantillaA, init: initCarruselA },
    B: { render: renderPlantillaB, init: initCarruselB },
    C: { render: renderPlantillaC, init: initCarruselC },
  };

  const ZONAS_CATEGORIAS = {
    principal: home.querySelector("#hv-cat-templates"),
    "bajo-marcas": home.querySelector("#hv-cat-templates-bajo-marcas"),
  };

  // Dibuja todas las categorías de portada (desde Supabase o desde el respaldo local).
  function renderCategorias(listaCategorias) {
    Object.values(ZONAS_CATEGORIAS).forEach((host) => host?.replaceChildren());
    [...listaCategorias]
    .sort((a, b) => (a.orden || 0) - (b.orden || 0))
    .forEach((cat) => {
      const plantilla = PLANTILLAS[cat.plantilla];
      if (!plantilla) {
        console.warn(`HOMEVERDE: la plantilla "${cat.plantilla}" de la categoría "${cat.id}" todavía no existe.`);
        return;
      }
      const host = ZONAS_CATEGORIAS[cat.zona || "principal"];
      if (!host) {
        console.warn(`HOMEVERDE: la zona "${cat.zona}" de la categoría "${cat.id}" no existe en index.html.`);
        return;
      }
      const section = plantilla.render(cat);
      host.appendChild(section); // primero en la página, para poder medir las tarjetas
      plantilla.init?.(section);
    });
  }


  /* ---------- 12. Conoce las marcas (Fase 10) ----------
     Cada marca es una tarjeta-botón acolchada con su logo centrado (estilos en style.css, sección 9.14).
     Para sumar una marca basta con agregar un objeto al arreglo: la cuadrícula
     la acomoda sola (4 por fila en PC, 2 en celular) sin tocar el HTML ni el CSS.
     A futuro este arreglo vendrá de la base de datos / panel administrativo. */

  /* --- A) Configuración de marcas (RESPALDO LOCAL: las reales vienen de Supabase, sección 16) ---
     id:     identificador en minúsculas; se usa en data-marca (filtro futuro de productos)
     nombre: nombre visible para lectores de pantalla y texto alternativo del logo
     logo:   ruta del PNG negro en assets/logo_marcas/
     En la página principal se muestran solo estas 8, en este orden.
     El resto de logos de la carpeta (Daewoo, Electrolux, Indurama, Mabe, Oster,
     RCA, Westin) se verá en "Ver más", la vista con todas las marcas (pendiente). */
  const MARCAS = [
    { id: "sony",    nombre: "Sony",    logo: "assets/logo_marcas/sony.png" },
    { id: "samsung", nombre: "Samsung", logo: "assets/logo_marcas/samsung.png" },
    { id: "lg",      nombre: "LG",      logo: "assets/logo_marcas/lg.png" },
    { id: "jvc",     nombre: "JVC",     logo: "assets/logo_marcas/jvc.png" },
    { id: "jbl",     nombre: "JBL",     logo: "assets/logo_marcas/jbl.png" },
    { id: "xiaomi",  nombre: "Xiaomi",  logo: "assets/logo_marcas/xiaomi.png" },
    { id: "hisense", nombre: "Hisense", logo: "assets/logo_marcas/hisense.png" },
    { id: "tcl",     nombre: "TCL",     logo: "assets/logo_marcas/tcl.png" },
  ];

  /* --- B) Dibujo de la sección ---
     Recibe cualquier lista de marcas { id, nombre, logo } y crea una tarjeta por cada una.
     Cada botón lleva data-marca: un clic abre el catálogo filtrado por esa marca (sección 17, H).
     "grid" permite dibujar en otra cuadrícula (la vista "Todas nuestras marcas" usa la misma función). */
  function renderSeccionMarcas(listaMarcas, grid = home.querySelector("#marcas .marcas-sec__grid")) {
    if (!grid) return;

    const items = listaMarcas.map((marca) => {
      const li = document.createElement("li");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "marca-card";
      btn.dataset.marca = marca.id;
      btn.setAttribute("aria-label", `Ver productos ${marca.nombre}`);

      const img = document.createElement("img");
      img.className = "marca-card__logo";
      img.src = marca.logo;
      img.alt = marca.nombre;
      img.loading = "lazy";
      img.decoding = "async";

      btn.appendChild(img);
      li.appendChild(btn);
      return li;
    });

    grid.replaceChildren(...items); // reemplaza todo: sirve también para volver a dibujar
  }

  // El dibujo se hace en la sección 16, cuando llegan los datos (o con este respaldo).

  /* --- C) Botón cupón "Ver más" junto al título ---
     Mismo botón que en los Diseños B y C. Lleva data-action="ver-marcas":
     abre la vista con todas las marcas (sección 17). */
  const marcasCoupon = home.querySelector(".marcas-sec__coupon");
  if (marcasCoupon) addTouchFeedback(marcasCoupon);


  /* ---------- 13. Banner 4 informativo (Fase 12) ----------
     Cintillo "AHORRA MUCHO MÁS" entre Marcas y Productos Tecnológicos (estilos en style.css, 9.16).
     Para cambiar los textos basta con editar este objeto: el diseño no se altera.
     A futuro estos textos podrán venir del panel administrativo. */
  const BANNER4_TEXTOS = {
    titulo: "AHORRA MUCHO MÁS",                                         // texto grande amarillo oro
    subtitulo: "Si encuentras un precio más bajo, nosotros lo igualamos.", // texto negro en negrita
    billetera: "Ahorra",                                                // palabra dentro de la billetera
  };

  // Copia cada texto en el elemento con el data-banner4 del mismo nombre.
  function renderBanner4(textos) {
    const banner = home.querySelector(".banner4");
    if (!banner) return;

    Object.entries(textos).forEach(([clave, texto]) => {
      const el = banner.querySelector(`[data-banner4="${clave}"]`);
      if (el && texto) el.textContent = texto;
    });
  }

  renderBanner4(BANNER4_TEXTOS);


  /* ---------- 14. ¿Necesitas ayuda? (Fase 13) ----------
     La órbita es solo CSS (style.css, 9.17). Aquí se conectan los accesos por su data-ayuda.
     · "servicio-tecnico", "pedidos-por-mayor" y "atencion-al-cliente" abren WhatsApp con un mensaje
       ya empezado para que el cliente solo complete su consulta.
     · El número sale del departamento elegido (panel superior o sesión): La Paz → número de
       La Paz; los otros 8 → número del interior. Sin departamento elegido se usa La Paz.
     · Pedidos y Atención usan los números de Supabase (tabla configuracion, la misma regla de la
       nota de venta: numeroWhatsApp, sección 20).
     · Servicio técnico usa un solo número general para todo el país (panel → Configuración).
       Mientras no se escriba ahí, se usan los provisionales (AYUDA_NUMEROS_SERVICIO_TECNICO).
     · "garantia" no se programa aquí: lleva data-documento y abre la ventana de documentos (sección 23). */

  // EDITAR AQUÍ · Mensaje con el que empieza el chat de cada acceso (el cliente escribe el resto)
  const AYUDA_MENSAJES = {
    "servicio-tecnico": "Hola HOMEVERDE. Servicio técnico: necesito ayuda con ",
    "pedidos-por-mayor": "Hola HOMEVERDE. Pedidos por mayor: quisiera más información sobre ",
    "atencion-al-cliente": "Hola HOMEVERDE. Atención al cliente: quisiera ayuda en ",
  };

  // Números PROVISIONALES de Servicio técnico (591 + 8 cifras): no pertenecen a nadie y WhatsApp
  // los rechaza. Solo se usan hasta que el Administrador escriba el número real en el panel
  // (Configuración → WhatsApp de Servicio técnico).
  const AYUDA_NUMEROS_SERVICIO_TECNICO = { lapaz: "59100000000", interior: "59100000001" };

  // Respaldo por si Supabase todavía no respondió (los mismos números de la tabla configuracion)
  const AYUDA_NUMEROS_RESPALDO = { lapaz: "59174271733", interior: "59164013192" };

  // Número de WhatsApp de un acceso según el departamento
  function numeroDeAyuda(acceso, departamento) {
    const zona = departamento === "La Paz" ? "lapaz" : "interior";
    if (acceso === "servicio-tecnico") {
      return String(catalogo?.whatsapp?.servicioTecnico || "").replace(/\D/g, "") || AYUDA_NUMEROS_SERVICIO_TECNICO[zona];
    }
    return numeroWhatsApp(departamento) || AYUDA_NUMEROS_RESPALDO[zona];
  }

  home.querySelectorAll(".ayuda-radial__btn[data-ayuda]").forEach((btn) => {
    const mensaje = AYUDA_MENSAJES[btn.dataset.ayuda];
    if (!mensaje) return; // acceso que no abre WhatsApp (Garantía: ventana de documentos)

    btn.addEventListener("click", () => {
      const numero = numeroDeAyuda(btn.dataset.ayuda, leerDepartamento() || "La Paz");
      window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
    });
  });


  /* ---------- 15. Pie de página (Fase 14): desplegables en celular ----------
     En celular (≤768 px) el footer es un acordeón: cada .hv-footer__toggle
     abre o cierra su panel alternando .is-open en su .hv-footer__item
     (estilos en style.css, sección 10). En PC los botones están ocultos
     y todo el contenido se ve siempre, así que esto no afecta a la computadora.
     Varios desplegables pueden quedar abiertos a la vez. */
  function initFooterAcordeon() {
    home.querySelectorAll(".hv-footer__toggle").forEach((btn) => {
      const item = btn.closest(".hv-footer__item");
      if (!item) return;

      btn.addEventListener("click", () => {
        const open = !item.classList.contains("is-open");
        item.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
      });
    });
  }

  initFooterAcordeon();


  /* ---------- 16. Datos de la tienda desde Supabase ----------
     La portada lee categorías, productos, fotos, ventas y marcas de la base de datos
     (Supabase, proyecto "homeverde"). Se usa la API REST directamente, sin librerías.
     · La clave "publishable" es pública a propósito: la seguridad la dan los permisos
       por rol (RLS) de la base de datos. Nunca poner aquí la clave secret / service_role.
     · Si la base de datos no responde en TIEMPO_ESPERA_MS, se dibuja el respaldo local
       (CATEGORIAS_DESTACADAS y MARCAS), así la portada nunca queda vacía.
     Se lee TODO el catálogo una sola vez: la portada usa una parte y el catálogo (sección 17)
     y el detalle de producto (sección 18) usan el resto, sin volver a pedir datos.
     A) Conexión   B) Lectura   C) Conversión al formato de las plantillas
     D) Respaldo local para el catálogo   E) Carga (se llama en la sección 24) */

  /* --- A) Conexión --- */
  const SUPABASE_URL = "https://cpntlauasawazttjajky.supabase.co";
  const SUPABASE_KEY = "sb_publishable_HBD55cuDPQmFJvgs_NRJGA_op4OHfhf";
  const TIEMPO_ESPERA_MS = 6000;
  // Sin foto: logo de Home Verde. Blanco en productos (sus tarjetas son oscuras)
  // y verde en marcas (sus tarjetas son blancas).
  const SIN_FOTO = { productos: "assets/logo-blanco.png", marcas: "assets/homeverde-logo.png",
                     categorias: "assets/homeverde-logo.png" };
  // Las categorías con orden 1 y 2 van debajo del Banner 3; las demás, debajo de "Conoce las marcas"
  // (Tecnología y cualquier categoría nueva se apilan ahí, encima de "¿Necesitas ayuda?").
  const ORDEN_MAX_ZONA_PRINCIPAL = 2;

  // Pide datos a la API REST de Supabase (tablas con GET, funciones con POST /rpc/).
  async function consultarSupabase(ruta, { rpc = false, signal } = {}) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${rpc ? `rpc/${ruta}` : ruta}`, {
      method: rpc ? "POST" : "GET",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: rpc ? "{}" : undefined,
      signal,
    });
    if (!res.ok) throw new Error(`Supabase ${res.status} en ${ruta}`);
    return res.json();
  }

  // Ruta de imagen lista para usar: las de assets/ o URLs completas tal cual;
  // las subidas desde el panel se piden a la carpeta pública de Storage.
  const urlImagen = (ruta, carpeta) => {
    if (!ruta) return SIN_FOTO[carpeta];
    if (/^(https?:)?\/\//.test(ruta) || ruta.startsWith("assets/")) return ruta;
    return `${SUPABASE_URL}/storage/v1/object/public/${carpeta}/${ruta}`;
  };

  /* --- B) Lectura: todo en paralelo ---
     categorías y marcas: todas (la portada filtra las suyas en C);
     productos: solo los que tienen categoría (los de "Sin categoría" no llegan: lo impide la base de datos);
     topCategorias: las 2 más vendidas para los botones del panel superior;
     configuracion: los números de WhatsApp de pedidos (La Paz e interior). */
  async function leerDatosTienda(signal) {
    const [categorias, productos, ventas, marcas, topCategorias, configuracion] = await Promise.all([
      consultarSupabase("categorias?select=*&order=nombre", { signal }),
      consultarSupabase(
        "productos?select=id,nombre,descripcion,garantia,precio,precio_descuento,mostrar_descuento,categoria_id," +
        "elegido_plantilla_c,marca:marcas(slug,nombre),fotos:producto_fotos(ruta,es_portada,orden)",
        { signal }),
      consultarSupabase("ventas_por_producto", { rpc: true, signal }),
      consultarSupabase("marcas?select=slug,nombre,logo,en_portada,orden_portada&order=nombre", { signal }),
      consultarSupabase("categorias_mas_vendidas", { rpc: true, signal }),
      consultarSupabase("configuracion?select=whatsapp_lapaz,whatsapp_interior,whatsapp_servicio_tecnico," +
        "tiktok_url,facebook_url,instagram_url,pdf_privacidad,pdf_terminos,pdf_garantia,pdf_servicio_tecnico&id=eq.1", { signal }),
    ]);
    return { categorias, productos, ventas, marcas, topCategorias, configuracion };
  }

  /* --- C) Conversión al formato que ya usan las plantillas A, B y C --- */
  function convertirDatos({ categorias, productos, ventas, marcas, topCategorias, configuracion }) {
    const unidades = new Map(ventas.map((v) => [v.producto_id, Number(v.unidades)]));
    const config = configuracion?.[0] || {}; // fila única de Configuración (panel)
    const categoriaPorId = new Map(categorias.map((c) => [c.id, c]));

    const aProducto = (p) => {
      // Fotos: la de portada primero y luego por orden. Sin fotos → logo de Home Verde (SIN_FOTO).
      const fotos = [...(p.fotos || [])]
        .sort((a, b) => (b.es_portada - a.es_portada) || (a.orden - b.orden))
        .map((f) => urlImagen(f.ruta, "productos"));
      const conDescuento = p.mostrar_descuento && p.precio_descuento != null;
      const cat = categoriaPorId.get(p.categoria_id);
      return {
        id: p.id,
        nombre: p.nombre,
        descripcion: p.descripcion || "",
        garantia: p.garantia || "",
        marca: p.marca?.slug || "",
        marcaNombre: p.marca?.nombre || "",
        precioAntes: Number(p.precio),                                   // tachado solo si es mayor
        precio: Number(conDescuento ? p.precio_descuento : p.precio),
        imagen: fotos[0] || SIN_FOTO.productos,
        fotos,                                                           // todas (hasta 5), para el detalle
        categoria: cat?.slug || "",
        categoriaNombre: cat?.nombre || "",
        categoriaId: p.categoria_id,
        ventas: unidades.get(p.id) || 0,
        elegidoC: p.elegido_plantilla_c,
      };
    };
    const todosLosProductos = productos.map(aProducto);

    // Portada: solo las categorías con "Mostrar en portada" y plantilla, en su orden
    const listaCategorias = categorias
      .filter((c) => c.mostrar_en_portada && c.plantilla)
      .sort((a, b) => (a.orden_portada ?? 99) - (b.orden_portada ?? 99))
      .map((c) => {
        let prods = todosLosProductos.filter((p) => p.categoriaId === c.id);
        // Plantilla C manual: solo los productos elegidos por el administrador
        if (c.plantilla === "C" && c.seleccion_c === "manual") prods = prods.filter((p) => p.elegidoC);
        return {
          id: c.slug,
          plantilla: c.plantilla,
          orden: c.orden_portada,
          zona: c.orden_portada <= ORDEN_MAX_ZONA_PRINCIPAL ? "principal" : "bajo-marcas",
          titulo: c.titulo || c.nombre,
          subtitulo: c.subtitulo || "",
          encabezadoNegrita: c.encabezado_negrita || "",
          encabezado: c.encabezado || "",
          kicker: c.kicker || "",
          sello: c.sello || "",
          textoBoton: c.texto_boton || "Ver más",
          imagenPc: urlImagen(c.imagen_pc, "categorias"),
          imagenMovil: urlImagen(c.imagen_movil || c.imagen_pc, "categorias"),
          productos: prods,
        };
      });

    const aMarca = (m) => ({ id: m.slug, nombre: m.nombre, logo: urlImagen(m.logo, "marcas") });

    // Portada: las 8 marcas elegidas, en su orden
    const listaMarcas = marcas
      .filter((m) => m.en_portada)
      .sort((a, b) => (a.orden_portada ?? 99) - (b.orden_portada ?? 99))
      .map(aMarca);

    // Catálogo completo (secciones 17 y 18)
    const catalogo = {
      productos: todosLosProductos,
      categorias: categorias.map((c) => ({ id: c.slug, nombre: c.nombre, palabras: c.palabras_filtro || [] })),
      marcas: marcas.map(aMarca),
      top: (topCategorias || []).map((c) => ({ id: c.slug, nombre: c.nombre })),
      whatsapp: {
        lapaz: config.whatsapp_lapaz || "",
        interior: config.whatsapp_interior || "",
        servicioTecnico: config.whatsapp_servicio_tecnico || "",
      },
      // Redes y documentos legales que el Administrador escribe en el panel (Configuración)
      redes: { tiktok: config.tiktok_url || "", facebook: config.facebook_url || "", instagram: config.instagram_url || "" },
      documentos: Object.fromEntries([
        ["politica-de-privacidad", config.pdf_privacidad],
        ["terminos-y-condiciones", config.pdf_terminos],
        ["politica-de-garantia", config.pdf_garantia],
        ["politica-de-servicio-tecnico", config.pdf_servicio_tecnico],
      ].filter(([, ruta]) => ruta).map(([nombre, ruta]) => [nombre, urlImagen(ruta, "documentos")])),
    };

    return { categorias: listaCategorias, marcas: listaMarcas, catalogo };
  }

  /* --- D) Respaldo local para el catálogo ---
     Si Supabase no responde, el catálogo se arma con los productos de CATEGORIAS_DESTACADAS
     (sin descripción) y las marcas de MARCAS. Los botones del panel conservan el texto del HTML. */
  function catalogoDeRespaldo() {
    const nombreMarca = new Map(MARCAS.map((m) => [m.id, m.nombre]));
    const vistos = new Set();
    const productos = [];
    CATEGORIAS_DESTACADAS.forEach((c) => c.productos.forEach((p) => {
      if (vistos.has(p.id)) return;
      vistos.add(p.id);
      productos.push({
        ...p,
        descripcion: "",
        garantia: "",
        marcaNombre: p.marcaNombre || nombreMarca.get(p.marca) || "",
        fotos: p.imagen ? [p.imagen] : [],
        categoria: c.id,
        categoriaNombre: c.titulo,
      });
    }));
    return {
      productos,
      categorias: CATEGORIAS_DESTACADAS.map((c) => ({ id: c.id, nombre: c.titulo, palabras: [] })),
      marcas: MARCAS,
      top: [],
      whatsapp: { lapaz: "", interior: "" },
    };
  }

  /* --- E) Carga: Supabase primero; si falla o tarda, el respaldo local --- */
  async function iniciarDatosTienda() {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIEMPO_ESPERA_MS);
    let datos;
    try {
      datos = convertirDatos(await leerDatosTienda(control.signal));
      home.dataset.fuenteDatos = "supabase";
    } catch (error) {
      console.warn("HOMEVERDE: no se pudo leer Supabase, se usa el respaldo local.", error);
      datos = { categorias: CATEGORIAS_DESTACADAS, marcas: MARCAS, catalogo: catalogoDeRespaldo() };
      home.dataset.fuenteDatos = "respaldo";
    } finally {
      clearTimeout(temporizador);
    }
    renderCategorias(datos.categorias);
    renderSeccionMarcas(datos.marcas);
    recibirCatalogo(datos.catalogo); // sección 17
  }



  /* ---------- 17. Catálogo: direcciones, buscador, filtros y todas las marcas ----------
     La página tiene 3 vistas y la dirección (lo que va después de #) dice cuál se ve:
       · (vacío)                       → portada (.hv-main)
       · #/catalogo?categoria=…&marca=…&rasgo=…&q=…&orden=…  → catálogo filtrado (#hv-catalogo)
       · #/marcas                      → todas las marcas (#hv-marcas-todas)
       · #/carrito, #/nota-venta, #/pedido-enviado → pasos del pedido (secciones 19 y 20)
     El panel superior y el pie se quedan siempre. Así el botón "atrás" del navegador
     y del celular vuelve a la vista anterior, y cada búsqueda o categoría tiene su propio enlace.
     A) Referencias y estado      B) Búsqueda por texto        C) Direcciones
     D) Filtrado y orden          E) Dibujo de filtros         F) Dibujo de productos
     G) Cambio de vista           H) Clics de toda la página   I) Buscador
     J) Filtros: clics, orden y panel en celular            K) Llegada de los datos */

  /* --- A) Referencias y estado --- */
  const mainPortada = home.querySelector(".hv-main");
  const vistaCatalogo = document.getElementById("hv-catalogo");
  const vistaMarcas = document.getElementById("hv-marcas-todas");
  const panelFiltros = document.getElementById("hv-filtros");
  const searchForm = home.querySelector(".hv-search");
  const searchInput = document.getElementById("hv-search-input");
  const enCatalogo = (nombre) => vistaCatalogo.querySelector(`[data-catalogo="${nombre}"]`);
  const LOGO_VERDE = "assets/homeverde-logo.png"; // sin foto: en el detalle (fondo blanco) se usa el logo verde
  const ORDEN_INICIAL = "vendidos";

  let catalogo = null;        // { productos, categorias, marcas, top } (llega en la sección 16)
  let vistaActual = "portada";
  let rutaActual = null;      // última dirección dibujada (evita volver a dibujar lo mismo)
  let scrollPortada = 0;      // dónde estaba la portada, para volver al mismo lugar con "atrás"

  // Ícono de visto bueno de las casillas y ✕ de los filtros activos
  const ICONO_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>';
  const ICONO_QUITAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  /* --- B) Búsqueda por texto ---
     Sin tildes ni mayúsculas ("Línea" = "linea"); cada palabra buscada debe aparecer
     al inicio de alguna palabra del nombre, marca, categoría o descripción.
     Plurales simples: "televisores" encuentra "televisor". 55" y "55 pulgadas" son lo mismo. */
  const normalizar = (texto) => String(texto ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[“”″]/g, '"')
    .toLowerCase();

  const raiz = (palabra) => {
    if (palabra.length > 4 && palabra.endsWith("es")) return palabra.slice(0, -2);
    if (palabra.length > 3 && palabra.endsWith("s")) return palabra.slice(0, -1);
    return palabra;
  };

  const escaparRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const cacheRegex = new Map();
  // completa = true: la palabra debe terminar ahí (para los filtros: "LED" no encuentra "QLED")
  const contiene = (texto, palabra, completa = false) => {
    const clave = `${completa ? 1 : 0}${palabra}`;
    if (!cacheRegex.has(clave)) {
      cacheRegex.set(clave, new RegExp(`(^|[^a-z0-9])${escaparRegex(palabra)}${completa ? "(?=$|[^a-z0-9])" : ""}`));
    }
    return cacheRegex.get(clave).test(texto);
  };

  // Texto donde se busca cada producto (se calcula una sola vez)
  const textoDe = (p) => {
    if (p._texto == null) {
      const base = normalizar([p.nombre, p.marcaNombre, p.categoriaNombre, p.descripcion].join(" "));
      p._texto = [base,
        base.replace(/(\d+)\s*"/g, "$1 pulgadas"),
        base.replace(/(\d+)\s*pulgadas?/g, '$1"')].join(" | ");
    }
    return p._texto;
  };

  const palabrasDe = (q) => normalizar(q).split(/\s+/).filter(Boolean).map(raiz);

  /* --- C) Direcciones --- */
  const filtrosVacios = () => ({ categoria: "", marcas: [], rasgos: [], q: "", orden: ORDEN_INICIAL });

  // Lee la dirección actual → { vista, …filtros }
  function leerRuta() {
    const [ruta, consulta = ""] = location.hash.replace(/^#/, "").split("?");
    if (ruta === "/catalogo") {
      const p = new URLSearchParams(consulta);
      return {
        vista: "catalogo",
        categoria: p.get("categoria") || "",
        marcas: p.getAll("marca"),
        rasgos: p.getAll("rasgo"),
        q: (p.get("q") || "").trim(),
        orden: p.get("orden") || ORDEN_INICIAL,
      };
    }
    if (ruta === "/marcas") return { vista: "marcas" };
    if (ruta === "/carrito") return { vista: "carrito" };
    if (ruta === "/nota-venta") return { vista: "nota" };
    if (ruta === "/pedido-enviado") return { vista: "listo" };
    if (ruta === "/favoritos") return { vista: "favoritos" };
    return { vista: "portada" };
  }

  // Filtros → "#/catalogo?…" (siempre en el mismo orden, así cada búsqueda tiene un solo enlace)
  function direccionCatalogo(f) {
    const p = new URLSearchParams();
    if (f.q) p.set("q", f.q);
    if (f.categoria) p.set("categoria", f.categoria);
    f.marcas.forEach((m) => p.append("marca", m));
    f.rasgos.forEach((r) => p.append("rasgo", r));
    if (f.orden && f.orden !== ORDEN_INICIAL) p.set("orden", f.orden);
    const texto = p.toString();
    return `#/catalogo${texto ? `?${texto}` : ""}`;
  }

  // Cambia de dirección y dibuja la vista.
  // reemplazar: no agrega un paso al "atrás" (se usa al tocar filtros dentro del catálogo).
  function navegar(direccion, { reemplazar = false, desplazar = true } = {}) {
    // Si se navega desde la ventana de detalle (por ejemplo, tocando la marca), se cierra
    // la ventana y la nueva vista ocupa su lugar en el historial.
    if (detalleAbierto()) {
      cerrarDetalle({ sinVolver: true });
      reemplazar = true;
    }
    const url = direccion || `${location.pathname}${location.search}`;
    history[reemplazar ? "replaceState" : "pushState"](null, "", url);
    aplicarRuta({ desplazar });
  }

  const abrirCatalogo = (filtros) => navegar(direccionCatalogo({ ...filtrosVacios(), ...filtros }));

  // Dibuja la vista que corresponde a la dirección actual.
  function aplicarRuta({ desplazar = true } = {}) {
    // "Atrás" con la ventana de detalle abierta: solo se cierra la ventana.
    if (detalleAbierto() && !history.state?.detalle) cerrarDetalle({ sinVolver: true });

    const clave = location.hash.replace(/^#$/, "");
    if (clave === rutaActual) return;
    rutaActual = clave;

    const ruta = leerRuta();
    mostrarVista(ruta.vista, desplazar);
    if (ruta.vista === "catalogo") dibujarCatalogo(ruta);
    if (ruta.vista === "marcas") dibujarTodasLasMarcas();
    if (ruta.vista === "carrito") dibujarCarrito();
    if (ruta.vista === "nota") dibujarNota();
    if (ruta.vista === "listo") dibujarListo();
    if (ruta.vista === "favoritos") dibujarFavoritos(); // sección 22
    searchInput.value = ruta.vista === "catalogo" ? ruta.q : "";
  }

  /* --- D) Filtrado y orden ---
     "ignorar" deja fuera un filtro: sirve para contar cuántos productos tendría cada opción. */
  function cumple(p, f, ignorar = "") {
    if (ignorar !== "categoria" && f.categoria && p.categoria !== f.categoria) return false;
    if (ignorar !== "marca" && f.marcas.length && !f.marcas.includes(p.marca)) return false;
    if (ignorar !== "rasgo" && f.rasgos.length &&
        !f.rasgos.some((r) => contiene(textoDe(p), normalizar(r), true))) return false;
    if (f.q && !palabrasDe(f.q).every((w) => contiene(textoDe(p), w))) return false;
    return true;
  }

  const ORDENES = {
    "vendidos":    (a, b) => (b.ventas || 0) - (a.ventas || 0) || a.nombre.localeCompare(b.nombre, "es"),
    "precio-asc":  (a, b) => a.precio - b.precio,
    "precio-desc": (a, b) => b.precio - a.precio,
    "nombre":      (a, b) => a.nombre.localeCompare(b.nombre, "es"),
  };

  const contar = (f, ignorar, clave) => {
    const cuenta = new Map();
    catalogo.productos.forEach((p) => {
      if (cumple(p, f, ignorar)) cuenta.set(p[clave], (cuenta.get(p[clave]) || 0) + 1);
    });
    return cuenta;
  };

  /* --- E) Dibujo de filtros ---
     Cada opción es un botón con data-filtro (categoria, marca, rasgo) y data-valor;
     aria-pressed="true" = elegida. Solo se muestran opciones con productos (o ya elegidas). */
  const botonOpcion = (tipo, valor, nombre, num, elegido, radio = false) => `
    <li>
      <button class="hv-filtros__opt${radio ? " hv-filtros__opt--radio" : ""}" type="button"
              data-filtro="${tipo}" data-valor="${escapeHtml(valor)}" aria-pressed="${elegido}">
        <span class="hv-filtros__box">${ICONO_CHECK}</span>
        <span class="hv-filtros__name">${escapeHtml(nombre)}</span>
        ${num != null ? `<span class="hv-filtros__num">${num}</span>` : ""}
      </button>
    </li>`;

  function dibujarFiltros(f) {
    // Categoría: "Todas" + cada categoría con productos
    const porCategoria = contar(f, "categoria", "categoria");
    const totalSinCategoria = [...porCategoria.values()].reduce((a, b) => a + b, 0);
    enCatalogo("categorias").innerHTML =
      botonOpcion("categoria", "", "Todas", totalSinCategoria, !f.categoria, true) +
      catalogo.categorias
        .filter((c) => porCategoria.get(c.id) || c.id === f.categoria)
        .map((c) => botonOpcion("categoria", c.id, c.nombre, porCategoria.get(c.id) || 0, c.id === f.categoria, true))
        .join("");

    // Características: solo cuando hay una categoría elegida (son sus palabras clave)
    const cat = catalogo.categorias.find((c) => c.id === f.categoria);
    const sinRasgo = { ...f, rasgos: [] };
    const rasgos = (cat?.palabras || []).filter((r) =>
      f.rasgos.includes(r) || catalogo.productos.some((p) => cumple(p, sinRasgo) && contiene(textoDe(p), normalizar(r), true)));
    enCatalogo("grupo-caracteristicas").hidden = !rasgos.length;
    enCatalogo("caracteristicas").innerHTML = rasgos.map((r) => `
      <button class="hv-filtros__chip" type="button" data-filtro="rasgo" data-valor="${escapeHtml(r)}"
              aria-pressed="${f.rasgos.includes(r)}">${escapeHtml(r)}</button>`).join("");

    // Marca: varias a la vez
    const porMarca = contar(f, "marca", "marca");
    enCatalogo("marcas").innerHTML = catalogo.marcas
      .filter((m) => porMarca.get(m.id) || f.marcas.includes(m.id))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))
      .map((m) => botonOpcion("marca", m.id, m.nombre, porMarca.get(m.id) || 0, f.marcas.includes(m.id)))
      .join("");

    // Filtros activos (pastillas con ✕) y su cantidad en el botón "Filtros" del celular
    const nombreCategoria = (id) => catalogo.categorias.find((c) => c.id === id)?.nombre || id;
    const nombreMarca = (id) => catalogo.marcas.find((m) => m.id === id)?.nombre || id;
    const activos = [
      ...(f.q ? [["q", f.q, `Búsqueda: ${f.q}`]] : []),
      ...(f.categoria ? [["categoria", f.categoria, nombreCategoria(f.categoria)]] : []),
      ...f.rasgos.map((r) => ["rasgo", r, r]),
      ...f.marcas.map((m) => ["marca", m, nombreMarca(m)]),
    ];
    enCatalogo("activos").innerHTML = activos.map(([tipo, valor, texto]) => `
      <li><button class="hv-catalogo__activo" type="button" data-quitar="${tipo}" data-valor="${escapeHtml(valor)}"
                  aria-label="Quitar filtro ${escapeHtml(texto)}">${escapeHtml(texto)}${ICONO_QUITAR}</button></li>`).join("");
    const elegidos = (f.categoria ? 1 : 0) + f.marcas.length + f.rasgos.length;
    enCatalogo("num-filtros").textContent = elegidos ? String(elegidos) : "";
    enCatalogo("limpiar").disabled = !elegidos;
    enCatalogo("orden").value = ORDENES[f.orden] ? f.orden : ORDEN_INICIAL;
  }

  /* --- F) Dibujo de productos ---
     Cada producto usa la tarjeta plomo del Diseño B (sección 11, F): la misma de la portada. */
  const tarjetaCatalogo = (p) => `<li>${renderTarjetaB(p)}</li>`;

  function dibujarCatalogo(f) {
    const grid = enCatalogo("productos");

    // Todavía no llegan los datos: tarjetas grises de espera (K vuelve a dibujar al llegar)
    if (!catalogo) {
      enCatalogo("titulo").textContent = "Cargando productos…";
      enCatalogo("conteo").textContent = "";
      enCatalogo("vacio").hidden = true;
      grid.innerHTML = '<li class="hv-catalogo__cargando" aria-hidden="true"></li>'.repeat(8);
      return;
    }

    // Título y ruta: búsqueda > categoría > una sola marca > todos
    const cat = catalogo.categorias.find((c) => c.id === f.categoria);
    const marcaUnica = f.marcas.length === 1 ? catalogo.marcas.find((m) => m.id === f.marcas[0]) : null;
    const titulo = f.q ? `Resultados para "${f.q}"`
      : cat ? cat.nombre
      : marcaUnica ? marcaUnica.nombre
      : "Todos los productos";
    enCatalogo("titulo").textContent = titulo;
    enCatalogo("ruta").textContent = f.q ? "Búsqueda" : titulo;
    document.title = `${titulo} | HOMEVERDE`;

    const lista = catalogo.productos.filter((p) => cumple(p, f)).sort(ORDENES[f.orden] || ORDENES[ORDEN_INICIAL]);
    enCatalogo("conteo").textContent = `${lista.length} ${lista.length === 1 ? "producto" : "productos"}`;
    enCatalogo("vacio").hidden = lista.length > 0;
    grid.innerHTML = lista.map(tarjetaCatalogo).join("");
    actualizarCorazones(); // sección 22
    vistaCatalogo.querySelector(".hv-filtros__apply").textContent =
      lista.length ? `Ver ${lista.length} ${lista.length === 1 ? "producto" : "productos"}` : "Ver productos";

    dibujarFiltros(f);
  }

  // Vista "Todas nuestras marcas": las 15 marcas (mismo diseño de la portada)
  function dibujarTodasLasMarcas() {
    document.title = "Marcas | HOMEVERDE";
    if (catalogo) renderSeccionMarcas(catalogo.marcas, vistaMarcas.querySelector('[data-catalogo="marcas-todas"]'));
  }

  /* --- G) Cambio de vista --- */
  const TITULO_PORTADA = document.title;
  // Cada vista y su sección en el HTML (solo una se ve a la vez)
  const VISTAS = {
    portada: mainPortada,
    catalogo: vistaCatalogo,
    marcas: vistaMarcas,
    carrito: document.getElementById("hv-carrito"),
    nota: document.getElementById("hv-nota"),
    listo: document.getElementById("hv-pedido-listo"),
    favoritos: document.getElementById("hv-favoritos"),
  };

  function mostrarVista(vista, desplazar) {
    const antes = vistaActual;
    if (antes === "portada" && vista !== "portada") scrollPortada = window.scrollY;
    vistaActual = vista;

    Object.entries(VISTAS).forEach(([nombre, el]) => { el.hidden = nombre !== vista; });
    cerrarFiltros();

    if (vista === "portada") {
      document.title = TITULO_PORTADA;
      if (antes !== "portada") window.scrollTo({ top: scrollPortada, behavior: "instant" });
      return;
    }
    if (!desplazar) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    // Lectores de pantalla y teclado: el foco pasa al título de la vista nueva
    const titulo = vista === "catalogo" ? enCatalogo("titulo") : VISTAS[vista].querySelector("h1");
    if (!home.hidden) titulo?.focus({ preventScroll: true });
  }

  // Logo e "Inicio": vuelven a la portada, arriba de todo (nunca a la bienvenida)
  function irPortada() {
    scrollPortada = 0;
    if (vistaActual === "portada") {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
      if (location.hash) history.replaceState(null, "", `${location.pathname}${location.search}`);
      return;
    }
    navegar("");
  }

  /* --- H) Clics de toda la página ---
     Un solo "escuchador" atiende los botones de la portada, las plantillas A/B/C,
     las marcas, el catálogo y el detalle (incluso los que se dibujan después). */
  home.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action], [data-marca], article[data-producto-id]");
    if (!el) return;

    switch (el.dataset.action) {
      case "ir-portada":
        event.preventDefault();
        irPortada();
        return;
      case "ver-catalogo":
        abrirCatalogo({});
        return;
      case "ver-categoria":
        abrirCatalogo({ categoria: el.dataset.categoria || "" });
        return;
      case "ver-marcas":
        navegar("#/marcas");
        return;
      case "ver-producto":
        abrirDetalle(el.dataset.productoId);
        return;
      case "agregar-carrito":
        agregarAlCarrito(el.dataset.productoId, el); // sección 19
        return;
      case "ver-carrito":
        event.preventDefault(); // también es un enlace (<a href="#/carrito">)
        toast.hidden = true;
        navegar("#/carrito");
        return;
      case "ver-nota":
        // Para pedir hay que entrar (Google) o elegir "invitado" (sección 21, H)
        if (!puedePedir()) return pedirAcceso();
        navegar("#/nota-venta");
        return;
      case "favorito":
        event.stopPropagation(); // el clic no debe cerrar el menú que se abre ahora
        abrirMenuFavoritos(el); // sección 22
        return;
      case "ver-favoritos":
        toast.hidden = true;
        cerrarAcceso();
        cerrarMenuFavoritos();
        navegar("#/favoritos");
        return;
      case "abrir-acceso":
        abrirAcceso(); // sección 21
        return;
    }

    if (el.dataset.marca) {
      abrirCatalogo({ marcas: [el.dataset.marca] });
      return;
    }
    // Clic en cualquier otra parte de una tarjeta de producto: abre su detalle
    if (el.dataset.productoId) abrirDetalle(el.dataset.productoId);
  });

  // "Atrás" y "adelante" del navegador (y escribir una dirección con #)
  window.addEventListener("popstate", () => aplicarRuta());

  /* --- I) Buscador ---
     Enter o la lupa abren el catálogo con la búsqueda (sin categoría ni marca).
     Vacío: no hace nada y deja el cursor en el campo. */
  searchForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const q = searchInput.value.trim();
    if (!q) {
      searchInput.focus();
      return;
    }
    searchInput.blur(); // cierra el teclado del celular
    abrirCatalogo({ q });
  });

  /* --- J) Filtros: clics, orden y panel en celular ---
     Tocar un filtro cambia la dirección sin agregar un paso al "atrás" (reemplazar). */
  function cambiarFiltros(modificar) {
    const f = leerRuta();
    if (f.vista !== "catalogo") return;
    modificar(f);
    navegar(direccionCatalogo(f), { reemplazar: true, desplazar: false });
  }

  const alternar = (lista, valor) => (lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]);

  vistaCatalogo.addEventListener("click", (event) => {
    const opcion = event.target.closest("[data-filtro]");
    const quitar = event.target.closest("[data-quitar]");
    const accion = event.target.closest("[data-catalogo]")?.dataset.catalogo;

    if (opcion) {
      const { filtro, valor } = opcion.dataset;
      cambiarFiltros((f) => {
        if (filtro === "categoria") {
          f.categoria = valor;
          f.rasgos = []; // las características son propias de cada categoría
        }
        if (filtro === "marca") f.marcas = alternar(f.marcas, valor);
        if (filtro === "rasgo") f.rasgos = alternar(f.rasgos, valor);
      });
      // El botón se volvió a dibujar: el foco vuelve a él (teclado)
      vistaCatalogo.querySelector(`[data-filtro="${filtro}"][data-valor="${CSS.escape(valor)}"]`)
        ?.focus({ preventScroll: true });
      return;
    }

    if (quitar) {
      const { quitar: tipo, valor } = quitar.dataset;
      cambiarFiltros((f) => {
        if (tipo === "q") f.q = "";
        if (tipo === "categoria") { f.categoria = ""; f.rasgos = []; }
        if (tipo === "marca") f.marcas = f.marcas.filter((m) => m !== valor);
        if (tipo === "rasgo") f.rasgos = f.rasgos.filter((r) => r !== valor);
      });
      return;
    }

    if (accion === "limpiar") cambiarFiltros((f) => { f.categoria = ""; f.marcas = []; f.rasgos = []; });
    if (accion === "abrir-filtros") abrirFiltros();
    if (accion === "cerrar-filtros") cerrarFiltros(true);
  });

  enCatalogo("orden").addEventListener("change", (event) => {
    cambiarFiltros((f) => { f.orden = event.target.value; });
  });

  // Panel de filtros del celular (en PC siempre está a la vista)
  const filtroBtn = enCatalogo("abrir-filtros");
  const esCelular = window.matchMedia("(max-width: 900px)");

  function abrirFiltros() {
    panelFiltros.classList.add("is-open");
    vistaCatalogo.classList.add("is-filtros-abiertos");
    filtroBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("hv-sin-scroll");
    panelFiltros.querySelector(".hv-filtros__close")?.focus({ preventScroll: true });
  }

  function cerrarFiltros(devolverFoco = false) {
    if (!panelFiltros.classList.contains("is-open")) return;
    panelFiltros.classList.remove("is-open");
    vistaCatalogo.classList.remove("is-filtros-abiertos");
    filtroBtn.setAttribute("aria-expanded", "false");
    if (!detalleAbierto()) document.body.classList.remove("hv-sin-scroll");
    if (devolverFoco) filtroBtn.focus({ preventScroll: true });
  }

  // Se cierra tocando fuera del panel, con Escape o al pasar a pantalla de PC
  document.addEventListener("pointerdown", (event) => {
    if (panelFiltros.classList.contains("is-open") && !panelFiltros.contains(event.target) &&
        !filtroBtn.contains(event.target)) cerrarFiltros();
  });
  panelFiltros.addEventListener("keydown", (event) => {
    if (event.key === "Escape") cerrarFiltros(true);
  });
  esCelular.addEventListener("change", () => cerrarFiltros());

  /* --- K) Llegada de los datos (la llama la sección 16) ---
     Guarda el catálogo, pone las 2 categorías más vendidas en los botones del panel
     superior y vuelve a dibujar la vista si ya estaba abierta esperando los datos. */
  function recibirCatalogo(datos) {
    catalogo = datos;

    // Redes sociales del pie: los enlaces escritos en el panel (Configuración).
    // Si alguno está vacío, el ícono se queda visible con su enlace de respaldo.
    document.querySelectorAll(".hv-footer__social-link[data-red]").forEach((enlace) => {
      const url = datos.redes?.[enlace.dataset.red];
      if (url) enlace.href = url;
    });

    datos.top.slice(0, 2).forEach((cat, i) => {
      const btn = home.querySelector(`[data-top-categoria="${i + 1}"]`);
      if (!btn) return;
      btn.dataset.categoria = cat.id;
      const texto = btn.querySelector(".hv-pill-btn__text");
      if (texto) texto.textContent = cat.nombre;
    });

    actualizarContador(); // quita del carrito los productos que ya no existen
    const ruta = leerRuta();
    if (ruta.vista === "catalogo") dibujarCatalogo(ruta);
    if (ruta.vista === "marcas") dibujarTodasLasMarcas();
    if (ruta.vista === "carrito") dibujarCarrito();
    if (ruta.vista === "nota") dibujarNota();
    if (ruta.vista === "favoritos") dibujarFavoritos();
    actualizarCorazones(); // sección 22: corazones llenos en las tarjetas ya guardadas
  }


  /* ---------- 18. Detalle de producto ----------
     Ventana (<dialog>) sobre la página con las fotos (hasta 5), marca, categoría, precio
     (normal tachado + precio de descuento), garantía y descripción.
     Nunca muestra el stock ni porcentajes de descuento.
     · Se abre desde cualquier tarjeta de producto (sección 17, H).
     · Se cierra con la ✕, tocando fuera, con Escape o con "atrás" del celular:
       al abrirla se agrega un paso al historial y "atrás" solo cierra la ventana.
     · Tocar la marca abre el catálogo de esa marca. */
  const detalle = document.getElementById("hv-producto");
  const enDetalle = (nombre) => detalle.querySelector(`[data-pd="${nombre}"]`);
  let fotosDetalle = [];
  let fotoActual = 0;
  let cerrandoSinVolver = false;

  const detalleAbierto = () => detalle.open;

  // Muestra la foto número "i" (da la vuelta al llegar al final)
  function verFoto(i) {
    if (!fotosDetalle.length) return;
    fotoActual = (i + fotosDetalle.length) % fotosDetalle.length;
    enDetalle("foto").src = fotosDetalle[fotoActual];
    enDetalle("miniaturas").querySelectorAll(".hv-pd__thumb").forEach((t, n) =>
      t.setAttribute("aria-current", String(n === fotoActual)));
  }

  function abrirDetalle(id) {
    const p = catalogo?.productos.find((x) => String(x.id) === String(id));
    if (!p) return;

    // Fotos: sin fotos se muestra el logo verde de Home Verde
    fotosDetalle = p.fotos?.length ? p.fotos.slice(0, 5) : [];
    const foto = enDetalle("foto");
    foto.alt = p.nombre;
    foto.classList.toggle("hv-pd__img--logo", !fotosDetalle.length);
    if (!fotosDetalle.length) foto.src = LOGO_VERDE;
    const varias = fotosDetalle.length > 1;
    enDetalle("anterior").hidden = !varias;
    enDetalle("siguiente").hidden = !varias;
    enDetalle("miniaturas").innerHTML = varias ? fotosDetalle.map((src, n) => `
      <li><button class="hv-pd__thumb" type="button" data-foto="${n}" aria-label="Foto ${n + 1} de ${fotosDetalle.length}">
        <img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async"></button></li>`).join("") : "";
    verFoto(0);

    // Textos
    const marca = enDetalle("marca");
    marca.hidden = !p.marca;
    marca.dataset.marca = p.marca || "";
    marca.textContent = p.marcaNombre || p.marca || "";
    marca.setAttribute("aria-label", `Ver todos los productos ${p.marcaNombre || ""}`);
    enDetalle("categoria").textContent = p.categoriaNombre || "";
    enDetalle("nombre").textContent = p.nombre;

    // Precios: el normal tachado solo si hay descuento (sin porcentaje ni "ahorras")
    const descuento = p.precioAntes > p.precio;
    enDetalle("precio").innerHTML = priceHtml(p.precio);
    enDetalle("precio-antes").hidden = !descuento;
    enDetalle("precio-antes").textContent = descuento ? `Antes ${priceText(p.precioAntes)}` : "";

    enDetalle("garantia-linea").hidden = !p.garantia;
    enDetalle("garantia").textContent = p.garantia;
    enDetalle("descripcion").textContent = p.descripcion;
    enDetalle("descripcion").closest(".hv-pd__desc").hidden = !p.descripcion;

    // Carrito (sección 19) y favoritos (siguiente paso) llevan el id del producto
    enDetalle("carrito").dataset.productoId = p.id;
    enDetalle("favorito").dataset.productoId = p.id;
    enDetalle("favorito").setAttribute("aria-label", `Agregar ${p.nombre} a favoritos`);
    actualizarCorazones(); // sección 22: corazón lleno si ya está guardado

    detalle.querySelector(".hv-pd__box").scrollTop = 0;
    if (!detalle.open) {
      detalle.showModal();
      document.body.classList.add("hv-sin-scroll");
      history.pushState({ detalle: true }, "");
    }
  }

  // sinVolver: la ventana se cierra porque el historial ya cambió (atrás o navegación)
  function cerrarDetalle({ sinVolver = false } = {}) {
    if (!detalle.open) return;
    cerrandoSinVolver = sinVolver;
    detalle.close();
  }

  // Al cerrarse (✕, Escape, tocar fuera): se quita el paso del historial que agregó la ventana
  detalle.addEventListener("close", () => {
    if (!panelFiltros.classList.contains("is-open")) document.body.classList.remove("hv-sin-scroll");
    if (!cerrandoSinVolver && history.state?.detalle) history.back();
    cerrandoSinVolver = false;
  });

  detalle.addEventListener("click", (event) => {
    if (event.target === detalle) return cerrarDetalle();            // tocar fuera de la caja
    if (event.target.closest('[data-pd="cerrar"]')) return cerrarDetalle();
    if (event.target.closest('[data-pd="anterior"]')) return verFoto(fotoActual - 1);
    if (event.target.closest('[data-pd="siguiente"]')) return verFoto(fotoActual + 1);
    const miniatura = event.target.closest("[data-foto]");
    if (miniatura) verFoto(Number(miniatura.dataset.foto));
  });

  // Flechas del teclado: foto anterior / siguiente
  detalle.addEventListener("keydown", (event) => {
    if (fotosDetalle.length < 2) return;
    if (event.key === "ArrowLeft") verFoto(fotoActual - 1);
    if (event.key === "ArrowRight") verFoto(fotoActual + 1);
  });

  // Celular: deslizar la foto con el dedo
  const escenario = detalle.querySelector(".hv-pd__stage");
  let toqueX = null;
  escenario.addEventListener("touchstart", (event) => { toqueX = event.touches[0].clientX; }, { passive: true });
  escenario.addEventListener("touchend", (event) => {
    if (toqueX == null || fotosDetalle.length < 2) return;
    const dx = event.changedTouches[0].clientX - toqueX;
    toqueX = null;
    if (Math.abs(dx) > 40) verFoto(fotoActual + (dx < 0 ? 1 : -1));
  });


  /* ---------- 19. Carrito ----------
     Se guarda solo en este navegador (localStorage "hv-carrito"): [{ id, cantidad }, …].
     Los precios no se guardan: siempre se toman del catálogo actual (y al enviar el pedido,
     la base de datos vuelve a calcularlos). Nunca se muestra el stock ni se limita por él.
     A) Guardado   B) Contador del panel y aviso   C) Agregar / cambiar / quitar   D) Vista #/carrito */

  /* --- A) Guardado --- */
  const CLAVE_CARRITO = "hv-carrito";
  const MAX_UNIDADES = 99; // por producto

  function leerCarrito() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE_CARRITO) || "[]");
      return Array.isArray(datos) ? datos.filter((i) => i && i.id != null && i.cantidad > 0) : [];
    } catch {
      return [];
    }
  }

  function guardarCarrito(items) {
    try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
    actualizarContador();
  }

  const productoPorId = (id) => catalogo?.productos.find((p) => String(p.id) === String(id));

  // Productos del carrito con sus datos del catálogo (los que ya no existen se descartan)
  const lineasCarrito = () => leerCarrito()
    .map((i) => ({ producto: productoPorId(i.id), cantidad: Math.min(i.cantidad, MAX_UNIDADES) }))
    .filter((l) => l.producto);

  const totalCarrito = (lineas) => lineas.reduce((suma, l) => suma + l.producto.precio * l.cantidad, 0);

  /* --- B) Contador del panel y aviso --- */
  const contador = home.querySelector('[data-carrito="contador"]');
  const toast = home.querySelector(".hv-toast");
  let toastTimer = null;

  function actualizarContador(animar = false) {
    let items = leerCarrito();
    // Con el catálogo ya cargado, se quitan los productos que ya no están en la tienda
    if (catalogo) {
      const validos = items.filter((i) => productoPorId(i.id));
      if (validos.length !== items.length) {
        items = validos;
        try { localStorage.setItem(CLAVE_CARRITO, JSON.stringify(items)); } catch { /* sin almacenamiento */ }
      }
    }
    const unidades = items.reduce((suma, i) => suma + i.cantidad, 0);
    contador.hidden = unidades === 0;
    contador.textContent = unidades > 99 ? "99+" : String(unidades);
    contador.closest("button")?.setAttribute("aria-label",
      unidades ? `Carrito: ${unidades} ${unidades === 1 ? "producto" : "productos"}` : "Carrito vacío");
    if (animar) {
      contador.classList.remove("is-pop");
      void contador.offsetWidth; // reinicia la animación
      contador.classList.add("is-pop");
    }
  }

  // El botón del aviso lleva al carrito, o a favoritos cuando se guarda un corazón (sección 22).
  function mostrarAviso(texto, { accion = "ver-carrito", boton = "Ver carrito" } = {}) {
    toast.querySelector('[data-toast="texto"]').textContent = texto;
    const btn = toast.querySelector("button");
    btn.dataset.action = accion;
    btn.textContent = boton;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
  }

  // Otra pestaña cambió el carrito: se actualiza aquí también
  window.addEventListener("storage", (event) => {
    if (event.key !== CLAVE_CARRITO) return;
    actualizarContador();
    if (vistaActual === "carrito") dibujarCarrito();
  });

  /* --- C) Agregar / cambiar / quitar --- */
  function agregarAlCarrito(id, boton) {
    if (id == null || id === "") return;
    const items = leerCarrito();
    const item = items.find((i) => String(i.id) === String(id));
    if (item) item.cantidad = Math.min(item.cantidad + 1, MAX_UNIDADES);
    else items.push({ id: Number(id) || id, cantidad: 1 });
    guardarCarrito(items);
    actualizarContador(true);

    // Dentro del detalle (ventana encima de todo) el aviso se da en el mismo botón
    if (detalleAbierto() && boton) {
      const texto = boton.textContent;
      boton.textContent = "✓ Agregado al carrito";
      setTimeout(() => { boton.textContent = texto; }, 1500);
      return;
    }
    mostrarAviso("Producto agregado al carrito");
  }

  function cambiarCantidad(id, cambio) {
    const items = leerCarrito();
    const item = items.find((i) => String(i.id) === String(id));
    if (!item) return;
    item.cantidad = Math.max(1, Math.min(item.cantidad + cambio, MAX_UNIDADES));
    guardarCarrito(items);
  }

  const quitarDelCarrito = (id) => guardarCarrito(leerCarrito().filter((i) => String(i.id) !== String(id)));

  /* --- D) Vista #/carrito --- */
  const vistaCarrito = document.getElementById("hv-carrito");
  const enCarrito = (nombre) => vistaCarrito.querySelector(`[data-carrito="${nombre}"]`);

  const filaCarrito = ({ producto: p, cantidad }) => `
    <li class="hv-cart__item" data-producto-id="${escapeHtml(p.id)}">
      <button class="hv-cart__media" type="button" data-action="ver-producto" data-producto-id="${escapeHtml(p.id)}"
              aria-label="Ver ${escapeHtml(p.nombre)}">
        <img src="${escapeHtml(p.imagen)}" alt="" loading="lazy" decoding="async">
      </button>
      <div class="hv-cart__info">
        ${p.marcaNombre ? `<span class="hv-cart__brand">${escapeHtml(p.marcaNombre)}</span>` : ""}
        <button class="hv-cart__name" type="button" data-action="ver-producto" data-producto-id="${escapeHtml(p.id)}">${escapeHtml(p.nombre)}</button>
        <span class="hv-cart__unit">
          ${p.precioAntes > p.precio ? `<s><span class="hv-sr-only">Antes: </span>${priceText(p.precioAntes)}</s>` : ""}${priceText(p.precio)} c/u
        </span>
      </div>
      <div class="hv-cart__side">
        <div class="hv-qty" role="group" aria-label="Cantidad de ${escapeHtml(p.nombre)}">
          <button class="hv-qty__btn" type="button" data-cantidad="-1" data-id="${escapeHtml(p.id)}"
                  aria-label="Quitar una unidad" ${cantidad <= 1 ? "disabled" : ""}>−</button>
          <span class="hv-qty__num" aria-live="polite">${cantidad}</span>
          <button class="hv-qty__btn" type="button" data-cantidad="1" data-id="${escapeHtml(p.id)}"
                  aria-label="Agregar una unidad" ${cantidad >= MAX_UNIDADES ? "disabled" : ""}>+</button>
        </div>
        <strong class="hv-cart__amount">${priceHtml(p.precio * cantidad)}</strong>
        <button class="hv-cart__remove" type="button" data-quitar-id="${escapeHtml(p.id)}">Eliminar</button>
      </div>
    </li>`;

  function dibujarCarrito() {
    document.title = "Carrito | HOMEVERDE";
    if (!catalogo) {
      enCarrito("lista").innerHTML = '<li class="hv-catalogo__cargando" style="aspect-ratio:auto;height:124px"></li>'.repeat(2);
      return;
    }
    const lineas = lineasCarrito();
    enCarrito("contenido").hidden = !lineas.length;
    enCarrito("vacio").hidden = lineas.length > 0;
    if (!lineas.length) return;

    enCarrito("lista").innerHTML = lineas.map(filaCarrito).join("");
    const unidades = lineas.reduce((suma, l) => suma + l.cantidad, 0);
    enCarrito("unidades").textContent = `${unidades} ${unidades === 1 ? "unidad" : "unidades"}`;
    enCarrito("total").innerHTML = priceHtml(totalCarrito(lineas));
  }

  // − / + y Eliminar (el foco vuelve al mismo botón después de volver a dibujar)
  vistaCarrito.addEventListener("click", (event) => {
    const btnCantidad = event.target.closest("[data-cantidad]");
    const btnQuitar = event.target.closest("[data-quitar-id]");
    if (btnCantidad) {
      const { id, cantidad } = btnCantidad.dataset;
      cambiarCantidad(id, Number(cantidad));
      dibujarCarrito();
      const mismo = vistaCarrito.querySelector(`[data-id="${CSS.escape(id)}"][data-cantidad="${cantidad}"]`);
      (mismo && !mismo.disabled ? mismo : vistaCarrito.querySelector(`[data-id="${CSS.escape(id)}"]:not(:disabled)`))
        ?.focus({ preventScroll: true });
    }
    if (btnQuitar) {
      quitarDelCarrito(btnQuitar.dataset.quitarId);
      dibujarCarrito();
      vistaCarrito.querySelector(".hv-cart__remove, .hv-catalogo__empty-btn")?.focus({ preventScroll: true });
    }
  });


  /* ---------- 20. Nota de venta: pedido, PDF y WhatsApp ----------
     Paso 2 del pedido (#/nota-venta). Al tocar "Enviar pedido por WhatsApp":
       1) se valida el formulario (nombre, apellido, correo, teléfono y departamento);
       2) se guarda el pedido en Supabase con crear_pedido() → queda "Pendiente de confirmación"
          y devuelve su código (HV-AAAA-0001) con los precios reales de la base de datos;
       3) se descarga el PDF de la nota de venta (su copia);
       4) se abre WhatsApp (número de La Paz o del interior, según el departamento)
          con el resumen escrito del pedido;
       5) se vacía el carrito y se muestra "¡Pedido enviado!" (#/pedido-enviado).
     Los datos del cliente se recuerdan en este navegador para el próximo pedido.
     Más adelante (paso 3): pedir iniciar sesión o entrar como invitado antes de este paso.
     A) Formulario y detalle   B) Validación   C) Envío   D) WhatsApp   E) PDF   F) Pedido enviado */

  const vistaNota = document.getElementById("hv-nota");
  const formNota = vistaNota.querySelector('[data-nota="form"]');
  const enNota = (nombre) => vistaNota.querySelector(`[data-nota="${nombre}"]`);
  const CLAVE_CLIENTE = "hv-cliente";
  const CLAVE_ULTIMO_PEDIDO = "hv-ultimo-pedido";
  const CAMPOS = ["nombre", "apellido", "correo", "celular", "departamento"];

  /* --- A) Formulario y detalle --- */
  function dibujarNota() {
    document.title = "Nota de venta | HOMEVERDE";
    if (!catalogo) return; // K vuelve a llamar cuando llegan los datos
    const lineas = lineasCarrito();
    // Sin productos no hay nota de venta: vuelve al carrito
    if (!lineas.length) {
      navegar("#/carrito", { reemplazar: true });
      return;
    }
    // Sin sesión ni modo invitado tampoco (sección 21, H): vuelve al carrito y pide entrar
    if (!puedePedir()) {
      navegar("#/carrito", { reemplazar: true });
      pedirAcceso();
      return;
    }

    enNota("items").innerHTML = lineas.map(({ producto: p, cantidad }) => `
      <li class="hv-resumen__item"><span>${cantidad}× ${escapeHtml(p.nombre)}</span>
        <strong>${priceText(p.precio * cantidad)}</strong></li>`).join("");
    enNota("total").innerHTML = priceHtml(totalCarrito(lineas));
    enNota("error").hidden = true;

    // Con sesión: los datos de su cuenta (sección 21). Invitado: los de su pedido anterior
    // en este navegador (solo en los campos vacíos).
    const cuenta = datosDeCuenta();
    let guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(CLAVE_CLIENTE) || "{}"); } catch { /* nada */ }
    ["nombre", "apellido", "correo", "celular"].forEach((campo) => {
      const input = formNota.elements[campo];
      if (cuenta?.[campo]) input.value = cuenta[campo];
      else if (!input.value && guardado[campo]) input.value = guardado[campo];
    });
    // Departamento: siempre el del selector "Ingresa tu ubicación"
    const dep = leerDepartamento();
    if (dep) formNota.elements.departamento.value = dep;
  }

  // Cambiar el departamento aquí también lo cambia en el panel superior
  formNota.elements.departamento.addEventListener("change", (event) => {
    if (event.target.value) marcarDepartamento(event.target.value);
  });

  /* --- B) Validación (las mismas reglas que revisa la base de datos) --- */
  const REGLAS = {
    nombre: (v) => (v ? "" : "Escribe tu nombre."),
    apellido: (v) => (v ? "" : "Escribe tu apellido."),
    correo: (v) => (!v ? "Escribe tu correo." : /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? "" : "Revisa tu correo (ej. nombre@gmail.com)."),
    celular: (v) => (!v ? "Escribe tu teléfono o WhatsApp." : /^[0-9+ ]{7,16}$/.test(v) ? "" : "Solo números (ej. 71234567)."),
    departamento: (v) => (v ? "" : "Elige tu departamento."),
  };

  function validarCampo(campo) {
    const input = formNota.elements[campo];
    const error = REGLAS[campo](input.value.trim());
    input.setAttribute("aria-invalid", String(Boolean(error)));
    input.closest(".hv-campo").querySelector(".hv-campo__error").textContent = error;
    return !error;
  }

  // Al salir de un campo con error, se vuelve a revisar mientras se corrige
  formNota.addEventListener("input", (event) => {
    const campo = event.target.name;
    if (REGLAS[campo] && event.target.getAttribute("aria-invalid") === "true") validarCampo(campo);
  });

  /* --- C) Envío --- */
  // Llama a una función de Supabase con datos; si falla, devuelve el mensaje de la base de datos
  // (con sesión va el pase del cliente: así el pedido queda en su cuenta, sección 21)
  async function llamarFuncion(nombre, datos) {
    const pedir = async () => fetch(`${SUPABASE_URL}/rest/v1/rpc/${nombre}`, {
      method: "POST",
      headers: await cabecerasSesion(),
      body: JSON.stringify(datos),
    });
    let res = await pedir();
    // Pase de sesión rechazado: se cierra la sesión y el pedido se envía como invitado
    if (res.status === 401 && sesion) {
      olvidarSesion();
      pintarBotonCuenta();
      res = await pedir();
    }
    const cuerpo = await res.json().catch(() => null);
    if (!res.ok) throw new Error(cuerpo?.message || "No se pudo enviar el pedido. Inténtalo de nuevo.");
    return cuerpo;
  }

  let enviando = false;

  formNota.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (enviando) return;

    const validos = CAMPOS.map(validarCampo);
    if (validos.includes(false)) {
      formNota.elements[CAMPOS[validos.indexOf(false)]].focus();
      return;
    }
    const lineas = lineasCarrito();
    if (!lineas.length) return navegar("#/carrito", { reemplazar: true });

    const datos = Object.fromEntries(CAMPOS.map((c) => [c, formNota.elements[c].value.trim()]));
    const numero = numeroWhatsApp(datos.departamento);

    // La ventana de WhatsApp se abre YA (en el mismo toque): si se abriera después de esperar
    // a la base de datos, el navegador la bloquearía. Luego se le pone la dirección.
    const ventana = numero ? window.open("", "_blank") : null;
    ventana?.document.write("<p style='font:16px sans-serif;padding:24px'>Abriendo WhatsApp…</p>");

    enviando = true;
    const boton = enNota("enviar");
    boton.disabled = true;
    enNota("texto-boton").textContent = "Enviando pedido…";
    enNota("error").hidden = true;

    try {
      const pedido = await llamarFuncion("crear_pedido", {
        p_nombre: datos.nombre, p_apellido: datos.apellido, p_correo: datos.correo,
        p_celular: datos.celular, p_departamento: datos.departamento,
        p_items: lineas.map((l) => ({ producto_id: l.producto.id, cantidad: l.cantidad })),
      });

      // Recordar al cliente y el pedido; vaciar el carrito
      try {
        localStorage.setItem(CLAVE_CLIENTE, JSON.stringify(
          { nombre: datos.nombre, apellido: datos.apellido, correo: datos.correo, celular: datos.celular }));
        sessionStorage.setItem(CLAVE_ULTIMO_PEDIDO, JSON.stringify(pedido));
      } catch { /* sin almacenamiento */ }
      guardarCarrito([]);

      const enlace = enlaceWhatsApp(pedido);
      if (ventana && enlace) ventana.location.href = enlace;
      else ventana?.close();
      descargarNotaPdf(pedido); // no se espera: la página de confirmación aparece enseguida
      navegar("#/pedido-enviado", { reemplazar: true });
    } catch (error) {
      ventana?.close();
      enNota("error").textContent = error.message || "No se pudo enviar el pedido. Revisa tu conexión e inténtalo de nuevo.";
      enNota("error").hidden = false;
    } finally {
      enviando = false;
      boton.disabled = false;
      enNota("texto-boton").textContent = "Enviar pedido por WhatsApp";
    }
  });

  /* --- D) WhatsApp ---
     Número según el departamento: La Paz → número de La Paz; los otros 8 → número del interior.
     Se escriben en el panel (Configuración). Si el número tiene 8 cifras se le agrega 591 (Bolivia). */
  function numeroWhatsApp(departamento) {
    const w = catalogo?.whatsapp || {};
    let numero = String((departamento === "La Paz" ? w.lapaz : w.interior) || "").replace(/\D/g, "");
    if (numero.length === 8) numero = `591${numero}`;
    return numero;
  }

  // Mensaje escrito con el resumen del pedido (WhatsApp no permite adjuntar el PDF desde la web)
  function enlaceWhatsApp(pedido) {
    const numero = numeroWhatsApp(pedido.departamento);
    if (!numero) return "";
    const lineas = (pedido.items || []).map((i) => `• ${i.cantidad} × ${i.producto} — ${priceText(i.subtotal)}`);
    const texto = [
      `Hola, soy ${pedido.nombre} ${pedido.apellido}. Quiero hacer este pedido en HOMEVERDE:`,
      "",
      `*Pedido ${pedido.codigo}*`,
      ...lineas,
      "",
      `*Total: ${priceText(pedido.total)}*`,
      `Departamento: ${pedido.departamento}`,
      `Teléfono: ${pedido.celular}`,
    ].join("\n");
    return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  }

  /* --- E) PDF de la nota de venta ---
     Se arma en el navegador con jsPDF (assets/vendor/jspdf.umd.min.js, licencia MIT),
     que se carga solo la primera vez que hace falta. Diseño: encabezado verde con el logo,
     código del pedido, datos del cliente, tabla de productos, total y condiciones. Sin SKU. */
  let cargaJsPdf = null;
  const cargarJsPdf = () => {
    if (window.jspdf) return Promise.resolve(window.jspdf);
    cargaJsPdf ||= new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "assets/vendor/jspdf.umd.min.js";
      script.onload = () => resolve(window.jspdf);
      script.onerror = () => { cargaJsPdf = null; reject(new Error("No se pudo cargar el generador de PDF")); };
      document.head.appendChild(script);
    });
    return cargaJsPdf;
  };

  // Logo listo para el PDF: se dibuja sobre el verde del encabezado y se guarda como JPG
  // pequeño (así el PDF pesa unos pocos KB en lugar de cientos).
  const logoParaPdf = (src, fondo) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const lienzo = document.createElement("canvas");
      lienzo.width = 520;
      lienzo.height = Math.round(520 * img.naturalHeight / img.naturalWidth);
      const ctx = lienzo.getContext("2d");
      ctx.fillStyle = fondo;
      ctx.fillRect(0, 0, lienzo.width, lienzo.height);
      ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
      resolve(lienzo.toDataURL("image/jpeg", 0.92));
    };
    img.onerror = reject;
    img.src = src;
  });

  const fechaLaPaz = (fecha) => new Date(fecha).toLocaleString("es-BO", {
    timeZone: "America/La_Paz", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });

  async function descargarNotaPdf(pedido) {
    try {
      const { jsPDF } = await cargarJsPdf();
      const logo = await logoParaPdf("assets/logo-blanco.png", "#143A29").catch(() => null);
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const ANCHO = 210, M = 16;                  // ancho de la hoja y margen
      const VERDE = [20, 58, 41], GRIS = [85, 85, 85], CLARO = [242, 244, 243], ORO = [255, 194, 14];
      const texto = (t, x, y, { tam = 9, negrita = false, color = [34, 34, 34], alinear = "left" } = {}) => {
        doc.setFont("helvetica", negrita ? "bold" : "normal");
        doc.setFontSize(tam);
        doc.setTextColor(...color);
        doc.text(String(t), x, y, { align: alinear });
      };

      // 1. Encabezado verde: logo a la izquierda; tipo de documento y código a la derecha
      doc.setFillColor(...VERDE);
      doc.rect(0, 0, ANCHO, 38, "F");
      if (logo) doc.addImage(logo, "JPEG", M, 12, 52, 52 * 148 / 800);
      texto("Bolivia", M, 30, { tam: 8, color: [214, 224, 218] });
      texto("DOCUMENTO COMERCIAL", ANCHO - M, 14, { tam: 7.5, color: [190, 210, 200], alinear: "right" });
      texto("NOTA DE VENTA", ANCHO - M, 22, { tam: 15, negrita: true, color: [255, 255, 255], alinear: "right" });
      texto(`Nº ${pedido.codigo}`, ANCHO - M, 29, { tam: 10, negrita: true, color: ORO, alinear: "right" });

      // 2. Franja: aviso legal y fecha
      doc.setFillColor(...CLARO);
      doc.rect(0, 38, ANCHO, 10, "F");
      texto("SOLICITUD COMERCIAL - NO ES FACTURA NI RECIBO DE PAGO", M, 44.3, { tam: 7.5, negrita: true });
      texto(`Fecha de emisión: ${fechaLaPaz(pedido.fecha)}`, ANCHO - M, 44.3, { tam: 7.5, color: GRIS, alinear: "right" });

      // 3. Datos del cliente y estado
      let y = 58;
      texto("DATOS DEL CLIENTE", M, y, { tam: 7.5, negrita: true, color: GRIS });
      texto("ENTREGA Y ESTADO", 118, y, { tam: 7.5, negrita: true, color: GRIS });
      texto(`${pedido.nombre} ${pedido.apellido}`, M, y + 7, { tam: 11, negrita: true });
      texto("Entrega: A coordinar por WhatsApp", 118, y + 7, { tam: 9, negrita: true });
      texto(`Correo: ${pedido.correo}`, M, y + 13, { color: GRIS });
      texto("Estado actual: Pendiente de confirmación", 118, y + 13, { color: GRIS });
      texto(`Teléfono / WhatsApp: ${pedido.celular}`, M, y + 18.5, { color: GRIS });
      texto(`Departamento: ${pedido.departamento}`, M, y + 24, { color: GRIS });
      doc.setDrawColor(224, 228, 226);
      doc.line(M, y + 30, ANCHO - M, y + 30);

      // 4. Tabla de productos (pasa a otra hoja si no entra)
      const COL = { producto: M + 3, cant: 128, unit: 160, importe: ANCHO - M - 3 };
      const cabecera = (yy) => {
        doc.setFillColor(...CLARO);
        doc.rect(M, yy, ANCHO - 2 * M, 9, "F");
        texto("Producto", COL.producto, yy + 6, { tam: 8.5, negrita: true });
        texto("Cant.", COL.cant, yy + 6, { tam: 8.5, negrita: true, alinear: "center" });
        texto("Precio unit.", COL.unit, yy + 6, { tam: 8.5, negrita: true, alinear: "right" });
        texto("Importe", COL.importe, yy + 6, { tam: 8.5, negrita: true, alinear: "right" });
        return yy + 9;
      };
      y = cabecera(y + 36);
      (pedido.items || []).forEach((item) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        const nombre = doc.splitTextToSize(item.producto, 98);
        const alto = Math.max(10, nombre.length * 4.2 + 5);
        if (y + alto > 240) { doc.addPage(); y = cabecera(20); }
        texto(nombre, COL.producto, y + 6.2, { tam: 9 });
        texto(item.cantidad, COL.cant, y + 6.2, { tam: 9, alinear: "center" });
        texto(priceText(item.precio), COL.unit, y + 6.2, { tam: 9, alinear: "right" });
        texto(priceText(item.subtotal), COL.importe, y + 6.2, { tam: 9, negrita: true, alinear: "right" });
        y += alto;
        doc.setDrawColor(234, 236, 235);
        doc.line(M, y, ANCHO - M, y);
      });

      // 5. Totales (recuadro a la derecha)
      if (y + 30 > 250) { doc.addPage(); y = 20; }
      y += 8;
      doc.setDrawColor(224, 228, 226);
      doc.setFillColor(250, 250, 248);
      doc.roundedRect(112, y, ANCHO - M - 112, 24, 2, 2, "FD");
      texto("Costo de envío", 117, y + 7, { color: GRIS });
      texto("A coordinar por WhatsApp", ANCHO - M - 5, y + 7, { tam: 8.5, color: GRIS, alinear: "right" });
      doc.line(117, y + 11.5, ANCHO - M - 5, y + 11.5);
      texto("Total productos", 117, y + 18.5, { tam: 9.5, negrita: true });
      texto(priceText(pedido.total), ANCHO - M - 5, y + 19, { tam: 13, negrita: true, color: VERDE, alinear: "right" });

      // 6. Condiciones al pie de la hoja
      const yPie = 262;
      doc.setDrawColor(224, 228, 226);
      doc.line(M, yPie - 6, ANCHO - M, yPie - 6);
      texto("Condiciones de esta nota de venta:", M, yPie, { tam: 8, negrita: true });
      [
        "• Este documento es una solicitud comercial: no acredita un pago realizado ni es una factura.",
        "• La disponibilidad, el plazo y costo de entrega y la forma de pago los confirma el equipo de HOMEVERDE por WhatsApp.",
        "• Copia digital generada automáticamente para el cliente.",
      ].forEach((linea, i) => texto(linea, M, yPie + 5 + i * 4.5, { tam: 7.5, color: GRIS }));

      doc.save(`Nota-de-venta-${pedido.codigo}.pdf`);
    } catch (error) {
      console.warn("HOMEVERDE: no se pudo generar el PDF.", error);
    }
  }

  /* --- F) Pedido enviado (#/pedido-enviado) --- */
  const vistaListo = document.getElementById("hv-pedido-listo");
  const enListo = (nombre) => vistaListo.querySelector(`[data-listo="${nombre}"]`);
  const ultimoPedido = () => {
    try { return JSON.parse(sessionStorage.getItem(CLAVE_ULTIMO_PEDIDO) || "null"); } catch { return null; }
  };

  function dibujarListo() {
    document.title = "Pedido enviado | HOMEVERDE";
    const pedido = ultimoPedido();
    // Sin pedido reciente (por ejemplo, alguien abrió el enlace directo): a la portada
    if (!pedido) {
      navegar("", { reemplazar: true });
      return;
    }
    enListo("codigo").textContent = pedido.codigo;
    // Sin número de WhatsApp configurado no se muestra el botón (catálogo aún sin cargar: se muestra)
    enListo("whatsapp").hidden = Boolean(catalogo) && !enlaceWhatsApp(pedido);
  }

  vistaListo.addEventListener("click", (event) => {
    const pedido = ultimoPedido();
    if (!pedido) return;
    if (event.target.closest('[data-listo="pdf"]')) descargarNotaPdf(pedido);
    if (event.target.closest('[data-listo="whatsapp"]')) {
      const enlace = enlaceWhatsApp(pedido);
      if (enlace) window.open(enlace, "_blank", "noopener");
    }
  });


  /* ---------- 21. Sesión: Google, invitado y datos del cliente ----------
     Se entra sin contraseñas, con "Continuar con Google" (Supabase Auth). El código de
     6 dígitos por correo llega cuando la tienda tenga su dominio propio.
     · Ya tengo cuenta / Crear cuenta: los dos van a Google. La primera vez se piden
       nombre, apellido, teléfono y departamento (tabla clientes).
     · Ingresar como invitado: solo pide el departamento; se recuerda en este navegador.
     · Regla del pedido: cualquiera navega y llena el carrito, pero para pasar a la nota
       de venta hay que entrar o elegir "invitado" (H).
     · Trabajadores (tabla personal): entran igual y ven el botón "Panel" (panel.html, paso 5).
     A) Estado guardado   B) Llamadas con el pase del cliente   C) Ir a Google
     D) Vuelta de Google  E) Cuenta y datos del cliente          F) Ventana de acceso
     G) Botón del panel   H) Regla del pedido */

  /* --- A) Estado guardado en este navegador --- */
  const CLAVE_SESION = "hv-sesion";     // pase de Supabase (se renueva solo)
  const CLAVE_INVITADO = "hv-invitado"; // "1" si eligió entrar como invitado
  const CLAVE_GOOGLE = "hv-google";     // (sessionStorage) clave de un solo uso y adónde volver

  const leerJson = (almacen, clave) => {
    try { return JSON.parse(almacen.getItem(clave) || "null"); } catch { return null; }
  };
  const guardarJson = (almacen, clave, valor) => {
    try {
      if (valor == null) almacen.removeItem(clave);
      else almacen.setItem(clave, JSON.stringify(valor));
    } catch { /* navegador sin almacenamiento */ }
  };

  let sesion = leerJson(localStorage, CLAVE_SESION); // { access_token, refresh_token, expires_at, user }
  let perfil = null;     // fila de "clientes" (null: todavía no completó sus datos)
  let cargo = null;      // superadmin / inventario / pedidos si es trabajador (paso 5)
  let esInvitado = leerJson(localStorage, CLAVE_INVITADO) === 1;
  let pendiente = null;  // "nota": al terminar de entrar, sigue a la nota de venta

  function guardarSesion(datos) {
    sesion = {
      access_token: datos.access_token,
      refresh_token: datos.refresh_token,
      expires_at: datos.expires_at || Math.floor(Date.now() / 1000) + (datos.expires_in || 3600),
      user: datos.user || sesion?.user,
    };
    guardarJson(localStorage, CLAVE_SESION, sesion);
  }

  function olvidarSesion() {
    sesion = null;
    perfil = null;
    cargo = null;
    guardarJson(localStorage, CLAVE_SESION, null);
  }

  /* --- B) Llamadas con el pase del cliente ---
     El pase dura 1 hora; 1 minuto antes de vencer se pide otro con refresh_token. */
  const AUTH_URL = `${SUPABASE_URL}/auth/v1`;
  let renovando = null;

  async function pedirAuth(ruta, cuerpo) {
    const res = await fetch(`${AUTH_URL}/${ruta}`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    const datos = await res.json().catch(() => null);
    if (!res.ok) {
      const error = new Error(datos?.msg || datos?.error_description || "No se pudo iniciar sesión.");
      error.estado = res.status;
      throw error;
    }
    return datos;
  }

  async function paseVigente() {
    if (!sesion) return null;
    if (sesion.expires_at - 60 > Date.now() / 1000) return sesion.access_token;
    renovando ??= pedirAuth("token?grant_type=refresh_token", { refresh_token: sesion.refresh_token })
      .then((datos) => { guardarSesion(datos); return sesion.access_token; })
      .catch((error) => {
        // El pase ya no sirve (cerró sesión en otro lado): se sale sin avisar.
        // Sin internet se sigue con el pase actual.
        if (error.estado >= 400 && error.estado < 500) { olvidarSesion(); pintarBotonCuenta(); }
        return sesion?.access_token || null;
      })
      .finally(() => { renovando = null; });
    return renovando;
  }

  // Cabeceras para Supabase: con sesión, el pase del cliente (las reglas RLS lo reconocen)
  async function cabecerasSesion() {
    const pase = await paseVigente();
    return {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json",
      ...(pase ? { Authorization: `Bearer ${pase}` } : {}),
    };
  }

  // Tablas y funciones de Supabase con la sesión del cliente. Devuelve la respuesta o null.
  async function conSesion(ruta, { metodo = "GET", cuerpo, prefer } = {}) {
    const cabeceras = await cabecerasSesion();
    if (prefer) cabeceras.Prefer = prefer;
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
    // Pase rechazado (cuenta borrada o sesión cerrada en otro lado): se sale sin avisar
    if (res.status === 401 && cabeceras.Authorization) { olvidarSesion(); pintarBotonCuenta(); }
    const texto = await res.text();
    const datos = texto ? JSON.parse(texto) : null;
    if (!res.ok) throw new Error(datos?.message || "No se pudo guardar. Revisa tu conexión.");
    return datos;
  }

  /* --- C) Ir a Google ---
     Se usa el método PKCE: una clave al azar queda en esta pestaña y Supabase solo
     entrega la sesión a quien la presente al volver (D). */
  const base64url = (bytes) => btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  async function entrarConGoogle() {
    enAcceso("error").hidden = true;
    try {
      const verificador = base64url(crypto.getRandomValues(new Uint8Array(48)));
      const huella = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verificador));
      guardarJson(sessionStorage, CLAVE_GOOGLE, { verificador, volver: location.hash, pendiente });
      const params = new URLSearchParams({
        provider: "google",
        redirect_to: `${location.origin}${location.pathname}`,
        code_challenge: base64url(new Uint8Array(huella)),
        code_challenge_method: "s256",
      });
      location.assign(`${AUTH_URL}/authorize?${params}`);
    } catch {
      mostrarErrorAcceso("Este navegador no permite iniciar sesión. Prueba con Chrome o entra como invitado.");
    }
  }

  /* --- D) Vuelta de Google ---
     Google devuelve a la tienda con ?code=… Se cambia ese código por la sesión, se limpia
     la dirección (vuelve a la vista donde estaba) y se pasa la bienvenida sola.
     Devuelve true si esta carga de página es una vuelta de Google. */
  function recibirVueltaDeGoogle() {
    const consulta = new URLSearchParams(location.search);
    const codigo = consulta.get("code");
    const fallo = consulta.get("error_description") || consulta.get("error");
    if (!codigo && !fallo) return false;

    const viaje = leerJson(sessionStorage, CLAVE_GOOGLE) || {};
    guardarJson(sessionStorage, CLAVE_GOOGLE, null);
    ["code", "error", "error_code", "error_description"].forEach((p) => consulta.delete(p));
    const resto = consulta.toString();
    history.replaceState(null, "", `${location.pathname}${resto ? `?${resto}` : ""}${viaje.volver || ""}`);
    pendiente = viaje.pendiente || null;

    // Vuelve "dentro" de la tienda: sin repetir la bienvenida
    startBtn.click();

    (async () => {
      if (fallo || !viaje.verificador) {
        abrirAcceso({ error: "No se pudo entrar con Google. Inténtalo de nuevo." });
        return;
      }
      try {
        guardarSesion(await pedirAuth("token?grant_type=pkce", { auth_code: codigo, code_verifier: viaje.verificador }));
        salirDeInvitado();
        await cargarCuenta({ recienEntro: true });
      } catch {
        abrirAcceso({ error: "No se pudo entrar con Google. Inténtalo de nuevo." });
      }
    })();
    return true;
  }

  /* --- E) Cuenta y datos del cliente --- */
  const correoDeSesion = () => sesion?.user?.email || "";

  // Nombre y apellido que da Google, para no hacerlos escribir de nuevo
  function nombreDeGoogle() {
    const meta = sesion?.user?.user_metadata || {};
    const completo = (meta.full_name || meta.name || "").trim().split(/\s+/);
    return {
      nombre: meta.given_name || completo[0] || "",
      apellido: meta.family_name || completo.slice(1).join(" ") || "",
    };
  }

  // Datos para la nota de venta (sección 20): los de su cuenta, si entró con Google
  function datosDeCuenta() {
    if (!sesion) return null;
    if (perfil) return perfil;
    return { ...nombreDeGoogle(), correo: correoDeSesion() };
  }

  // Lee sus datos (clientes) y si es trabajador. recienEntro: decide qué sigue.
  async function cargarCuenta({ recienEntro = false } = {}) {
    if (!sesion) {
      pintarBotonCuenta();
      return;
    }
    try {
      const [filas, rol] = await Promise.all([
        conSesion(`clientes?select=nombre,apellido,correo,celular,departamento&user_id=eq.${sesion.user.id}`),
        conSesion("rpc/rol_actual", { metodo: "POST", cuerpo: {} }).catch(() => null),
      ]);
      if (!sesion) return; // el pase venció mientras tanto
      perfil = filas?.[0] || null;
      cargo = rol || null;
    } catch {
      // Sin conexión: se sigue con lo que se sabe
    }
    pintarBotonCuenta();
    if (perfil && !leerDepartamento()) marcarDepartamento(perfil.departamento);
    await sincronizarFavoritos(); // sección 22

    if (!recienEntro) return;
    // Primera vez: completar sus datos (los trabajadores no lo necesitan)
    if (!perfil && !cargo) {
      abrirAcceso({ paso: "perfil" });
      return;
    }
    terminarAcceso(`Hola, ${primerNombre()}. Ya iniciaste sesión.`);
  }

  // Guardar los datos del cliente (primera vez: crear; después: editar)
  const formPerfil = document.querySelector('[data-acceso="perfil"]');
  const CAMPOS_PERFIL = ["nombre", "apellido", "celular", "departamento"];

  function validarPerfil(campo) {
    const input = formPerfil.elements[campo];
    const error = REGLAS[campo](input.value.trim()); // mismas reglas de la nota (sección 20, B)
    input.setAttribute("aria-invalid", String(Boolean(error)));
    input.closest(".hv-campo").querySelector(".hv-campo__error").textContent = error;
    return !error;
  }

  formPerfil.addEventListener("input", (event) => {
    if (event.target.getAttribute("aria-invalid") === "true") validarPerfil(event.target.name);
  });

  formPerfil.addEventListener("submit", async (event) => {
    event.preventDefault();
    const validos = CAMPOS_PERFIL.map(validarPerfil);
    if (validos.includes(false)) {
      formPerfil.elements[CAMPOS_PERFIL[validos.indexOf(false)]].focus();
      return;
    }
    if (!sesion) return abrirAcceso();

    const datos = Object.fromEntries(CAMPOS_PERFIL.map((c) => [c, formPerfil.elements[c].value.trim()]));
    const boton = enAcceso("guardar");
    boton.disabled = true;
    enAcceso("perfil-error").hidden = true;
    try {
      const filas = perfil
        ? await conSesion(`clientes?user_id=eq.${sesion.user.id}`,
            { metodo: "PATCH", cuerpo: datos, prefer: "return=representation" })
        : await conSesion("clientes",
            { metodo: "POST", cuerpo: { ...datos, user_id: sesion.user.id, correo: correoDeSesion() },
              prefer: "return=representation" });
      perfil = filas?.[0] || { ...datos, correo: correoDeSesion() };
      marcarDepartamento(perfil.departamento);
      pintarBotonCuenta();
      terminarAcceso("Tus datos quedaron guardados.");
    } catch {
      enAcceso("perfil-error").textContent = "No se pudieron guardar tus datos. Revisa tu conexión e inténtalo de nuevo.";
      enAcceso("perfil-error").hidden = false;
    } finally {
      boton.disabled = false;
    }
  });

  // Cerrar sesión (o dejar el modo invitado)
  async function salir() {
    if (sesion) {
      const cabeceras = await cabecerasSesion().catch(() => null);
      fetch(`${AUTH_URL}/logout`, { method: "POST", headers: cabeceras || {} }).catch(() => {});
      olvidarSesion();
    }
    salirDeInvitado();
    await sincronizarFavoritos(); // vuelven los favoritos de este navegador
    pintarBotonCuenta();
    cerrarAcceso();
    if (vistaActual === "nota") navegar("#/carrito", { reemplazar: true });
  }

  function salirDeInvitado() {
    esInvitado = false;
    guardarJson(localStorage, CLAVE_INVITADO, null);
  }

  /* --- F) Ventana de acceso --- */
  const acceso = document.getElementById("hv-acceso");
  const enAcceso = (nombre) => acceso.querySelector(`[data-acceso="${nombre}"]`);
  const formInvitado = enAcceso("invitado");

  function mostrarPaso(paso) {
    acceso.querySelectorAll("[data-acceso-paso]").forEach((el) => {
      el.hidden = el.dataset.accesoPaso !== paso;
    });
  }

  function mostrarErrorAcceso(texto) {
    enAcceso("error").textContent = texto;
    enAcceso("error").hidden = !texto;
  }

  const primerNombre = () => perfil?.nombre || nombreDeGoogle().nombre || "bienvenido";

  // paso: "opciones" | "perfil" | "cuenta" (si no se dice, según quién es)
  // motivo "pedido": se abrió al querer pasar a la nota de venta
  function abrirAcceso({ paso, motivo, error } = {}) {
    cerrarMenuFavoritos();
    // Con error de Google se vuelve a las opciones para que pueda intentar otra vez
    paso ??= error ? "opciones" : sesion ? (perfil || cargo ? "cuenta" : "perfil") : esInvitado ? "cuenta" : "opciones";

    if (paso === "opciones") {
      const pedido = motivo === "pedido";
      enAcceso("titulo").textContent = pedido ? "Para hacer tu pedido, elige cómo entrar" : "Bienvenido a HOMEVERDE";
      enAcceso("lead").textContent = pedido
        ? "Tu carrito se mantiene. Entra con tu cuenta o continúa como invitado."
        : "Entra para guardar tus favoritos y ver tus datos en cualquier celular o computadora.";
      formInvitado.elements.departamento.value = leerDepartamento();
      formInvitado.elements.departamento.removeAttribute("aria-invalid");
      formInvitado.querySelector(".hv-campo__error").textContent = "";
      mostrarErrorAcceso(error || "");
    }

    if (paso === "perfil") {
      const base = perfil || { ...nombreDeGoogle(), departamento: leerDepartamento() };
      CAMPOS_PERFIL.forEach((c) => {
        formPerfil.elements[c].value = base[c] || "";
        formPerfil.elements[c].removeAttribute("aria-invalid");
        formPerfil.elements[c].closest(".hv-campo").querySelector(".hv-campo__error").textContent = "";
      });
      enAcceso("perfil-titulo").textContent = perfil ? "Editar mis datos" : "Completa tus datos";
      enAcceso("correo").textContent = correoDeSesion();
      enAcceso("perfil-error").hidden = true;
    }

    if (paso === "cuenta") {
      enAcceso("saludo").textContent = sesion ? `Hola, ${primerNombre()}` : "Estás como invitado";
      enAcceso("detalle").textContent = sesion
        ? [correoDeSesion(), perfil?.departamento].filter(Boolean).join(" · ")
        : `Departamento: ${leerDepartamento() || "sin elegir"}. Tus favoritos se guardan solo en este navegador.`;
      enAcceso("editar").hidden = !sesion;
      acceso.querySelector("[data-solo-invitado]").hidden = Boolean(sesion);
      enAcceso("salir").textContent = sesion ? "Cerrar sesión" : "Salir del modo invitado";
    }

    mostrarPaso(paso);
    if (!acceso.open) acceso.showModal();
    acceso.querySelector(`[data-acceso-paso="${paso}"] :is(input, select, button)`)?.focus();
  }

  function cerrarAcceso() {
    if (acceso.open) acceso.close();
  }

  // Terminó de entrar: si venía del carrito, sigue a la nota de venta
  function terminarAcceso(aviso) {
    cerrarAcceso();
    if (pendiente === "nota") {
      pendiente = null;
      navegar("#/nota-venta");
      return;
    }
    if (aviso) mostrarAviso(aviso, { accion: "ver-favoritos", boton: "Mis favoritos" });
  }

  acceso.addEventListener("click", (event) => {
    // Tocar fuera del cuadro (el fondo oscuro) cierra
    if (event.target === acceso) return cerrarAcceso();
    const el = event.target.closest("[data-acceso]");
    switch (el?.dataset.acceso) {
      case "cerrar": return cerrarAcceso();
      case "google": return entrarConGoogle();
      case "editar": return abrirAcceso({ paso: "perfil" });
      case "salir": return salir();
    }
  });

  // Cerrar sin terminar (✕, Escape o fuera): ya no se sigue a la nota de venta
  acceso.addEventListener("close", () => { pendiente = null; });

  // Ingresar como invitado: el departamento es obligatorio
  formInvitado.addEventListener("submit", (event) => {
    event.preventDefault();
    const select = formInvitado.elements.departamento;
    const error = REGLAS.departamento(select.value);
    select.setAttribute("aria-invalid", String(Boolean(error)));
    formInvitado.querySelector(".hv-campo__error").textContent = error;
    if (error) return select.focus();

    esInvitado = true;
    guardarJson(localStorage, CLAVE_INVITADO, 1);
    marcarDepartamento(select.value); // mismo departamento en el panel superior
    pintarBotonCuenta();
    terminarAcceso("Entraste como invitado.");
  });

  /* --- G) Botón del panel: "Iniciar sesión", el nombre o "Invitado" ---
     Si el correo es de un trabajador, aparece además el botón "Panel" (panel.html). */
  const etiquetaCuenta = home.querySelector('[data-sesion="etiqueta"]');
  const botonPanel = home.querySelector('[data-sesion="panel"]');

  function pintarBotonCuenta() {
    const texto = sesion ? (perfil?.nombre || nombreDeGoogle().nombre || "Mi cuenta")
      : esInvitado ? "Invitado" : "Iniciar sesión";
    etiquetaCuenta.textContent = texto;
    etiquetaCuenta.closest("button").setAttribute("aria-label",
      sesion || esInvitado ? `Mi cuenta: ${texto}` : "Iniciar sesión");
    // Botón "Panel" (paso 5): solo si el correo es de un trabajador (tabla personal)
    const esTrabajador = Boolean(sesion && cargo);
    botonPanel.hidden = !esTrabajador;
    enAcceso("panel").hidden = !esTrabajador;
  }
  pintarBotonCuenta();

  /* --- H) Regla del pedido --- */
  const puedePedir = () => Boolean(sesion || esInvitado);

  function pedirAcceso() {
    pendiente = "nota";
    abrirAcceso({ paso: "opciones", motivo: "pedido" });
  }


  /* ---------- 22. Favoritos ----------
     El corazón de cada producto (Diseños A, B y C, catálogo y detalle) abre un menú
     para guardarlo en "Para mi hogar" y/o "Futuros regalos".
     · Con sesión: se guardan en la base de datos (tabla favoritos) y se ven en cualquier
       celular o computadora. Al entrar, los guardados antes en este navegador se suben.
     · Sin sesión (invitado o visitante): solo en este navegador (localStorage "hv-favoritos").
     A) Listas   B) Guardar y quitar   C) Corazones llenos   D) Menú del corazón   E) Vista #/favoritos */

  /* --- A) Listas --- */
  const CLAVE_FAVORITOS = "hv-favoritos";
  const LISTAS = { hogar: "Para mi hogar", regalos: "Futuros regalos" };

  function favoritosLocales() {
    const datos = leerJson(localStorage, CLAVE_FAVORITOS) || {};
    return Object.fromEntries(Object.keys(LISTAS).map((l) => [l, new Set((datos[l] || []).map(String))]));
  }

  let favoritos = favoritosLocales(); // { hogar: Set(ids), regalos: Set(ids) }

  const guardarLocales = () => guardarJson(localStorage, CLAVE_FAVORITOS,
    Object.fromEntries(Object.keys(LISTAS).map((l) => [l, [...favoritos[l]]])));

  // Carga las listas que corresponden: las de la cuenta (con sesión) o las del navegador
  async function sincronizarFavoritos() {
    if (sesion) {
      try {
        // Los guardados sin sesión en este navegador pasan a la cuenta
        const locales = favoritosLocales();
        const subir = Object.entries(locales).flatMap(([lista, ids]) =>
          [...ids].map((id) => ({ producto_id: Number(id), lista })));
        if (subir.length) {
          await conSesion("favoritos", { metodo: "POST", cuerpo: subir,
            prefer: "resolution=ignore-duplicates,return=minimal" })
            .catch(() => Promise.all(subir.map((fila) => conSesion("favoritos",
              { metodo: "POST", cuerpo: fila, prefer: "resolution=ignore-duplicates,return=minimal" })
              .catch(() => null))));
          guardarJson(localStorage, CLAVE_FAVORITOS, null);
        }
        const filas = await conSesion("favoritos?select=producto_id,lista");
        favoritos = Object.fromEntries(Object.keys(LISTAS).map((l) => [l, new Set()]));
        (filas || []).forEach((f) => favoritos[f.lista]?.add(String(f.producto_id)));
      } catch {
        // Sin conexión: se quedan las listas que había
      }
    } else {
      favoritos = favoritosLocales();
    }
    actualizarCorazones();
    if (vistaActual === "favoritos") dibujarFavoritos();
  }

  /* --- B) Guardar y quitar --- */
  async function alternarFavorito(id, lista) {
    id = String(id);
    const ids = favoritos[lista];
    const quitar = ids.has(id);
    quitar ? ids.delete(id) : ids.add(id); // se ve al instante; si la base falla, se deshace
    actualizarCorazones();
    if (vistaActual === "favoritos") dibujarFavoritos();

    try {
      if (!sesion) guardarLocales();
      else if (quitar) {
        await conSesion(`favoritos?producto_id=eq.${encodeURIComponent(id)}&lista=eq.${lista}`, { metodo: "DELETE" });
      } else {
        await conSesion("favoritos", { metodo: "POST", cuerpo: { producto_id: Number(id), lista },
          prefer: "resolution=ignore-duplicates,return=minimal" });
      }
      mostrarAviso(quitar ? `Quitado de "${LISTAS[lista]}"` : `Guardado en "${LISTAS[lista]}"`,
        { accion: "ver-favoritos", boton: "Ver favoritos" });
    } catch {
      quitar ? ids.add(id) : ids.delete(id);
      actualizarCorazones();
      if (vistaActual === "favoritos") dibujarFavoritos();
      mostrarAviso("No se pudo guardar. Revisa tu conexión.", { accion: "ver-favoritos", boton: "Ver favoritos" });
    }
  }

  /* --- C) Corazones llenos en los productos guardados (en cualquier lista) --- */
  function actualizarCorazones() {
    home.querySelectorAll('[data-action="favorito"]').forEach((btn) => {
      const id = String(btn.dataset.productoId);
      btn.classList.toggle("is-fav", Object.values(favoritos).some((ids) => ids.has(id)));
    });
  }

  /* --- D) Menú del corazón ---
     En computadora aparece junto al corazón; en celular sube desde abajo (style.css, 9.22).
     Si el corazón está en la ventana de detalle, el menú se mueve dentro de ella
     (si no, quedaría tapado por la ventana). */
  const menuFav = home.querySelector('[data-favmenu="menu"]');
  const lugarMenuFav = menuFav.parentElement;
  let corazonActivo = null;
  let vigiaCorazon = null; // revisa si el corazón se movió (carrusel girando)

  function abrirMenuFavoritos(boton) {
    if (corazonActivo === boton && !menuFav.hidden) return cerrarMenuFavoritos();
    cerrarMenuFavoritos();
    corazonActivo = boton;
    (boton.closest("dialog") || lugarMenuFav).append(menuFav);

    const id = String(boton.dataset.productoId);
    menuFav.dataset.productoId = id;
    menuFav.querySelectorAll("[data-lista]").forEach((op) => {
      op.setAttribute("aria-pressed", String(favoritos[op.dataset.lista].has(id)));
    });
    menuFav.hidden = false;
    boton.setAttribute("aria-expanded", "true");
    // Mientras el menú está abierto, los carruseles no giran (para elegir con calma).
    document.documentElement.setAttribute("data-favmenu-abierto", "");

    // Posición junto al corazón (por debajo; si no entra, por encima)
    const r = boton.getBoundingClientRect();
    const ancho = menuFav.offsetWidth;
    const alto = menuFav.offsetHeight;
    const x = Math.min(Math.max(8, r.right - ancho), window.innerWidth - ancho - 8);
    const y = r.bottom + 8 + alto > window.innerHeight ? Math.max(8, r.top - alto - 8) : r.bottom + 8;
    menuFav.style.setProperty("--favmenu-x", `${x}px`);
    menuFav.style.setProperty("--favmenu-y", `${y}px`);
    menuFav.querySelector("[data-lista]").focus({ preventScroll: true });

    // En PC: si el corazón se va de su lugar (p. ej. alguien arrastra el carrusel), el menú se cierra
    // (si no, quedaría flotando sobre otro producto).
    // Se toleran 30 px: al sacar el mouse de la tarjeta, esta baja 4 px y el corazón
    // se achica (efecto hover); eso NO es un giro del carrusel y no debe cerrar el menú.
    clearInterval(vigiaCorazon);
    vigiaCorazon = setInterval(() => {
      const ahora = boton.getBoundingClientRect();
      if (!menuAbajo.matches && (Math.abs(ahora.left - r.left) > 30 || Math.abs(ahora.top - r.top) > 30)) {
        cerrarMenuFavoritos();
      }
    }, 250);
  }

  function cerrarMenuFavoritos({ devolverFoco = false } = {}) {
    clearInterval(vigiaCorazon);
    if (menuFav.hidden) return;
    menuFav.hidden = true;
    corazonActivo?.setAttribute("aria-expanded", "false");
    document.documentElement.removeAttribute("data-favmenu-abierto");
    document.dispatchEvent(new Event("hv:favmenu-cerrado")); // los carruseles vuelven a girar
    if (devolverFoco) corazonActivo?.focus({ preventScroll: true });
    corazonActivo = null;
  }

  menuFav.addEventListener("click", (event) => {
    event.stopPropagation();
    const opcion = event.target.closest("[data-lista]");
    if (opcion) {
      alternarFavorito(menuFav.dataset.productoId, opcion.dataset.lista);
      cerrarMenuFavoritos({ devolverFoco: true });
      return;
    }
    if (event.target.closest('[data-action="ver-favoritos"]')) {
      cerrarMenuFavoritos();
      cerrarAcceso();
      toast.hidden = true;
      navegar("#/favoritos");
    }
  });

  // Se cierra al tocar fuera, con Escape, al cambiar el tamaño o al desplazar la página
  // (esto último solo en PC: en celular el menú está fijo abajo y no se despega del corazón)
  const menuAbajo = window.matchMedia("(max-width: 640px)");
  document.addEventListener("click", (event) => {
    if (!menuFav.hidden && !menuFav.contains(event.target)) cerrarMenuFavoritos();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menuFav.hidden) {
      event.preventDefault(); // no cierra también la ventana de detalle
      cerrarMenuFavoritos({ devolverFoco: true });
    }
  }, true);
  window.addEventListener("scroll", () => { if (!menuAbajo.matches) cerrarMenuFavoritos(); }, { passive: true });
  menuAbajo.addEventListener("change", () => cerrarMenuFavoritos());

  /* --- E) Vista #/favoritos --- */
  const vistaFavoritos = document.getElementById("hv-favoritos");
  const enFavoritos = (nombre) => vistaFavoritos.querySelector(`[data-favoritos="${nombre}"]`);

  function dibujarFavoritos() {
    document.title = "Favoritos | HOMEVERDE";
    enFavoritos("aviso").textContent = sesion
      ? "Guardados en tu cuenta: los ves en cualquier celular o computadora."
      : "Se guardan solo en este navegador. Inicia sesión para verlos en cualquier celular o computadora.";

    Object.keys(LISTAS).forEach((lista) => {
      const grid = enFavoritos(lista);
      if (!catalogo) {
        grid.innerHTML = '<li class="hv-catalogo__cargando" aria-hidden="true"></li>'.repeat(2);
        enFavoritos(`vacio-${lista}`).hidden = true;
        return;
      }
      // Solo los productos que siguen a la venta (los retirados no se muestran)
      const productos = [...favoritos[lista]].map(productoPorId).filter(Boolean);
      grid.innerHTML = productos.map(tarjetaCatalogo).join("");
      grid.querySelectorAll(".cat-tpl-b__link, .cat-tpl-b__fav, .cat-tpl-b__cart").forEach(addTouchFeedback);
      enFavoritos(`cuenta-${lista}`).textContent = productos.length ? `(${productos.length})` : "";
      enFavoritos(`vacio-${lista}`).hidden = productos.length > 0;
    });
    actualizarCorazones();
  }


  /* ---------- 23. Ventana de documentos ----------
     Cualquier enlace o botón con data-documento="nombre" abre la ventana #hv-doc dentro
     de la misma página (sin pestañas nuevas):
     · muestra assets/legal/<nombre>.html, una página que se lee bien también en celular
       (un PDF dentro de una ventana no se ve en la mayoría de los celulares);
     · el botón "Descargar PDF" baja assets/legal/<nombre>.pdf.
     Se cierra con la ✕, con Escape o tocando el fondo oscuro.
     Para agregar un documento: su .html y .pdf en assets/legal/ y su título aquí. */

  // EDITAR AQUÍ · Título que se ve en la barra de la ventana
  const DOCUMENTOS = {
    "politica-de-privacidad": "Política de Privacidad",
    "terminos-y-condiciones": "Términos y Condiciones",
    "politica-de-garantia": "Política de Garantía",
    "politica-de-servicio-tecnico": "Política de Servicio Técnico",
  };

  const ventanaDoc = document.getElementById("hv-doc");
  const enDoc = (clave) => ventanaDoc.querySelector(`[data-doc="${clave}"]`);

  // PDF que el Administrador subió desde el panel (reemplaza al documento original).
  // En celular un PDF no se ve dentro de la ventana: se muestra el botón "Abrir el PDF".
  const pantallaTactil = window.matchMedia("(pointer: coarse)");

  function abrirDocumento(nombre) {
    const titulo = DOCUMENTOS[nombre];
    if (!titulo) return;
    const pdfSubido = catalogo?.documentos?.[nombre] || "";
    const soloBoton = Boolean(pdfSubido) && pantallaTactil.matches;
    enDoc("titulo").textContent = titulo;
    enDoc("marco").title = titulo;
    enDoc("marco").hidden = soloBoton;
    enDoc("aviso").hidden = !soloBoton;
    enDoc("abrir").href = pdfSubido || "#";
    enDoc("marco").src = soloBoton ? "about:blank" : pdfSubido || `assets/legal/${nombre}.html`;
    enDoc("descargar").href = pdfSubido || `assets/legal/${nombre}.pdf`;
    enDoc("descargar").setAttribute("download", `HOMEVERDE - ${titulo}.pdf`);
    if (!ventanaDoc.open) ventanaDoc.showModal();
    document.body.classList.add("hv-sin-scroll");
  }

  // Enlaces y botones de toda la página (pie, "¿Necesitas ayuda?" y los que se agreguen)
  document.addEventListener("click", (event) => {
    const disparador = event.target.closest("[data-documento]");
    if (!disparador || !DOCUMENTOS[disparador.dataset.documento]) return;
    event.preventDefault();
    abrirDocumento(disparador.dataset.documento);
  });

  // ✕ o tocar fuera del cuadro (el fondo oscuro)
  ventanaDoc.addEventListener("click", (event) => {
    if (event.target === ventanaDoc || event.target.closest('[data-doc="cerrar"]')) ventanaDoc.close();
  });

  // Al cerrarse: vuelve el desplazamiento (si no hay otra ventana abierta) y se vacía el marco
  // (el aviso "close" llega un instante después: si ya se abrió otro documento, no se toca)
  ventanaDoc.addEventListener("close", () => {
    if (ventanaDoc.open) return;
    if (!document.querySelector("dialog[open]")) document.body.classList.remove("hv-sin-scroll");
    enDoc("marco").src = "about:blank";
  });


  /* ---------- 24. Arranque ----------
     Si se vuelve de Google, primero se limpia la dirección (sección 21, D).
     Luego se dibuja la vista de la dirección (si alguien entra con un enlace a una
     categoría o búsqueda, la ve al pasar la bienvenida) y se leen los datos. */
  const volviendoDeGoogle = recibirVueltaDeGoogle();
  actualizarContador();
  aplicarRuta();
  iniciarDatosTienda();
  if (!volviendoDeGoogle) cargarCuenta(); // sesión guardada de una visita anterior
})();
