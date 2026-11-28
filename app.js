/* =============================================================
   HOMEVERDE — Comportamiento
   1. Referencias y preferencias
   2. Filamentos del fondo verde
   3. Alternancia de color crema <-> verde
   4. Botón "Empecemos": salida de la bienvenida
   ============================================================= */

(() => {
  "use strict";

  /* ---------- 1. Referencias y preferencias ---------- */
  const intro = document.getElementById("intro");
  const startBtn = document.getElementById("start-btn");
  const home = document.getElementById("home");
  const homeTitle = home.querySelector(".home__title");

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
      ?.setAttribute("content", phase === "green" ? "#0C2A20" : "#F4F2E9");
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
     3) Muestra la vista principal y, al terminar, retira la bienvenida del documento. */
  const LEAVE_TOTAL = reduceMotion ? 700 : 1500; // coincide con los tiempos de la sección 8 de style.css

  startBtn.addEventListener("click", () => {
    stopCycle();
    startBtn.disabled = true;

    // Prepara la vista principal debajo de la bienvenida.
    home.hidden = false;
    intro.classList.add("is-leaving");

    // La vista principal aparece mientras la bienvenida se desvanece.
    setTimeout(() => home.classList.add("is-visible"), reduceMotion ? 0 : 700);

    // Al terminar: se quita la bienvenida (deja de animarse) y se libera el scroll.
    setTimeout(() => {
      intro.hidden = true;
      document.body.classList.remove("is-intro");
      setPhase("cream");
      homeTitle.focus({ preventScroll: true }); // lleva el foco al contenido para lectores de pantalla
    }, LEAVE_TOTAL);
  }, { once: true });
})();
