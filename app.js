/* =============================================================
   HOMEVERDE — Comportamiento
   1. Referencias y preferencias
   2. Líneas onduladas de los fondos (crema y verde)
   3. Alternancia de color crema <-> verde
   4. Botón "Empecemos": salida de la bienvenida y entrada al panel
   5. Panel superior: texto animado "HOME VERDE - BOLIVIA"
   6. Panel superior: paridad táctil y botones solo visuales
   7. Panel superior: desplegable de ubicación (9 departamentos)
   8. Carrusel principal (Fase 4): rotación, bucle, barritas y deslizamiento táctil
   9. Contador de promociones (Fase 5): cuenta regresiva y carrusel de 4 tarjetas
  10. Explora nuestras categorías (Fase 6): objetos 3D animados con Three.js
  11. Banner 3 con video (Fase 7): reproducción en bucle y pausa fuera de pantalla
  12. Banner 2: ajuste del borde neón a la parte visible del PNG
   ============================================================= */

(() => {
  "use strict";

  /* ---------- 1. Referencias y preferencias ---------- */
  const intro = document.getElementById("intro");
  const startBtn = document.getElementById("start-btn");
  const home = document.getElementById("home");
  const header = home.querySelector(".hv-header");

  // Si el usuario pide menos movimiento, no hay alternancia de color ni salida animada del camión.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Convierte un tiempo CSS ("3s" o "800ms") a milisegundos.
  const toMs = (value) => {
    const v = value.trim();
    return v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000;
  };

  // Lee una variable CSS definida en :root (style.css, sección 1).
  const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name);


  /* ---------- 2. Líneas onduladas de los fondos ----------
     Dibuja "cintas" de líneas curvas finas en ambas capas:
     a y b en el fondo verde (filamentos), c y d en el fondo crema (vetas cálidas).
     Algunas líneas llevan un destello que las recorre (clase .flow en style.css).
     Se generan aquí para no repetir decenas de <path> a mano en el HTML. */
  const SVG_NS = "http://www.w3.org/2000/svg";

  // Puntos de control de cada cinta (sistema 1000 x 1000) y sus colores.
  const ribbons = {
    // Fondo verde
    a: { start: [620, 1060], c1: [400, 720], c2: [860, 330], end: [560, -60], spread: 7,
         lines: 18, base: "#3FB37A", edge: "#DCE8E1", glow: "#B9F5D2", maxOpacity: 0.32 },
    b: { start: [-80, 520], c1: [120, 470], c2: [180, 230], end: [60, -60], spread: 5,
         lines: 14, base: "#3FB37A", edge: "#DCE8E1", glow: "#B9F5D2", maxOpacity: 0.28 },
    // Fondo crema: mismas curvas verticales que el verde, para que al fundirse las líneas continúen
    c: { start: [620, 1060], c1: [400, 720], c2: [860, 330], end: [560, -60], spread: 7,
         lines: 18, base: "#C9B88F", edge: "#B8A274", glow: "#FFFDF6", maxOpacity: 0.30 },
    d: { start: [-80, 520], c1: [120, 470], c2: [180, 230], end: [60, -60], spread: 5,
         lines: 14, base: "#C9B88F", edge: "#B8A274", glow: "#FFFDF6", maxOpacity: 0.24 },
  };

  const makePath = (d, attrs) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    Object.entries(attrs).forEach(([k, v]) => path.setAttribute(k, v));
    return path;
  };

  Object.entries(ribbons).forEach(([key, r]) => {
    const group = intro.querySelector(`[data-ribbon="${key}"]`);
    if (!group) return;

    for (let i = 0; i < r.lines; i++) {
      const o = i * r.spread;          // separación entre líneas
      const t = i / (r.lines - 1);     // posición dentro de la cinta (0 a 1)
      const d =
        `M ${r.start[0] + o} ${r.start[1]} ` +
        `C ${r.c1[0] + o * 1.6} ${r.c1[1] + o * 0.4}, ${r.c2[0] - o * 0.8} ${r.c2[1] - o * 0.3}, ${r.end[0] + o * 0.5} ${r.end[1]}`;

      // Línea base: el borde de la cinta es más marcado; el resto se desvanece hacia los lados.
      const isEdge = i === 0;
      group.appendChild(makePath(d, {
        stroke: isEdge ? r.edge : r.base,
        "stroke-width": isEdge ? "1.4" : "0.8",
        "stroke-opacity": isEdge ? "0.6" : (0.08 + r.maxOpacity * Math.sin(t * Math.PI)).toFixed(2),
      }));

      // Destello: una de cada tres líneas lleva un brillo que viaja a lo largo de ella.
      if (i % 3 === 0) {
        const flow = makePath(d, {
          class: "flow",
          pathLength: "1000",
          stroke: r.glow,
          "stroke-width": isEdge ? "2" : "1.2",
          "stroke-opacity": "0.8",
        });
        // Retrasos negativos y duraciones distintas: cada destello va desfasado.
        flow.style.animationDelay = `${-(i * 0.9 + key.charCodeAt(0) % 5)}s`;
        flow.style.animationDuration = `${5 + (i % 4)}s`;
        group.appendChild(flow);
      }
    }
  });


  /* ---------- 3. Alternancia de color crema <-> verde ----------
     Ciclo: crema (espera) -> transición -> verde (espera) -> transición -> crema ...
     El cambio visual lo hace CSS con transiciones; aquí solo se cambia data-phase
     en el momento adecuado. Los tiempos salen de las variables CSS. */
  const holdCream = toMs(cssVar("--intro-hold-cream"));
  const holdGreen = toMs(cssVar("--intro-hold-green"));
  const transition = toMs(cssVar("--intro-transition"));

  let cycleTimer = null;

  const setPhase = (phase) => {
    intro.dataset.phase = phase;
    // Ajusta el color de la barra del navegador en el celular.
    document.querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", phase === "green" ? "#0E2A1D" : "#F2F4F3");
  };

  // Programa el siguiente cambio. La espera cuenta desde que termina la transición anterior.
  const scheduleNext = () => {
    const isCream = intro.dataset.phase === "cream";
    const wait = (isCream ? holdCream : holdGreen);
    cycleTimer = setTimeout(() => {
      setPhase(isCream ? "green" : "cream");
      cycleTimer = setTimeout(scheduleNext, transition);
    }, wait);
  };

  const stopCycle = () => clearTimeout(cycleTimer);

  if (!reduceMotion) scheduleNext();


  /* ---------- 4. Botón "Empecemos": salida de la bienvenida ----------
     1) Detiene la alternancia de color.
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
      setPhase("cream");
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


  /* ---------- 6. Panel superior: paridad táctil y botones solo visuales ----------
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

  // En esta fase la búsqueda es solo visual: no se envía ni recarga la página.
  const searchForm = home.querySelector(".hv-search");
  searchForm?.addEventListener("submit", (event) => event.preventDefault());


  /* ---------- 7. Panel superior: desplegable de ubicación ----------
     El botón "Ingresa tu ubicación" abre la lista de los 9 departamentos.
     - Al elegir uno, el botón muestra ese departamento y la lista se cierra.
     - Se cierra también al tocar fuera, con Escape o al salir con Tab.
     - Con teclado: flechas para moverse, Enter o Espacio para elegir.
     En esta fase la elección solo se muestra en el botón (no filtra productos). */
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

    // Marca el departamento elegido y lo muestra en el botón.
    const selectOption = (option) => {
      options.forEach((o) => o.setAttribute("aria-selected", String(o === option)));
      locationText.textContent = option.textContent.trim();
      closeMenu(true);
    };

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
        next();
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


  /* ---------- 10. Explora nuestras categorías (Fase 6): objetos 3D animados ----------
     Cada círculo con data-model recibe una pequeña escena de Three.js (r170, cargado desde el
     importmap de index.html) con un objeto 3D estilo caricatura:
       Colores tomados de las referencias del cliente (parlante negro/mostaza, TV azul/amarillo,
       refrigerador blanco azulado con acentos azules, lavadora turquesa).
       speaker → parlante que rebota al ritmo, con el cono latiendo y ondas de música
       tv      → televisor retro que se balancea mientras su pantalla se enciende y apaga
       fridge  → refrigerador que da saltitos mientras abre y cierra sus puertas
       washer  → lavadora que vibra mientras su tambor gira con ropa y burbujas
     Rendimiento: Three.js solo se descarga cuando la sección se acerca a la pantalla, cada escena
     se dibuja solo mientras está visible y la pestaña activa, y el movimiento depende del tiempo
     (se ve igual a 60 o 144 Hz). Al pasar el cursor o tocar, la animación gana energía. */
  const catSection = home.querySelector(".hv-categories-section");

  if (catSection) {
    const catCircles = [...catSection.querySelectorAll(".hv-cat-circle[data-model]")];

    // Carga diferida: Three.js se descarga cuando faltan ~400 px para ver la sección.
    const catLoader = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      catLoader.disconnect();
      initCategories3D(catCircles).catch(() => {
        // Sin WebGL o sin conexión al CDN: quedan los íconos de respaldo del HTML.
      });
    }, { rootMargin: "400px 0px" });
    catLoader.observe(catSection);
  }

  async function initCategories3D(circles) {
    const THREE = await import("three");
    const { RoundedBoxGeometry } = await import("three/addons/geometries/RoundedBoxGeometry.js");
    const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");

    // --- Ayudantes de modelado: piezas redondeadas y materiales plásticos brillantes ---
    const mat = (color, extra = {}) =>
      // Plástico mate-satinado: pocos reflejos para que el color se vea sólido, estilo caricatura
      new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, clearcoat: 0.12, clearcoatRoughness: 0.5, ...extra });
    const rbox = (w, h, d, r, material) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), material);
    const sphere = (r, material) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), material);
    const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

    // Sombra de contacto suave bajo cada objeto (degradado radial gris azulado, acorde al fondo celeste).
    const shadowTexture = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0, "rgba(40, 65, 95, 0.45)");
      grad.addColorStop(1, "rgba(40, 65, 95, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    })();

    // --- Los 4 modelos. Cada uno devuelve { root, update(t, dt, energy) → altura del salto } ---
    const builders = {
      // 1) Parlante que rebota y bombea música
      speaker() {
        const root = new THREE.Group();
        const body = new THREE.Group();
        body.position.y = -0.07;
        body.rotation.y = -0.35;
        root.add(body);

        body.add(rbox(1.0, 1.35, 0.8, 0.16, mat("#1E1918", { roughness: 0.4 })));        // cuerpo negro
        body.add(at(rbox(0.94, 1.29, 0.06, 0.14, mat("#F1A304", { roughness: 0.3 })), 0, 0, 0.39)); // frente mostaza
        const cone = new THREE.Group();
        cone.position.set(0, 0.14, 0.44);
        cone.add(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.065, 16, 48), mat("#221B1A")));   // aro negro
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.06, 0.14, 40, 1, true),
          mat("#E2DDD7", { side: THREE.DoubleSide }));                                           // cono claro
        dish.rotation.x = Math.PI / 2;
        dish.position.z = -0.05;
        cone.add(dish);
        cone.add(at(sphere(0.085, mat("#3B322B")), 0, 0, -0.01));                                 // domo oscuro
        body.add(cone);
        body.add(at(rbox(0.46, 0.1, 0.06, 0.04, mat("#B7761E")), 0, -0.43, 0.43));

        // Ondas de música que salen del cono
        const waves = [0, 1].map(() => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.014, 8, 48),
            new THREE.MeshBasicMaterial({ color: "#0C8F55", transparent: true, opacity: 0, depthWrite: false }));
          ring.position.set(0, 0.14, 0.53);
          body.add(ring);
          return ring;
        });

        return {
          root,
          update(t, dt, e) {
            const beat = t * 2.2;                                  // golpes por segundo
            const hop = Math.abs(Math.sin(Math.PI * beat));        // 0 en el suelo, 1 arriba
            const land = Math.pow(1 - hop, 8);                     // pico justo al aterrizar
            root.position.y = hop * 0.16 * e;
            const sy = 1 - land * 0.08 * e;                        // se aplasta al caer
            root.scale.set(1 + (1 - sy) * 0.5, sy, 1 + (1 - sy) * 0.5);
            root.rotation.z = Math.sin(Math.PI * beat) * 0.04 * e;
            const pulse = Math.pow(Math.max(0, Math.cos(2 * Math.PI * beat)), 6);
            cone.scale.setScalar(1 + 0.1 * pulse * e);
            waves.forEach((ring, i) => {
              const f = (beat * 0.5 + i * 0.5) % 1;
              ring.scale.setScalar(1 + f * 1.1);
              ring.material.opacity = 0.55 * (1 - f) * Math.min(1, e);
            });
            return root.position.y;
          },
        };
      },

      // 2) Televisor retro que se balancea y enciende / apaga su pantalla
      tv() {
        const root = new THREE.Group();
        const body = new THREE.Group();
        body.position.y = -0.16;
        body.rotation.y = -0.28;
        root.add(body);

        body.add(rbox(1.45, 1.02, 0.72, 0.2, mat("#4B66FA")));                                  // cuerpo azul rey
        body.add(at(rbox(0.98, 0.8, 0.1, 0.12, mat("#3A53E2")), -0.16, 0, 0.33));               // marco azul
        const screenOn = new THREE.Color("#FFC233");                                            // pantalla amarilla
        const screenOff = new THREE.Color("#B07A0E");                                         // apagada: ámbar (no café)
        const screenMat = mat("#FFC233", { emissive: "#FFB000", emissiveIntensity: 0.45, roughness: 0.15, clearcoat: 1 });
        body.add(at(rbox(0.86, 0.68, 0.08, 0.1, screenMat), -0.16, 0, 0.36));
        body.add(at(sphere(0.1, mat("#6B3FA0")), 0.52, 0.16, 0.34));                            // perilla morada
        body.add(at(sphere(0.09, mat("#8FE3F5")), 0.52, -0.12, 0.34));                          // perilla celeste

        // Antenitas con puntas
        [-1, 1].forEach((side) => {
          const angle = -side * 0.5;
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 12), mat("#3A53E2"));
          rod.rotation.z = angle;
          rod.position.set(-Math.sin(angle) * 0.275, 0.51 + Math.cos(angle) * 0.275, 0);
          body.add(rod);
          body.add(at(sphere(0.05, mat("#4B66FA")), -Math.sin(angle) * 0.55, 0.51 + Math.cos(angle) * 0.55, 0));
        });
        // Cúpula amarilla en la base de las antenas
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#FFC233"));
        body.add(at(dome, 0, 0.5, 0));
        // Patitas
        [-0.45, 0.45].forEach((x) => body.add(at(rbox(0.18, 0.1, 0.3, 0.04, mat("#3A53E2")), x, -0.55, 0)));

        let level = 1; // brillo actual de la pantalla (0 apagada, 1 encendida)
        return {
          root,
          update(t, dt, e) {
            const sway = Math.sin(t * 1.7);
            root.rotation.z = sway * 0.1 * e;
            root.position.x = sway * 0.06 * e;
            root.position.y = Math.abs(Math.cos(t * 1.7)) * 0.04 * e;

            // Ciclo de pantalla: encendida ~70 % del tiempo, con parpadeo al prenderse
            const cycle = (t * 0.42) % 1;
            let target = cycle < 0.7 ? 1 : 0.04;
            if (cycle < 0.06) target = Math.sin(t * 90) > 0 ? 1 : 0.3;
            if (e === 0) target = 1; // movimiento reducido: pantalla encendida y quieta
            level += (target - level) * (1 - Math.pow(0.82, Math.max(dt, 0.0001) * 60));
            screenMat.color.copy(screenOff).lerp(screenOn, level);
            screenMat.emissiveIntensity = level * 0.5;
            return root.position.y;
          },
        };
      },

      // 3) Refrigerador que salta y abre / cierra sus puertas
      fridge() {
        const root = new THREE.Group();
        const body = new THREE.Group();
        body.position.y = 0.01;
        body.rotation.y = -0.38;
        root.add(body);

        // Cuerpo y puertas blanco azulado con un brillo propio suave, para que no se vean grises
        const fridgeWhite = { emissive: "#DCE6F7", emissiveIntensity: 0.28 };
        body.add(rbox(0.88, 1.5, 0.74, 0.14, mat("#E4ECF9", fridgeWhite)));                    // cuerpo blanco azulado
        // Interior iluminado y alimentos de colores (se ven al abrir)
        body.add(at(rbox(0.76, 1.36, 0.04, 0.03, mat("#C2D2EF", { emissive: "#E6EDF9", emissiveIntensity: 0.3 })), 0, -0.02, 0.36));
        body.add(at(rbox(0.12, 0.16, 0.08, 0.03, mat("#8BC34A")), -0.18, 0.4, 0.4));          // frasco verde
        body.add(at(rbox(0.12, 0.04, 0.08, 0.02, mat("#2B96F5")), -0.18, 0.5, 0.4));          // su tapa azul
        body.add(at(rbox(0.1, 0.2, 0.08, 0.03, mat("#F4F2E9")), 0.12, 0.42, 0.4));            // leche
        body.add(at(rbox(0.14, 0.18, 0.08, 0.03, mat("#F08A24")), -0.12, -0.22, 0.4));        // frasco naranja
        body.add(at(sphere(0.08, mat("#7CC242")), 0.15, -0.45, 0.4));                         // arvejas

        const doorMat = mat("#EAF0FA", fridgeWhite);
        const handleMat = mat("#2B96F5");
        const makeDoor = (y, h, handleY) => {
          const pivot = new THREE.Group();            // bisagra en el borde izquierdo
          pivot.position.set(-0.44, y, 0.415);
          pivot.add(at(rbox(0.88, h, 0.08, 0.06, doorMat), 0.44, 0, 0));
          pivot.add(at(rbox(0.05, 0.2, 0.06, 0.025, handleMat), 0.8, handleY, 0.06));
          body.add(pivot);
          return pivot;
        };
        const topDoor = makeDoor(0.48, 0.52, -0.08);
        // Copo de nieve azul en la puerta superior (tres barras cruzadas)
        const snowMat = mat("#2B96F5");
        [0, Math.PI / 3, -Math.PI / 3].forEach((rz) => {
          const bar = rbox(0.24, 0.035, 0.02, 0.012, snowMat);
          bar.rotation.z = rz;
          topDoor.add(at(bar, 0.4, 0.04, 0.05));
        });
        const bottomDoor = makeDoor(-0.27, 0.92, 0.25);

        return {
          root,
          update(t, dt, e) {
            const hop = Math.max(0, Math.sin(2 * Math.PI * t * 1.6));
            root.position.y = hop * 0.14 * e;
            const land = Math.pow(Math.max(0, -Math.sin(2 * Math.PI * t * 1.6)), 2);
            const sy = 1 - land * 0.05 * e;
            root.scale.set(1 + (1 - sy) * 0.5, sy, 1 + (1 - sy) * 0.5);
            const d1 = 0.5 - 0.5 * Math.cos(t * 1.9);
            const d2 = 0.5 - 0.5 * Math.cos(t * 1.9 + Math.PI);
            topDoor.rotation.y = -d1 * 1.15 * e;     // negativo = se abre hacia afuera
            bottomDoor.rotation.y = -d2 * 1.0 * e;
            return root.position.y;
          },
        };
      },

      // 4) Lavadora que vibra con el tambor girando
      washer() {
        const root = new THREE.Group();
        const body = new THREE.Group();
        body.position.y = -0.1;
        body.rotation.y = -0.3;
        root.add(body);

        body.add(rbox(1.1, 1.25, 0.86, 0.15, mat("#3EC7CF")));                                // cuerpo turquesa
        body.add(at(rbox(1.12, 0.28, 0.88, 0.12, mat("#52DADF")), 0, 0.5, 0));                  // panel turquesa claro
        body.add(at(rbox(0.32, 0.12, 0.04, 0.04, mat("#F5C518")), -0.3, 0.5, 0.45));            // cajón amarillo
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 24), mat("#F57C00")); // perilla naranja
        knob.rotation.x = Math.PI / 2;
        body.add(at(knob, 0.06, 0.5, 0.45));
        [0.25, 0.35].forEach((x) => body.add(at(rbox(0.06, 0.06, 0.03, 0.015, mat("#F5C518")), x, 0.5, 0.45))); // botones amarillos
        body.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 20, 48),
          mat("#A9B1B6", { metalness: 0.55, roughness: 0.3 })), 0, -0.1, 0.44));                // aro gris metálico

        // Tambor con ropa de colores y burbujas (gira)
        const drum = new THREE.Group();
        drum.position.set(0, -0.1, 0.4);
        const back = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 40), mat("#4A5056"));
        back.rotation.x = Math.PI / 2;
        drum.add(back);
        ["#F48FB1", "#FFE082", "#A5D6A7"].forEach((c, i) => {
          const a = (i / 3) * Math.PI * 2;
          drum.add(at(sphere(0.09, mat(c)), Math.cos(a) * 0.14, Math.sin(a) * 0.14, 0.03));
        });
        const bubbleMat = mat("#E8F6FF", { transparent: true, opacity: 0.85, roughness: 0.05, clearcoat: 1 });
        [[0.05, 0.2, 0.04], [-0.18, -0.05, 0.03], [0.2, -0.12, 0.035], [-0.06, -0.2, 0.025], [0.16, 0.12, 0.025], [-0.2, 0.14, 0.03]]
          .forEach(([x, y, r]) => drum.add(at(sphere(r, bubbleMat), x, y, 0.08)));
        body.add(drum);

        // Vidrio de la compuerta
        const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 40),
          mat("#7B6E5E", { transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, depthWrite: false }));
        glass.rotation.x = Math.PI / 2;
        body.add(at(glass, 0, -0.1, 0.47));

        return {
          root,
          update(t, dt, e) {
            const vib = Math.sin(t * 38) * 0.01 + Math.sin(t * 23) * 0.007;
            root.position.x = vib * e;
            root.rotation.z = Math.sin(t * 31) * 0.012 * e;
            root.position.y = Math.abs(Math.sin(t * 19)) * 0.012 * e;
            drum.rotation.z = -t * 3.4;
            return root.position.y;
          },
        };
      },
    };

    // --- Una escena por círculo ---
    const reduceMotion3D = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scenes = [];

    circles.forEach((circle) => {
      const build = builders[circle.dataset.model];
      if (!build) return;

      const canvas = document.createElement("canvas");
      canvas.className = "hv-cat-canvas";
      canvas.setAttribute("aria-hidden", "true");
      circle.prepend(canvas);

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      // Sin filtro cinematográfico: los colores se muestran tal cual, sólidos e intensos
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.18;    // reflejos del entorno muy suaves (no blanquean el color)
      pmrem.dispose();

      const sun = new THREE.DirectionalLight("#FFF8EC", 1.1);   // luz principal (da forma y volumen)
      sun.position.set(2, 3, 4);
      scene.add(sun, new THREE.HemisphereLight("#F4F2E9", "#8FA3B8", 1.0)); // luz de relleno pareja: color sólido sin zonas lavadas

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.set(0, 0.15, 4.35);
      camera.lookAt(0, 0, 0);

      const model = build();
      scene.add(model.root);

      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.6),
        new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = -0.77;
      scene.add(shadow);

      // Tamaño del lienzo = tamaño del círculo
      const resize = () => {
        const size = circle.clientWidth;
        if (size > 0) renderer.setSize(size, size, false);
      };
      new ResizeObserver(resize).observe(circle);
      resize();

      const state = {
        circle, renderer, scene, camera, model, shadow,
        time: Math.random() * 3,  // cada objeto arranca en un momento distinto
        energy: reduceMotion3D ? 0 : 1,
        target: reduceMotion3D ? 0 : 1,
        visible: false,
      };

      // Más energía al pasar el cursor, enfocar con teclado o tocar.
      const btn = circle.closest(".hv-cat-btn");
      if (btn && !reduceMotion3D) {
        const boost = () => { state.target = 1.7; };
        const calm = () => { state.target = 1; };
        btn.addEventListener("pointerenter", boost);
        btn.addEventListener("pointerleave", calm);
        btn.addEventListener("focus", boost);
        btn.addEventListener("blur", calm);
        btn.addEventListener("touchstart", boost, { passive: true });
        btn.addEventListener("touchend", () => setTimeout(calm, 400));
        btn.addEventListener("touchcancel", calm);
      }

      // Dibuja un cuadro de la escena.
      state.draw = (dt) => {
        const lift = state.model.update(state.time, dt, state.energy);
        const s = 1 - Math.min(0.45, lift * 1.8);       // la sombra se achica al saltar
        state.shadow.scale.set(s, s, 1);
        state.shadow.material.opacity = 0.55 + s * 0.45;
        state.renderer.render(state.scene, state.camera);
      };

      state.draw(0);
      circle.classList.add("is-ready");
      scenes.push(state);
    });

    if (reduceMotion3D || !scenes.length) return; // movimiento reducido: objetos quietos

    // --- Bucle de animación: solo corre si hay alguna escena visible y la pestaña está activa ---
    let running = false;
    let last = 0;
    const anyActive = () => !document.hidden && scenes.some((s) => s.visible);

    const frame = (now) => {
      if (!anyActive()) { running = false; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ease = 1 - Math.pow(1 - 0.08, dt * 60);   // suavizado independiente de los fps
      scenes.forEach((s) => {
        if (!s.visible) return;
        s.energy += (s.target - s.energy) * ease;
        s.time += dt * (0.75 + 0.25 * s.energy);        // con más energía, también más rápido
        s.draw(dt);
      });
      requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (running || !anyActive()) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };

    const visibility = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const s = scenes.find((sc) => sc.circle === entry.target);
        if (s) s.visible = entry.isIntersecting;
      });
      startLoop();
    }, { threshold: 0.05 });
    scenes.forEach((s) => visibility.observe(s.circle));

    document.addEventListener("visibilitychange", startLoop);
  }


  /* ---------- 11. Banner 3 con video (Fase 7) ----------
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


  /* ---------- 12. Banner 2: borde neón ajustado al PNG ----------
     El PNG del banner 2 puede traer zonas transparentes alrededor del recuadro.
     Aquí se mide la parte visible (opaca) de la imagen que se está mostrando
     (computadora o celular) y se pasa su posición y la curva de sus esquinas al CSS,
     para que el marco luminoso abrace el recuadro aunque se cambie el archivo. */
  const banner2Img = home.querySelector(".hv-banner2__img");
  // Las medidas se escriben en el escenario: el resplandor y el anillo las heredan
  const banner2Glow = home.querySelector(".hv-banner2__stage");

  const fitBanner2Glow = () => {
    if (!banner2Img.naturalWidth) return;

    // Se analiza una copia reducida (máx. 600 px de ancho): suficiente precisión y rápido.
    const scale = Math.min(1, 600 / banner2Img.naturalWidth);
    const w = Math.max(1, Math.round(banner2Img.naturalWidth * scale));
    const h = Math.max(1, Math.round(banner2Img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(banner2Img, 0, 0, w, h);

    let data;
    try {
      data = ctx.getImageData(0, 0, w, h).data;
    } catch (err) {
      return; // sin permiso para leer píxeles (p. ej. abriendo el archivo local): queda el respaldo del CSS
    }

    const opaque = (x, y) => data[(y * w + x) * 4 + 3] > 128;

    // Recuadro que contiene todos los píxeles visibles
    let top = h, bottom = -1, left = w, right = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (opaque(x, y)) {
          if (y < top) top = y;
          if (y > bottom) bottom = y;
          if (x < left) left = x;
          if (x > right) right = x;
        }
      }
    }
    if (bottom < 0) return; // imagen totalmente transparente

    // Curva de las esquinas: filas desde arriba hasta que el borde izquierdo llega a su posición final
    let radius = 0;
    for (let y = top; y <= bottom; y++) {
      let x = left;
      while (x <= right && !opaque(x, y)) x++;
      if (x - left <= 1) break;
      radius = y - top + 1;
    }

    const pct = (value, total) => `${(value / total) * 100}%`;
    banner2Glow.style.setProperty("--b2-top", pct(top, h));
    banner2Glow.style.setProperty("--b2-bottom", pct(h - 1 - bottom, h));
    banner2Glow.style.setProperty("--b2-left", pct(left, w));
    banner2Glow.style.setProperty("--b2-right", pct(w - 1 - right, w));

    // El radio se guarda como fracción del ancho y se vuelve a píxeles con el ancho real en pantalla
    banner2Glow.dataset.radius = String(radius / w);
    updateBanner2Radius();
  };

  const updateBanner2Radius = () => {
    const ratio = parseFloat(banner2Glow.dataset.radius);
    if (Number.isNaN(ratio)) return;
    banner2Glow.style.setProperty("--b2-radius", `${ratio * banner2Img.clientWidth}px`);
  };

  if (banner2Img && banner2Glow) {
    // "load" se repite cuando <picture> cambia entre la imagen de computadora y la de celular
    banner2Img.addEventListener("load", fitBanner2Glow);
    if (banner2Img.complete) fitBanner2Glow();
    new ResizeObserver(updateBanner2Radius).observe(banner2Img);
  }
})();
