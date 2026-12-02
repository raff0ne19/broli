// Il sito delle feste: lo carica prefs.js quando la festa è accesa (lì c'è l'interruttore). Ogni festa ha
// il suo effetto; i ritocchi fermi (colori, cappelli) stanno in style.css sotto html[data-festa="…"].
(function () {
  "use strict";
  const root = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Natale: la neve che cade su tutte le pagine, sopra il contenuto e mai sotto il dito (pointer-events).
  // Su un canvas solo; si ferma da sola a scheda nascosta (requestAnimationFrame).
  function neve() {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    c.className = "neve";
    c.setAttribute("aria-hidden", "true");
    document.body.appendChild(c);
    let w = 0, h = 0, dpr = 1, last = 0;
    const flakes = [];
    // r grande = fiocco vicino: più grosso, più veloce, più chiaro.
    const flake = (top) => {
      const r = Math.random();
      return { x: Math.random() * w, y: top ? -4 : Math.random() * h, r: 1 + r * 2.2, v: 22 + r * 46, a: 0.35 + r * 0.5, p: Math.random() * 6.28, s: 0.4 + Math.random() * 0.8 };
    };
    // Sempre bianca: a Natale anche il chiaro è scuro (verde pino, style.css).

    // La neve che si posa (2026-12-02): sui bottoni rossi e sul bordo alto delle tessere, non sul testo.
    // Ogni superficie ha una fila di colonne da 3 px; il fiocco che ci arriva sopra si ferma e alza le
    // colonne vicine e si spiana sulle altre. Il tetto è un cumulo: fino a 7 px, mosso, e scende a zero
    // verso gli angoli tondi. Le posizioni si rileggono a ogni fotogramma: la neve scorre con la pagina e
    // sparisce con l'intestazione.
    const COL = 3, MAX = 7, SPREAD = [0.15, 0.4, 0.75, 1, 0.75, 0.4, 0.15];
    let piles = [];
    function collect() {
      piles = [...document.querySelectorAll(".cta, .site-header .try, article.tile")].map((el) => {
        const old = piles.find((p) => p.el === el);
        return old || { el, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h: [], cap: [], ph: Math.random() * 6.28, up: !!el.closest(".site-header") };
      });
    }
    // La neve è disegnata sopra tutto: una superficie passata sotto l'intestazione non riceve neve e non
    // mostra la sua, sennò i mucchietti apparivano sopra l'intestazione (2026-12-02).
    const header = document.querySelector(".site-header");
    function surfaces() {
      const live = [], under = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      for (const p of piles) {
        const b = p.el.getBoundingClientRect();
        if (!b.width || b.bottom < 0 || b.top > h + MAX || (!p.up && b.top < under)) continue;
        // Solo il tratto dritto del bordo: sugli angoli tondi la neve galleggerebbe.
        const inset = p.r * 0.6, n = Math.max(1, Math.floor((b.width - 2 * inset) / COL));
        if (p.h.length !== n) {
          p.h = new Array(n).fill(0);
          p.cap = p.h.map((_, i) => {
            const e = Math.min(1, Math.min(i, n - 1 - i) / 6);
            return MAX * Math.sin((e * Math.PI) / 2) * (0.7 + 0.3 * Math.sin(i * 0.21 + p.ph) * Math.sin(i * 0.07 + 2 * p.ph));
          });
        }
        live.push({ h: p.h, cap: p.cap, n, x0: b.left + inset, top: b.top });
      }
      return live;
    }
    function settle(s, i, r) {
      SPREAD.forEach((k, j) => {
        const at = i + j - 3;
        if (at >= 0 && at < s.n) s.h[at] = Math.min(s.cap[at], s.h[at] + k * r * 0.8);
      });
      for (let at = Math.max(1, i - 6); at < Math.min(s.n - 1, i + 7); at++)
        s.h[at] = Math.min(s.cap[at], (s.h[at - 1] + 2 * s.h[at] + s.h[at + 1]) / 4);
    }
    function size() {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = innerWidth;
      h = innerHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      // Densità sull'area, con un tetto: sul telefono una cinquantina, sul Mac al massimo 140.
      const n = Math.round(Math.min(140, (w * h) / 8000));
      while (flakes.length < n) flakes.push(flake(false));
      flakes.length = n;
    }
    function frame(t) {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#FFFFFF";
      const live = surfaces();
      for (const f of flakes) {
        const was = f.y;
        f.p += f.s * dt;
        f.y += f.v * dt;
        f.x += Math.sin(f.p) * 14 * dt;
        const s = live.find((s) => f.x >= s.x0 && f.x < s.x0 + s.n * COL);
        const i = s ? Math.floor((f.x - s.x0) / COL) : 0;
        if (s && was < s.top - s.h[i] && f.y >= s.top - s.h[i]) {
          settle(s, i, f.r);
          Object.assign(f, flake(true));
        }
        if (f.y > h + 4) Object.assign(f, flake(true));
        g.globalAlpha = f.a;
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, 6.2832);
        g.fill();
      }
      g.globalAlpha = 1;
      // Solo i tratti dove la neve c'è davvero (da 0,6 px): disegnando tutta la fila, il pixel dentro il
      // bordo faceva una linea bianca su tutta la tessera già al primo fiocco (2026-12-02).
      for (const s of live) {
        for (let i = 0; i < s.n; ) {
          if (s.h[i] < 0.6) { i++; continue; }
          const a = i;
          while (i < s.n && s.h[i] >= 0.6) i++;
          g.beginPath();
          // Un pixel dentro il bordo: niente fessura fra la neve e il bottone.
          g.moveTo(s.x0 + a * COL, s.top + 1);
          for (let k = a; k < i; k++) g.lineTo(s.x0 + k * COL + COL / 2, s.top - s.h[k]);
          g.lineTo(s.x0 + i * COL, s.top + 1);
          g.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    size();
    collect();
    addEventListener("resize", () => { size(); collect(); });
    requestAnimationFrame(frame);
  }

  const effects = { natale: neve };
  const run = effects[root.dataset.festa];
  if (!run) return;
  // Lo script arriva asincrono, anche a pagina ancora a metà: si parte a pagina intera (le superfici
  // della neve posata, il piè di pagina di footer.js).
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();
