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
  14. ¿Necesitas ayuda? (Fase 13): 4 accesos en órbita, solo CSS (sin código aquí)
  15. Pie de página (Fase 14): desplegables del acordeón en celular
  16. Datos de la tienda desde Supabase (catálogo y marcas, con respaldo local)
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
     Los botones solo llevan atributos data-* (data-categoria, data-action, data-producto-id):
     todavía no navegan ni agregan al carrito. */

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
                  ${productos.map((p) => renderTarjetaA(p, cat.sello || "Productos Home Verde")).join("")}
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
      !touchPaused && !focusPaused && !dragging && !document.hidden;

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        next();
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
     y tarjetas grises como las de Línea Blanca: corazón, imagen y textos superpuestos. */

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
      !touchPaused && !focusPaused && !dragging && !document.hidden;

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        next();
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

      <!-- Columna izquierda: textos, precios y acción -->
      <div class="cat-tpl-c__info">
        <p class="cat-tpl-c__kicker">${escapeHtml(kicker)}</p>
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

    // Clic en cualquier parte de la diapositiva: abrirá el detalle del producto (data-producto-id).
    section.querySelectorAll(".cat-tpl-c__slide").forEach((slide) => {
      slide.addEventListener("click", () => {
        // Pendiente: navegar al detalle del producto slide.dataset.productoId
      });
    });

    // "Agregar al carrito" es una acción independiente: no abre el detalle del producto.
    section.querySelectorAll(".cat-tpl-c__cart").forEach((cart) => {
      cart.addEventListener("click", (event) => {
        event.stopPropagation();
        // Pendiente: agregar al carrito cart.dataset.productoId
      });
    });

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
      !touchPaused && !focusPaused && !dragging && !document.hidden;

    const schedule = () => {
      clearTimeout(timer);
      if (!canRotate()) return;
      timer = setTimeout(() => {
        next();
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
     Por ahora los botones no navegan: llevan data-marca para que, más adelante,
     un clic abra la vista filtrada con los productos de esa marca. */
  function renderSeccionMarcas(listaMarcas) {
    const grid = home.querySelector(".marcas-sec__grid");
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
     Mismo botón que en los Diseños B y C. Por ahora no navega: lleva
     data-action="ver-marcas" para abrir, más adelante, la vista con todas las marcas. */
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
     Ya no necesita JavaScript: los 4 accesos se ven siempre y giran en órbita
     solo con CSS (style.css, 9.17). Cada uno lleva data-ayuda
     ("servicio-tecnico", "pedidos-por-mayor", "atencion-al-cliente", "garantia")
     para conectarle su enlace más adelante. */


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
     A) Conexión   B) Lectura   C) Conversión al formato de las plantillas   D) Arranque */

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

  /* --- B) Lectura: todo en paralelo --- */
  async function leerDatosTienda(signal) {
    const [categorias, productos, ventas, marcas] = await Promise.all([
      consultarSupabase("categorias?select=*&mostrar_en_portada=eq.true&order=orden_portada", { signal }),
      consultarSupabase(
        "productos?select=id,nombre,precio,precio_descuento,mostrar_descuento,categoria_id," +
        "elegido_plantilla_c,marca:marcas(slug,nombre),fotos:producto_fotos(ruta,es_portada,orden)",
        { signal }),
      consultarSupabase("ventas_por_producto", { rpc: true, signal }),
      consultarSupabase("marcas?select=slug,nombre,logo&en_portada=eq.true&order=orden_portada", { signal }),
    ]);
    return { categorias, productos, ventas, marcas };
  }

  /* --- C) Conversión al formato que ya usan las plantillas A, B y C --- */
  function convertirDatos({ categorias, productos, ventas, marcas }) {
    const unidades = new Map(ventas.map((v) => [v.producto_id, Number(v.unidades)]));

    const aProducto = (p, slugCategoria) => {
      // Foto de portada (o la primera por orden); sin foto → logo de Home Verde
      const fotos = [...(p.fotos || [])].sort((a, b) => (b.es_portada - a.es_portada) || (a.orden - b.orden));
      const conDescuento = p.mostrar_descuento && p.precio_descuento != null;
      return {
        id: p.id,
        nombre: p.nombre,
        marca: p.marca?.slug || "",
        marcaNombre: p.marca?.nombre || "",
        precioAntes: Number(p.precio),                                   // tachado solo si es mayor
        precio: Number(conDescuento ? p.precio_descuento : p.precio),
        imagen: urlImagen(fotos[0]?.ruta, "productos"),
        categoria: slugCategoria,
        ventas: unidades.get(p.id) || 0,
        elegidoC: p.elegido_plantilla_c,
      };
    };

    const listaCategorias = categorias
      .filter((c) => c.plantilla)
      .map((c) => {
        let prods = productos.filter((p) => p.categoria_id === c.id).map((p) => aProducto(p, c.slug));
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

    const listaMarcas = marcas.map((m) => ({
      id: m.slug,
      nombre: m.nombre,
      logo: urlImagen(m.logo, "marcas"),
    }));

    return { categorias: listaCategorias, marcas: listaMarcas };
  }

  /* --- D) Arranque: Supabase primero; si falla o tarda, el respaldo local --- */
  async function iniciarDatosTienda() {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIEMPO_ESPERA_MS);
    let datos;
    try {
      datos = convertirDatos(await leerDatosTienda(control.signal));
      home.dataset.fuenteDatos = "supabase";
    } catch (error) {
      console.warn("HOMEVERDE: no se pudo leer Supabase, se usa el respaldo local.", error);
      datos = { categorias: CATEGORIAS_DESTACADAS, marcas: MARCAS };
      home.dataset.fuenteDatos = "respaldo";
    } finally {
      clearTimeout(temporizador);
    }
    renderCategorias(datos.categorias);
    renderSeccionMarcas(datos.marcas);
  }

  iniciarDatosTienda();
})();
