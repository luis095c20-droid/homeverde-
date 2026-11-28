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


  /* ---------- 2. Filamentos del fondo verde ----------
     Dibuja dos "cintas" de líneas curvas finas, inspiradas en la referencia verde.
     Se generan aquí para no repetir decenas de <path> a mano en el HTML. */
  const SVG_NS = "http://www.w3.org/2000/svg";

  // Puntos de control de cada cinta (sistema de coordenadas 1000 x 1000).
  const ribbons = {
    a: { start: [620, 1060], c1: [400, 720], c2: [860, 330], end: [560, -60], spread: 7 },
    b: { start: [-80, 520], c1: [120, 470], c2: [180, 230], end: [60, -60], spread: 5 },
  };

  const LINES_PER_RIBBON = 16;

  Object.entries(ribbons).forEach(([key, r]) => {
    const group = intro.querySelector(`[data-ribbon="${key}"]`);
    if (!group) return;

    for (let i = 0; i < LINES_PER_RIBBON; i++) {
      const o = i * r.spread;               // separación entre líneas
      const t = i / (LINES_PER_RIBBON - 1);  // 0 en el borde, 1 en el otro borde
      const d =
        `M ${r.start[0] + o} ${r.start[1]} ` +
        `C ${r.c1[0] + o * 1.6} ${r.c1[1]}, ${r.c2[0] - o * 0.8} ${r.c2[1]}, ${r.end[0] + o * 0.5} ${r.end[1]}`;

      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      // El borde de la cinta brilla más (verde claro) y el resto se queda en un verde discreto.
      const edge = i === 0;
      path.setAttribute("stroke", edge ? "#DCE8E1" : "#3E9A72");
      path.setAttribute("stroke-width", edge ? "1.4" : "0.8");
      path.setAttribute("stroke-opacity", edge ? "0.55" : (0.10 + 0.22 * Math.sin(t * Math.PI)).toFixed(2));
      group.appendChild(path);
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
      ?.setAttribute("content", phase === "green" ? "#003427" : "#F4F2E9");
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
