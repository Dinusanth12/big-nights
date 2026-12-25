// Loaded as a module so the game runs the same tested engine the build uses: src/draft.js for the
// formations, the candidate draw, chemistry, scoring and the match sim, and src/scout.js for the
// metric labels. Both are shipped next to this file by scripts/build.mjs.
import { FORMATIONS, DEFAULT_FORMATION, rng, candidatesFor, chemistry, squadRating, squadScore, cpuDraft, simulateMatch } from "./draft.js";
import { PROFILE, METRICS } from "./scout.js";

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};

// A hover read-out for the shirts on the pitch. The page plays fine without it.
(() => {
  const tip = document.getElementById("tip");
  if (!tip) return;
  const place = (e) => {
    const pad = 14;
    const r = tip.getBoundingClientRect();
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - pad;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - pad;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  };
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("[data-tip]");
    if (!t) return;
    tip.textContent = t.dataset.tip;
    tip.hidden = false;
    place(e);
  });
  document.addEventListener("pointermove", (e) => {
    if (!tip.hidden) place(e);
  });
  document.addEventListener("pointerout", (e) => {
    const t = e.target.closest("[data-tip]");
    if (!t || t.contains(e.relatedTarget)) return;
    tip.hidden = true;
  });
})();

// The draft game: build an XI one shirt at a time, then kick off against a CPU side drafted from the
// same pool. The pool ships as JSON on the section; the engine (draft.js) does the maths. Wins bank
// points and a streak, kept in localStorage so the record survives a reload.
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
  const sbEls = { points: section.querySelector("#sb-points"), wins: section.querySelector("#sb-wins"), streak: section.querySelector("#sb-streak"), best: section.querySelector("#sb-best") };

  // A colour ramp over the 50-99 overalls: ordinary shirts run warm, elite shirts run green. No
  // tiers or grades, just a smooth scale so the best players read at a glance.
  const ovrColour = (ovr) => `hsl(${12 + ((Math.max(50, Math.min(99, ovr)) - 50) / 49) * 138} 90% 58%)`;

  // Career record, kept across reloads.
  const KEY = "bignights.career.v1";
  const load = () => {
    try {
      return { points: 0, wins: 0, played: 0, streak: 0, bestStreak: 0, best: 0, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
    } catch {
      return { points: 0, wins: 0, played: 0, streak: 0, bestStreak: 0, best: 0 };
    }
  };
  let career = load();
  const saveCareer = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(career));
    } catch {
      /* private mode: the game still plays, the record just will not persist. */
    }
  };
  function drawScoreboard(bump) {
    sbEls.points.textContent = career.points;
    sbEls.wins.textContent = career.wins;
    sbEls.streak.textContent = career.streak;
    sbEls.best.textContent = career.best;
    if (bump) {
      for (const n of Object.values(sbEls)) {
        n.classList.remove("bump");
        void n.offsetWidth; // restart the animation
        n.classList.add("bump");
      }
    }
  }

  // A fresh, independent draw each time, but seeded so one draw is internally stable.
  let seed = Date.now() >>> 0;
  const nextRand = () => rng((seed = (seed + 0x9e3779b1) >>> 0));

  let formation = DEFAULT_FORMATION;
  let slots = FORMATIONS[formation];
  let xi = new Array(slots.length).fill(null); // the drafted player per slot, or null
  let active = 0; // the slot the panel is drafting for
  let result = null; // the last match once the XI has kicked off

  const takenIds = () => new Set(xi.filter(Boolean).map((p) => p.id));
  const firstEmpty = () => xi.findIndex((p) => !p);
  const full = () => xi.every(Boolean);

  // Headline per-90 numbers for a candidate, read straight from his stats (no invented scores).
  const fmt = (p, key) => {
    const m = METRICS[key];
    const v = p.metrics[key];
    if (!Number.isFinite(v)) return null;
    return m.pct ? `${Math.round(v * 100)}% ${m.label.toLowerCase()}` : `${v.toFixed(m.d ?? 1)} ${m.label.toLowerCase()} per 90`;
  };
  const metricLines = (p, n) => (PROFILE[p.group] || []).map((k) => fmt(p, k)).filter(Boolean).slice(0, n);

  function ovrBadge(ovr, cls) {
    const b = el("span", cls, String(ovr));
    b.style.color = ovrColour(ovr);
    return b;
  }

  function drawPitch() {
    pitch.replaceChildren();
    slots.forEach((slot, i) => {
      const p = xi[i];
      const node = el("button", `slot ${p ? "filled" : "empty"}${i === active && !p && !result ? " active" : ""}`);
      node.style.left = `${slot.x}%`;
      node.style.bottom = `${slot.y}%`;
      node.append(el("span", "slot-pos", slot.label));
      if (p) {
        node.append(ovrBadge(p.ovr, "slot-ovr"), el("span", "slot-name", p.name), el("span", "slot-team", `${p.team} · ${p.tournament}`));
        node.dataset.tip = `${p.name} — ${p.team}, ${p.tournament}. Overall ${p.ovr}. ${metricLines(p, 3).join("; ")}.`;
      }
      node.addEventListener("click", () => {
        if (result) newDraft();
        active = i;
        drawPitch();
        drawPanel();
      });
      pitch.append(node);
    });
  }

  function pickPlayer(i, p) {
    xi[i] = p;
    const next = firstEmpty();
    active = next === -1 ? i : next;
    drawPitch();
    drawPanel();
    drawReadout();
  }

  function drawPanel() {
    panel.replaceChildren();
    if (result) return drawResult();
    if (full()) {
      const kick = el("button", "kick-btn", "Kick off ⚽");
      kick.addEventListener("click", kickOff);
      panel.append(el("p", "draft-step", "Your XI is ready."), kick, el("p", "draft-hint", "Or tap a shirt to swap it before you play."));
      return;
    }
    const slot = slots[active];
    panel.append(el("p", "draft-step", `Shirt ${xi.filter(Boolean).length + 1} of ${slots.length} — ${slot.label}`));
    const cands = candidatesFor(pool, slot.group, 5, nextRand(), takenIds());
    if (!cands.length) {
      panel.append(el("p", "draft-hint", "No players left for this position in the pool."));
      return;
    }
    const list = el("div", "cand-list");
    for (const p of cands) {
      const card = el("button", "cand");
      card.style.setProperty("--ovr", ovrColour(p.ovr));
      card.dataset.tip = `${p.team}, ${p.tournament}. Overall ${p.ovr}. ${metricLines(p, 4).join("; ")}.`;
      card.append(ovrBadge(p.ovr, "cand-ovr"));
      const body = el("span", "cand-body");
      body.append(el("span", "cand-name", p.name), el("span", "cand-team", `${p.team} · ${p.tournament}`));
      const stat = metricLines(p, 1)[0];
      if (stat) body.append(el("span", "cand-stat", stat));
      card.append(body);
      card.addEventListener("click", () => pickPlayer(active, p));
      list.append(card);
    }
    panel.append(list);
    const shuffle = el("button", "draft-btn ghost small", "Shuffle these five");
    shuffle.addEventListener("click", drawPanel);
    panel.append(shuffle);
  }

  function drawReadout() {
    const filled = xi.filter(Boolean).length;
    readout.replaceChildren();
    if (!filled) {
      readout.append(el("span", "readout-hint", "Draft your first shirt to start scoring."));
      return;
    }
    const r = squadRating(xi);
    const chem = chemistry(xi);
    const score = ovrBadge(squadScore(xi), "readout-score");
    readout.append(
      score,
      el("span", "readout-label", filled === slots.length ? "squad score" : `score so far (${filled}/${slots.length})`),
      el("span", "readout-chem", `rating ${r.rating} · chemistry ${chem.score} (${chem.links} link${chem.links === 1 ? "" : "s"})`),
    );
  }

  function kickOff() {
    if (!full()) return;
    const yourRating = squadRating(xi).rating;
    const cpu = cpuDraft(pool, slots, nextRand());
    const cpuRating = squadRating(cpu).rating;
    result = { ...simulateMatch(yourRating, cpuRating, nextRand()), yourRating, cpuRating, score: squadScore(xi) };

    career.played += 1;
    career.points += result.points;
    career.best = Math.max(career.best, result.score);
    if (result.result === "win") {
      career.wins += 1;
      career.streak += 1;
      career.bestStreak = Math.max(career.bestStreak, career.streak);
    } else {
      career.streak = 0;
    }
    saveCareer();
    drawScoreboard(true);
    drawPitch();
    drawPanel();
    drawReadout();
    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function drawResult() {
    const word = result.result === "win" ? "You win" : result.result === "loss" ? "You lose" : "Draw";
    const card = el("div", `result-card ${result.result}`);
    card.append(el("p", "result-ft", "Full time"));
    const line = el("p", "result-score");
    line.append(el("span", "rs-you", String(result.you)), el("span", "rs-dash", "–"), el("span", "rs-cpu", String(result.cpu)));
    card.append(line);
    card.append(el("p", "result-word", `${word} · +${result.points} ${result.points === 1 ? "point" : "points"}`));
    card.append(el("p", "result-meta", `Your rating ${result.yourRating} vs CPU ${result.cpuRating}${career.streak > 1 ? ` · ${career.streak} wins in a row` : ""}`));
    const actions = el("div", "result-actions");
    const again = el("button", "kick-btn", "New draft");
    again.addEventListener("click", newDraft);
    const rematch = el("button", "draft-btn ghost", "Rematch same XI");
    rematch.addEventListener("click", () => {
      result = null;
      kickOff();
    });
    actions.append(again, rematch);
    card.append(actions);
    panel.append(card);
  }

  function newDraft() {
    result = null;
    xi = new Array(slots.length).fill(null);
    active = 0;
    drawPitch();
    drawPanel();
    drawReadout();
  }

  function setFormation(name) {
    if (!FORMATIONS[name]) return;
    formation = name;
    slots = FORMATIONS[formation];
    for (const b of fPicks) b.setAttribute("aria-pressed", String(b.dataset.formation === name));
    newDraft();
  }

  function autoDraft() {
    result = null;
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
  if (resetBtn) resetBtn.addEventListener("click", newDraft);

  drawScoreboard(false);
  drawPitch();
  drawPanel();
  drawReadout();
})();
