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
    // verso gli angoli tondi.
    // Ogni mucchietto ha un canvas suo attaccato alla pagina (quello di "Provala" all'intestazione), sotto
    // l'intestazione: scorre col bottone senza ricalcoli e si ridisegna solo quando ci cade un fiocco.
    // Disegnato sul canvas fisso restava indietro di un fotogramma mentre si scorreva, e sfarfallava.
    const COL = 3, MAX = 7, SPREAD = [0.15, 0.4, 0.75, 1, 0.75, 0.4, 0.15];
    const header = document.querySelector(".site-header");
    let piles = [];
    function collect() {
      piles = [...document.querySelectorAll(".cta, .site-header .try, article.tile")].map((el) => piles.find((p) => p.el === el) || pile(el));
    }
    function pile(el) {
      const cv = document.createElement("canvas"), host = el.closest(".site-header") || document.body;
      cv.className = "neve-posata";
      cv.setAttribute("aria-hidden", "true");
      host.appendChild(cv);
      return { el, cv, g: cv.getContext("2d"), host, up: host !== document.body, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, ph: Math.random() * 6.28, n: 0, h: [], cap: [], x: NaN, y: NaN };
    }
    function reset(p, n) {
      p.n = n;
      p.h = new Array(n).fill(0);
      p.cap = p.h.map((_, i) => {
        const e = Math.min(1, Math.min(i, n - 1 - i) / 6);
        return MAX * Math.sin((e * Math.PI) / 2) * (0.7 + 0.3 * Math.sin(i * 0.21 + p.ph) * Math.sin(i * 0.07 + 2 * p.ph));
      });
      p.cv.width = n * COL * dpr;
      p.cv.height = (MAX + 2) * dpr;
      p.cv.style.width = n * COL + "px";
      p.cv.style.height = MAX + 2 + "px";
    }
    // Le superfici in vista, dove possono cadere i fiocchi. Intanto il canvas di ogni mucchietto si sposta
    // se il bordo si è mosso nella pagina (caratteri caricati, finestra cambiata): scorrendo no.
    function surfaces() {
      const live = [], under = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      for (const p of piles) {
        const b = p.el.getBoundingClientRect();
        if (!b.width || b.bottom < 0 || b.top > h + MAX) continue;
        // Solo il tratto dritto del bordo: sugli angoli tondi la neve galleggerebbe.
        const inset = p.r * 0.6, n = Math.max(1, Math.floor((b.width - 2 * inset) / COL));
        if (n !== p.n) reset(p, n);
        const o = p.up ? p.host.getBoundingClientRect() : { left: -scrollX, top: -scrollY };
        const x = b.left - o.left + inset, y = b.top - o.top - MAX - 1;
        // Al primo giro p.x è NaN: il confronto è falso e il canvas si posiziona.
        if (!(Math.abs(x - p.x) <= 1 && Math.abs(y - p.y) <= 1)) {
          p.x = x;
          p.y = y;
          p.cv.style.transform = `translate(${x}px, ${y}px)`;
        }
        // Passata sotto l'intestazione, una superficie non riceve neve.
        if (p.up || b.top >= under) live.push({ p, x0: b.left + inset, top: b.top });
      }
      return live;
    }
    function settle(p, i, r) {
      SPREAD.forEach((k, j) => {
        const at = i + j - 3;
        if (at >= 0 && at < p.n) p.h[at] = Math.min(p.cap[at], p.h[at] + k * r * 0.8);
      });
      for (let at = Math.max(1, i - 6); at < Math.min(p.n - 1, i + 7); at++)
        p.h[at] = Math.min(p.cap[at], (p.h[at - 1] + 2 * p.h[at] + p.h[at + 1]) / 4);
      draw(p);
    }
    // Solo i tratti dove la neve c'è davvero (da 0,6 px): disegnando tutta la fila, il pixel dentro il bordo
    // faceva una linea bianca su tutta la tessera già al primo fiocco. Il bordo è a MAX + 1 dall'alto del
    // canvas; la neve scende un pixel oltre, così non resta una fessura fra la neve e il bottone.
    function draw(p) {
      const g = p.g, base = MAX + 1;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, p.n * COL, MAX + 2);
      g.fillStyle = "#FFFFFF";
      for (let i = 0; i < p.n; ) {
        if (p.h[i] < 0.6) { i++; continue; }
        const a = i;
        while (i < p.n && p.h[i] >= 0.6) i++;
        g.beginPath();
        g.moveTo(a * COL, base + 1);
        for (let k = a; k < i; k++) g.lineTo(k * COL + COL / 2, base - p.h[k]);
        g.lineTo(i * COL, base + 1);
        g.fill();
      }
    }

    // Le barre di Safari compaiono e spariscono scorrendo e cambiano l'altezza della finestra: ridimensionato,
    // il canvas si svuota per un fotogramma. Allora l'altezza cresce soltanto; si rifà tutto solo se cambia
    // la larghezza (rotazione, finestra del Mac).
    function size() {
      const nw = innerWidth, nh = nw === w ? Math.max(h, innerHeight) : innerHeight;
      if (nw === w && nh === h) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      w = nw;
      h = nh;
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.height = h + "px";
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
        const s = live.find((s) => f.x >= s.x0 && f.x < s.x0 + s.p.n * COL);
        const i = s ? Math.floor((f.x - s.x0) / COL) : 0;
        if (s && was < s.top - s.p.h[i] && f.y >= s.top - s.p.h[i]) {
          settle(s.p, i, f.r);
          Object.assign(f, flake(true));
        }
        if (f.y > h + 4) Object.assign(f, flake(true));
        g.globalAlpha = f.a;
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, 6.2832);
        g.fill();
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
