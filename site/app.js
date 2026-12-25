// This file is a module (loaded with type="module") so the draft can import the same tested engine
// the build uses: src/draft.js for the formations, the candidate draw, chemistry and the rating, and
// src/scout.js for the metric labels. Both are shipped next to this file by scripts/build.mjs.
import { FORMATIONS, DEFAULT_FORMATION, rng, candidatesFor, chemistry, squadRating } from "./draft.js";
import { PROFILE, METRICS } from "./scout.js";

// Hover read-outs, the final picker and the season filter. The page works without this file:
// every final shows, every season shows, and the tables carry the numbers.
(() => {
  const tip = document.getElementById("tip");
  let guide = null;

  function place(e) {
    const pad = 14;
    const r = tip.getBoundingClientRect();
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest("[data-tip]");
    if (!el) return;
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    place(e);
    if (el.classList.contains("hover-col")) {
      guide = el.ownerSVGElement.querySelector(".guide");
      if (guide) {
        const x = Number(el.getAttribute("x")) + Number(el.getAttribute("width")) / 2;
        guide.setAttribute("x1", x);
        guide.setAttribute("x2", x);
        guide.setAttribute("visibility", "visible");
      }
    }
  });
  document.addEventListener("pointermove", (e) => {
    if (!tip.hidden) place(e);
  });
  document.addEventListener("pointerout", (e) => {
    const el = e.target.closest("[data-tip]");
    if (!el || el.contains(e.relatedTarget)) return;
    tip.hidden = true;
    if (guide) guide.setAttribute("visibility", "hidden");
  });

  // Final picker: one final at a time, the choice kept in the URL hash.
  const picks = [...document.querySelectorAll(".pick")];
  const finals = [...document.querySelectorAll("article.final")];
  function show(id, scroll) {
    for (const f of finals) f.hidden = f.dataset.final !== id;
    for (const p of picks) p.setAttribute("aria-pressed", String(p.dataset.show === id));
    if (scroll) document.getElementById(`final-${id}`).scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (finals.length) {
    const fromHash = (location.hash.match(/^#final-(\d+)$/) || [])[1];
    show(fromHash && finals.some((f) => f.dataset.final === fromHash) ? fromHash : finals[0].dataset.final, false);
    for (const p of picks) {
      p.addEventListener("click", () => {
        show(p.dataset.show, false);
        history.replaceState(null, "", `#final-${p.dataset.show}`);
      });
    }
  }

  // Season filter for the shot map.
  const select = document.getElementById("season");
  if (select) {
    const groups = [...document.querySelectorAll(`#${select.dataset.target} g.season`)];
    select.addEventListener("change", () => {
      for (const g of groups) g.style.display = select.value === "all" || g.dataset.season === select.value ? "" : "none";
    });
  }
  // Squad: one scouting file at a time, picked from the board, kept in the URL hash.
  const files = [...document.querySelectorAll("article.scout")];
  const chips = [...document.querySelectorAll(".chip-link")];
  function scout(key, scroll) {
    if (!files.some((f) => f.dataset.player === key)) return;
    for (const f of files) f.hidden = f.dataset.player !== key;
    for (const c of chips) c.classList.toggle("on", c.dataset.player === key);
    if (scroll && innerWidth < 900) document.getElementById(`scout-${key}`).scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (files.length) {
    const fromHash = (location.hash.match(/^#scout-([a-z]+)$/) || [])[1];
    scout(fromHash || "yamal", false);
    for (const c of chips) {
      c.addEventListener("click", (e) => {
        e.preventDefault();
        scout(c.dataset.player, true);
        history.replaceState(null, "", `#scout-${c.dataset.player}`);
      });
    }
  }

  // Head to head: two players' per-90 numbers as bars growing out from the middle.
  const h2h = document.getElementById("h2h");
  const selA = document.getElementById("h2h-a");
  const selB = document.getElementById("h2h-b");
  function cell(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function drawH2H() {
    const labels = JSON.parse(h2h.dataset.labels);
    const pick = (key) => document.getElementById(`scout-${key}`);
    const A = pick(selA.value);
    const B = pick(selB.value);
    if (!A || !B) return;
    const a = JSON.parse(A.dataset.h2h);
    const b = JSON.parse(B.dataset.h2h);
    const table = cell("table", "h2h-table");
    const head = cell("tr");
    head.append(cell("th", `num ${A.dataset.club}`, A.dataset.name), cell("th", "", ""), cell("th", "h2h-mid", "per 90"), cell("th", "", ""), cell("th", B.dataset.club, B.dataset.name));
    table.append(head);
    for (const [key, label] of Object.entries(labels)) {
      const va = a[key];
      const vb = b[key];
      const max = Math.max(va, vb) || 1;
      const dec = key === "npGoals" || key === "npxg" || key === "xa" ? 2 : 1;
      const tr = cell("tr");
      const barA = cell("td", `bar-cell left ${A.dataset.club}`);
      const ba = cell("span", "bar");
      ba.style.width = `${(100 * va) / max}%`;
      barA.append(ba);
      const barB = cell("td", `bar-cell ${B.dataset.club}`);
      const bb = cell("span", "bar");
      bb.style.width = `${(100 * vb) / max}%`;
      barB.append(bb);
      tr.append(cell("td", "num", va.toFixed(dec)), barA, cell("td", "h2h-mid", label), barB, cell("td", "", vb.toFixed(dec)));
      table.append(tr);
    }
    h2h.replaceChildren(table);
  }
  if (h2h && selA && selB) {
    selA.addEventListener("change", drawH2H);
    selB.addEventListener("change", drawH2H);
    drawH2H();
  }
})();

// The draft: build an XI one shirt at a time. The pool (one row per position, each with its
// data-backed overall) ships as JSON on the section; the formations, the weighted candidate draw,
// chemistry and the rating all come from src/draft.js, the same module the build tests. This file
// tracks the pitch, draws candidates for the active shirt and keeps the squad rating honest.
(() => {
  const section = document.getElementById("game");
  if (!section) return;
  const pool = JSON.parse(section.dataset.pool);
  const pitch = section.querySelector("#pitch");
  const panel = section.querySelector("#draft-panel");
  const readout = section.querySelector("#squad-readout");
  const fPicks = [...section.querySelectorAll(".formation-pick")];
  const autoBtn = section.querySelector("#draft-auto");
  const resetBtn = section.querySelector("#draft-reset");

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  // A fresh, independent draw each time, but seeded so one draw is internally stable.
  let seed = Date.now() >>> 0;
  const nextRand = () => rng((seed = (seed + 0x9e3779b1) >>> 0));

  let formation = DEFAULT_FORMATION;
  let slots = FORMATIONS[formation];
  let xi = new Array(slots.length).fill(null); // the drafted player per slot, or null
  let active = 0; // the slot the panel is drafting for

  const takenIds = () => new Set(xi.filter(Boolean).map((p) => p.id));
  const firstEmpty = () => xi.findIndex((p) => !p);

  // The two headline metrics for a candidate, read straight from his per-90 numbers (no made-up
  // scores), plus a fuller line for the hover tip.
  const fmt = (p, key) => {
    const m = METRICS[key];
    const v = p.metrics[key];
    if (!Number.isFinite(v)) return null;
    return m.pct ? `${Math.round(v * 100)}% ${m.label.toLowerCase()}` : `${v.toFixed(m.d ?? 1)} ${m.label.toLowerCase()} per 90`;
  };
  const metricLines = (p, n) => (PROFILE[p.group] || []).map((k) => fmt(p, k)).filter(Boolean).slice(0, n);

  function drawPitch() {
    pitch.replaceChildren();
    slots.forEach((slot, i) => {
      const p = xi[i];
      const node = el("button", `slot ${p ? "filled" : "empty"}${i === active && !p ? " active" : ""}`);
      node.style.left = `${slot.x}%`;
      node.style.bottom = `${slot.y}%`;
      node.dataset.slot = String(i);
      const badge = el("span", "slot-pos", slot.label);
      node.append(badge);
      if (p) {
        node.append(el("span", "slot-ovr", String(p.ovr)), el("span", "slot-name", p.name), el("span", "slot-team", `${p.team} · ${p.tournament}`));
        node.dataset.tip = `${p.name} — ${p.team}, ${p.tournament}. Overall ${p.ovr}. ${metricLines(p, 3).join("; ")}.`;
      }
      node.addEventListener("click", () => {
        active = i;
        drawPitch();
        drawPanel();
      });
      pitch.append(node);
    });
  }

  function pickPlayer(i, p) {
    xi[i] = p;
    const nextEmpty = firstEmpty();
    active = nextEmpty === -1 ? i : nextEmpty;
    drawPitch();
    drawPanel();
    drawReadout();
  }

  function drawPanel() {
    panel.replaceChildren();
    const filled = xi.filter(Boolean).length;
    if (filled === slots.length) {
      panel.append(el("p", "draft-hint", "Full XI. Tap any shirt to redraft it, or start over with Reset."));
      return;
    }
    const slot = slots[active];
    panel.append(el("p", "draft-step", `Shirt ${active + 1} of ${slots.length}: ${slot.label}`));
    const cands = candidatesFor(pool, slot.group, 5, nextRand(), takenIds());
    if (!cands.length) {
      panel.append(el("p", "draft-hint", "No players left for this position in the pool."));
      return;
    }
    const list = el("div", "cand-list");
    for (const p of cands) {
      const card = el("button", "cand");
      card.dataset.tip = `${p.team}, ${p.tournament}. Overall ${p.ovr}. ${metricLines(p, 4).join("; ")}.`;
      card.append(el("span", "cand-ovr", String(p.ovr)));
      const body = el("span", "cand-body");
      body.append(el("span", "cand-name", p.name), el("span", "cand-team", `${p.team} · ${p.tournament}`));
      const stat = metricLines(p, 1)[0];
      if (stat) body.append(el("span", "cand-stat", stat));
      card.append(body);
      card.addEventListener("click", () => pickPlayer(active, p));
      list.append(card);
    }
    panel.append(list);
    const skip = el("button", "draft-btn ghost small", "Shuffle these five");
    skip.addEventListener("click", drawPanel);
    panel.append(skip);
  }

  function drawReadout() {
    const filled = xi.filter(Boolean).length;
    const r = squadRating(xi);
    const chem = chemistry(xi);
    if (!filled) {
      readout.textContent = "Draft your first shirt to start the rating.";
      return;
    }
    const done = filled === slots.length;
    readout.replaceChildren(
      el("span", "readout-rating", String(r.rating)),
      el("span", "readout-label", done ? "squad rating" : `rating so far (${filled} of ${slots.length})`),
      el("span", "readout-chem", `${r.base} average overall · chemistry ${chem.score} (${chem.links} link${chem.links === 1 ? "" : "s"})`),
    );
  }

  function setFormation(name) {
    if (!FORMATIONS[name]) return;
    formation = name;
    slots = FORMATIONS[formation];
    xi = new Array(slots.length).fill(null);
    active = 0;
    for (const b of fPicks) b.setAttribute("aria-pressed", String(b.dataset.formation === name));
    drawPitch();
    drawPanel();
    drawReadout();
  }

  function autoDraft() {
    for (let i = 0; i < slots.length; i++) {
      if (xi[i]) continue;
      const cands = candidatesFor(pool, slots[i].group, 5, nextRand(), takenIds());
      if (cands.length) xi[i] = cands[0];
    }
    active = firstEmpty() === -1 ? 0 : firstEmpty();
    drawPitch();
    drawPanel();
    drawReadout();
  }

  for (const b of fPicks) b.addEventListener("click", () => setFormation(b.dataset.formation));
  if (autoBtn) autoBtn.addEventListener("click", autoDraft);
  if (resetBtn) resetBtn.addEventListener("click", () => setFormation(formation));

  drawPitch();
  drawPanel();
  drawReadout();
})();
