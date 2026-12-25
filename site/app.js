// Loaded as a module so the game runs the same tested engine the build uses: src/draft.js for the
// formations, the candidate draw, chemistry, scoring and the match sim, and src/scout.js for the
// metric labels. Both are shipped next to this file by scripts/build.mjs.
import { FORMATIONS, DEFAULT_FORMATION, rng, drawWeighted, flatPool, fit, effectiveOvr, OOP_PENALTY, chemistry, squadRating, squadScore, cpuDraft, simulateMatch } from "./draft.js";
import { ATTRS } from "./roster.js";

// Short position labels for the glow legend and tips.
const POS = { gk: "GK", cb: "CB", fb: "FB", cm: "CM", am: "AM/W", fw: "FW" };
const REROLLS = 3;
// How many candidates stand in the line each time you open a face-down shirt.
const LINE_SIZE = 4;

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

// The reveal draft: every shirt starts face-down. Tap one to reveal a random player from the whole
// pool — not filtered by position — then line him up. Players cover one or more positions, so hover a
// shirt to light up where he fits; drop him anywhere else and he plays out of position for less. Fill
// all eleven, then kick off against a CPU side drafted from the same pool. Wins bank points and a
// streak, kept in localStorage so the record survives a reload.
(() => {
  const section = document.getElementById("game");
  if (!section) return;
  const pool = JSON.parse(section.dataset.pool);
  const allPool = flatPool(pool);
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
  let xi = new Array(slots.length).fill(null); // the revealed player per slot, or null
  let rerolls = REROLLS; // redraws left this draft
  let lastRevealed = -1; // the slot to play the flip on this render
  let slotNodes = []; // the pitch buttons, so a hover can glow others
  let openSlot = -1; // the face-down slot whose pick line is open in the panel, or -1
  let line = []; // the candidates standing in that line
  let lineShown = false; // whether the line has been flipped face-up yet
  let result = null; // the last match once the XI has kicked off

  const takenIds = () => new Set(xi.filter(Boolean).map((p) => p.id));
  const full = () => xi.every(Boolean);
  const inPos = (p, i) => !!p && fit(p, slots[i].group);
  // The XI as it really lines up: players out of position carry their docked overall.
  const lineup = () => xi.map((p, i) => (p ? { ...p, ovr: effectiveOvr(p, slots[i].group) } : null));
  const redraw = () => {
    drawPitch();
    drawPanel();
    drawReadout();
  };

  // The six FUT attributes as "PAC 92" style chips, read straight off the curated card.
  const attrLines = (p, n = ATTRS.length) =>
    ATTRS.map(([key, short]) => (Number.isFinite(p.attrs?.[key]) ? `${short} ${p.attrs[key]}` : null))
      .filter(Boolean)
      .slice(0, n);

  // The FUT stat grid for a card: six labelled attributes coloured on the same ramp as the overall.
  function attrGrid(p, cls = "attr-grid") {
    const grid = el("div", cls);
    for (const [key, short] of ATTRS) {
      const v = p.attrs?.[key];
      if (!Number.isFinite(v)) continue;
      const cell = el("span", "attr");
      const num = el("span", "attr-val", String(v));
      num.style.color = ovrColour(v);
      cell.append(num, el("span", "attr-key", short));
      grid.append(cell);
    }
    return grid;
  }

  function ovrBadge(ovr, cls) {
    const b = el("span", cls, String(ovr));
    b.style.color = ovrColour(ovr);
    return b;
  }

  function drawPitch() {
    pitch.replaceChildren();
    slotNodes = [];
    slots.forEach((slot, i) => {
      const p = xi[i];
      const oop = p && !inPos(p, i);
      const cls = p ? `slot filled${oop ? " oop" : ""}${i === lastRevealed ? " revealing" : ""}` : "slot facedown";
      const node = el("button", cls);
      node.style.left = `${slot.x}%`;
      node.style.bottom = `${slot.y}%`;
      node.append(el("span", "slot-pos", slot.label));
      if (p) {
        node.append(ovrBadge(p.ovr, "slot-ovr"), el("span", "slot-name", p.name), el("span", "slot-team", `${p.team} · ${p.tournament}`));
        node.append(el("span", `slot-fit ${oop ? "out" : "in"}`, oop ? "out of position" : "in position"));
        const where = p.pos.map((g) => POS[g]).join(", ");
        node.dataset.tip = `${p.name} — ${p.team}, ${p.tournament}. Overall ${p.ovr}${oop ? ` (−${OOP_PENALTY} out of position)` : ""}. Plays ${where}. ${attrLines(p).join("  ")}.`;
        node.addEventListener("click", () => (result ? newDraft() : reroll(i)));
        node.addEventListener("pointerenter", () => glowFor(p));
        node.addEventListener("pointerleave", clearGlow);
      } else {
        const open = i === openSlot;
        if (open) node.classList.add("opening");
        node.append(el("span", "slot-face", "?"), el("span", "slot-hint", open ? "In the line" : "Reveal"));
        node.addEventListener("click", () => (result ? newDraft() : openLine(i)));
      }
      slotNodes[i] = node;
      pitch.append(node);
    });
    lastRevealed = -1;
  }

  // Light up every slot the hovered player could line up in, so his versatility reads at a glance.
  function glowFor(p) {
    slots.forEach((slot, j) => fit(p, slot.group) && slotNodes[j]?.classList.add("glow-pos"));
  }
  function clearGlow() {
    for (const n of slotNodes) n?.classList.remove("glow-pos");
  }

  // Open a face-down shirt: draw the line of candidates (kept face-down until the user reveals it),
  // and show it in the panel. Tapping another face-down shirt moves the line to it.
  function openLine(i) {
    if (xi[i]) return;
    openSlot = i;
    line = drawWeighted(allPool, LINE_SIZE, nextRand(), takenIds());
    lineShown = false;
    redraw();
  }

  function closeLine() {
    openSlot = -1;
    line = [];
    lineShown = false;
  }

  // Flip the line face-up so the user can see who is in the running.
  function revealLine() {
    lineShown = true;
    drawPanel();
  }

  // Pick a candidate from the open line into its slot.
  function pickFromLine(p) {
    if (openSlot < 0) return;
    const i = openSlot;
    xi[i] = p;
    lastRevealed = i;
    closeLine();
    redraw();
  }

  function reroll(i) {
    if (!xi[i] || rerolls <= 0) return;
    xi[i] = null;
    rerolls -= 1;
    openLine(i);
  }

  function drawPanel() {
    panel.replaceChildren();
    if (result) return drawResult();
    const revealed = xi.filter(Boolean).length;
    if (full()) {
      const kick = el("button", "kick-btn", "Kick off ⚽");
      kick.addEventListener("click", kickOff);
      panel.append(
        el("p", "draft-step", "Your XI is ready."),
        kick,
        el("p", "draft-hint", `Hover a shirt to see where he can play. Tap one to redraw it (${rerolls} reroll${rerolls === 1 ? "" : "s"} left).`),
      );
      return;
    }
    if (openSlot >= 0 && line.length) {
      drawLine();
      return;
    }
    panel.append(el("p", "draft-step", `Reveal your XI — ${revealed} of ${slots.length}`));
    panel.append(el("p", "draft-hint", "Tap a face-down shirt to bring up its pick line, then click to reveal who is in the running and choose one. Everyone covers one or more positions — hover a card to light up where he fits. Line him up out of position and he plays at a discount."));
    panel.append(el("p", "draft-hint", `Rerolls left: ${rerolls}. Tap a revealed shirt to redraw it.`));
  }

  // The pick line for the open slot: a row of candidate cards, face-down until the user reveals them,
  // then click one to line him up in the shirt.
  function drawLine() {
    const slot = slots[openSlot];
    panel.append(el("p", "draft-step", `The line for ${slot.label}`));
    if (!lineShown) {
      panel.append(el("p", "draft-hint", `${line.length} players are in the line, face-down. Reveal to see who you can pick.`));
      const reveal = el("button", "kick-btn reveal-btn", "Reveal the line");
      reveal.addEventListener("click", revealLine);
      panel.append(reveal);
      const back = el("button", "draft-btn ghost small", "Back");
      back.addEventListener("click", () => {
        closeLine();
        redraw();
      });
      panel.append(back);
      return;
    }
    panel.append(el("p", "draft-hint", "Pick one for the shirt. Hover a card to see where he can play."));
    const list = el("div", "cand-list");
    line.forEach((p, k) => {
      const oop = !fit(p, slot.group);
      const card = el("button", `cand revealed${oop ? " oop" : ""}`);
      card.style.setProperty("--ovr", ovrColour(p.ovr));
      card.style.animationDelay = `${k * 0.06}s`;
      card.dataset.tip = `${p.name} — ${p.team}, ${p.nation ?? p.tournament}. Overall ${p.ovr}${oop ? ` (−${OOP_PENALTY} here)` : ""}. Plays ${p.pos.map((g) => POS[g]).join(", ")}. ${attrLines(p).join("  ")}.`;
      card.append(ovrBadge(p.ovr, "cand-ovr"));
      const body = el("span", "cand-body");
      body.append(el("span", "cand-name", p.name), el("span", "cand-team", `${p.team} · ${p.tournament}`));
      body.append(el("span", "cand-pos", p.pos.map((g) => POS[g]).join(" / ") + (oop ? " — out of position here" : " — in position")));
      body.append(attrGrid(p, "attr-grid cand-attrs"));
      card.append(body);
      card.addEventListener("click", () => pickFromLine(p));
      card.addEventListener("pointerenter", () => glowFor(p));
      card.addEventListener("pointerleave", clearGlow);
      list.append(card);
    });
    panel.append(list);
    const actions = el("div", "line-actions");
    const redrawBtn = el("button", "draft-btn ghost small", "Redraw the line");
    redrawBtn.addEventListener("click", () => openLine(openSlot));
    const back = el("button", "draft-btn ghost small", "Back");
    back.addEventListener("click", () => {
      closeLine();
      redraw();
    });
    actions.append(redrawBtn, back);
    panel.append(actions);
  }

  function drawReadout() {
    const line = lineup();
    const filled = line.filter(Boolean).length;
    readout.replaceChildren();
    if (!filled) {
      readout.append(el("span", "readout-hint", "Reveal your first shirt to start scoring."));
      return;
    }
    const r = squadRating(line);
    const chem = chemistry(line);
    const score = ovrBadge(squadScore(line), "readout-score");
    const inPosN = xi.reduce((a, p, i) => a + (inPos(p, i) ? 1 : 0), 0);
    readout.append(
      score,
      el("span", "readout-label", filled === slots.length ? "squad score" : `score so far (${filled}/${slots.length})`),
      el("span", "readout-chem", `rating ${r.rating} · chemistry ${chem.score} (${chem.links} link${chem.links === 1 ? "" : "s"}) · ${inPosN}/${filled} in position`),
    );
  }

  function kickOff() {
    if (!full()) return;
    const line = lineup();
    const yourRating = squadRating(line).rating;
    const cpu = cpuDraft(pool, slots, nextRand());
    const cpuRating = squadRating(cpu).rating;
    result = { ...simulateMatch(yourRating, cpuRating, nextRand()), yourRating, cpuRating, score: squadScore(line) };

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
    rerolls = REROLLS;
    lastRevealed = -1;
    closeLine();
    redraw();
  }

  function setFormation(name) {
    if (!FORMATIONS[name]) return;
    formation = name;
    slots = FORMATIONS[formation];
    for (const b of fPicks) b.setAttribute("aria-pressed", String(b.dataset.formation === name));
    newDraft();
  }

  // Reveal every face-down shirt at once.
  function autoDraft() {
    result = null;
    closeLine();
    for (let i = 0; i < slots.length; i++) {
      if (xi[i]) continue;
      const [p] = drawWeighted(allPool, 1, nextRand(), takenIds());
      if (p) xi[i] = p;
    }
    lastRevealed = -1;
    redraw();
  }

  for (const b of fPicks) b.addEventListener("click", () => setFormation(b.dataset.formation));
  if (autoBtn) autoBtn.addEventListener("click", autoDraft);
  if (resetBtn) resetBtn.addEventListener("click", newDraft);

  drawScoreboard(false);
  drawPitch();
  drawPanel();
  drawReadout();
})();
