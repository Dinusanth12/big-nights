import { minuteLabel } from "./stats.js";

// Charts as SVG strings. Colours come from CSS variables (style.css), so one chart works in
// light and dark mode: --club is the club in focus, --opp the other side. Every mark that means
// something carries a data-tip, which site/tooltip.js shows on hover.
//
// Pitch charts draw in StatsBomb yards (120 x 80) through a viewBox, with line widths that do
// not scale. Axis charts draw in pixels.

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const f2 = (x) => x.toFixed(2);
const tip = (text) => ` data-tip="${esc(text)}"`;
const NS = 'xmlns="http://www.w3.org/2000/svg"';
const NOSCALE = 'vector-effect="non-scaling-stroke"';

/** Lines of a full pitch, in yards. */
export function pitchLines() {
  const l = `class="pitch-line" fill="none" ${NOSCALE}`;
  return [
    `<rect class="pitch" x="0" y="0" width="120" height="80"/>`,
    `<rect ${l} x="0" y="0" width="120" height="80"/>`,
    `<line ${l} x1="60" y1="0" x2="60" y2="80"/>`,
    `<circle ${l} cx="60" cy="40" r="10"/>`,
    `<rect ${l} x="0" y="18" width="18" height="44"/>`,
    `<rect ${l} x="102" y="18" width="18" height="44"/>`,
    `<rect ${l} x="0" y="30" width="6" height="20"/>`,
    `<rect ${l} x="114" y="30" width="6" height="20"/>`,
    `<path ${l} d="M18,32.7 A10,10 0 0 1 18,47.3"/>`,
    `<path ${l} d="M102,32.7 A10,10 0 0 0 102,47.3"/>`,
    `<circle class="pitch-dot" cx="12" cy="40" r="0.4"/>`,
    `<circle class="pitch-dot" cx="108" cy="40" r="0.4"/>`,
    `<circle class="pitch-dot" cx="60" cy="40" r="0.4"/>`,
    `<rect class="goal" x="-1.5" y="36" width="1.5" height="8"/>`,
    `<rect class="goal" x="120" y="36" width="1.5" height="8"/>`,
  ].join("");
}

/**
 * Marker radius in yards: area grows with xG. Never under 4 px radius (8 px across), and goals
 * never under 5.5 px, so a low-xG goal still reads as filled.
 */
export function shotRadius(xg, pxPerYd, goal = false) {
  const px = Math.max(goal ? 5.5 : 4, Math.sqrt(Math.max(0, xg)) * 16);
  return px / pxPerYd;
}

const shotTip = (s, side) =>
  `${s.player}, ${minuteLabel(s.minute, s.period)}${side ? `, ${side}` : ""}: ${s.goal ? "goal" : s.outcome.toLowerCase()}, xG ${f2(s.xg)}${s.kind === "Penalty" ? ", penalty" : ""}${s.body === "Head" ? ", header" : ""}`;

function shotMark(s, x, y, cls, pxPerYd, side) {
  const r = shotRadius(s.xg, pxPerYd, s.goal).toFixed(2);
  const kind = s.goal ? `${cls}-fill goal-mark` : `${cls}-stroke miss-mark`;
  return `<circle class="${kind}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" ${NOSCALE}${tip(shotTip(s, side))}/>`;
}

/**
 * Both teams' shots on one pitch: the club attacks right, the opponent left (mirrored), so the
 * side of the pitch tells the teams apart as well as the colour. Filled = goal, ring = no goal.
 */
export function shotMap(final, { width = 760 } = {}) {
  const pxPerYd = width / 124;
  const marks = [...final.shots]
    .sort((a, b) => b.xg - a.xg) // small markers on top of big ones
    .map((s) => (s.team === final.club ? shotMark(s, s.x, s.y, "club", pxPerYd, final.club) : shotMark(s, 120 - s.x, 80 - s.y, "opp", pxPerYd, s.team)));
  const title = `${final.club} and ${final.opponent} shots`;
  return `<svg ${NS} class="chart pitch-chart" viewBox="-2 -2 124 84" width="${width}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${pitchLines()}${marks.join("")}</svg>`;
}

/** Ticks every 15 minutes, plus the end. */
export function minuteTicks(end) {
  const out = [];
  for (let m = 0; m <= end; m += 15) out.push(m);
  return out;
}

export function niceMax(v) {
  if (v <= 0) return 1;
  const step = v <= 1 ? 0.25 : v <= 2.5 ? 0.5 : 1;
  return Math.ceil((v * 1.08) / step) * step;
}

function stepPath(steps, x, y) {
  let d = `M${x(steps[0].t).toFixed(1)},${y(steps[0].xg).toFixed(1)}`;
  for (let i = 1; i < steps.length; i++) {
    d += `H${x(steps[i].t).toFixed(1)}V${y(steps[i].xg).toFixed(1)}`;
  }
  return d;
}

/** Spread label y positions so no two sit closer than `gap`, keeping order. */
export function spread(ys, gap) {
  const order = ys.map((y, i) => [y, i]).sort((a, b) => a[0] - b[0]);
  const placed = order.map(([y]) => y);
  for (let k = 1; k < placed.length; k++) placed[k] = Math.max(placed[k], placed[k - 1] + gap);
  const out = new Array(ys.length);
  order.forEach(([, i], k) => (out[i] = placed[k]));
  return out;
}

/** Cumulative xG for both teams minute by minute, goals marked on the lines. */
export function raceChart(final, { width = 760, height = 280 } = {}) {
  const m = { left: 44, right: 150, top: 34, bottom: 30 };
  const w = width - m.left - m.right;
  const h = height - m.top - m.bottom;
  const teams = [final.club, final.opponent];
  const ymax = niceMax(Math.max(...teams.map((t) => final.race[t].total)));
  const x = (t) => m.left + (Math.min(t, final.end) / final.end) * w;
  const y = (v) => m.top + (1 - v / ymax) * h;
  const cls = (t) => (t === final.club ? "club" : "opp");
  const parts = [];
  const step = ymax <= 1 ? 0.25 : ymax <= 2.5 ? 0.5 : 1;
  for (let v = 0; v <= ymax + 1e-9; v += step) {
    parts.push(`<line class="grid" x1="${m.left}" x2="${m.left + w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`);
    parts.push(`<text class="muted" x="${m.left - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v % 1 ? v.toFixed(2).replace(/0$/, "") : v}</text>`);
  }
  for (const t of minuteTicks(final.end)) parts.push(`<text class="muted" x="${x(t).toFixed(1)}" y="${height - 10}" text-anchor="middle">${t}'</text>`);
  for (const t of [45, 90, 105].filter((t) => t < final.end)) parts.push(`<line class="period" x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${m.top}" y2="${m.top + h}"/>`);
  for (const t of [...teams].reverse()) {
    parts.push(`<path class="${cls(t)}-line" d="${stepPath(final.race[t].steps, x, y)}"/>`);
  }
  const at = (team, t) => {
    let v = 0;
    for (const s of final.race[team].steps) if (s.t <= t + 1e-9) v = s.xg;
    return v;
  };
  for (const g of final.goals) {
    const label = `${g.player}${g.own ? " (own goal)" : ""}, ${minuteLabel(g.minute, g.period)}${g.own ? "" : `, xG ${f2(g.xg)}`}`;
    parts.push(`<circle class="${cls(g.team)}-fill goal-dot" cx="${x(g.t).toFixed(1)}" cy="${y(at(g.team, g.t)).toFixed(1)}" r="5"${tip(`Goal for ${g.team}: ${label}`)}/>`);
  }
  const ends = teams.map((t) => y(final.race[t].total));
  const ly = spread(ends, 16);
  teams.forEach((t, k) => parts.push(`<text class="ink" x="${m.left + w + 10}" y="${(ly[k] + 4).toFixed(1)}">${esc(t)} ${f1(final.race[t].total)}</text>`));
  // Legend, then hover columns: one per minute, each reading out both totals at that minute.
  let lx = m.left;
  for (const t of teams) {
    parts.push(`<line class="${cls(t)}-line" x1="${lx}" x2="${lx + 18}" y1="14" y2="14"/><text class="ink" x="${lx + 24}" y="18">${esc(t)}</text>`);
    lx += 24 + t.length * 7.2 + 22;
  }
  parts.push(`<circle class="ink-fill" cx="${lx + 6}" cy="14" r="5"/><text class="ink" x="${lx + 16}" y="18">Goal</text>`);
  const colW = w / final.end;
  parts.push(`<line class="guide" x1="0" x2="0" y1="${m.top}" y2="${m.top + h}" visibility="hidden"/>`);
  for (let t = 0; t < final.end; t++) {
    const text = `${t + 1}': ${teams.map((team) => `${team} ${f2(at(team, t + 1))}`).join(", ")}`;
    parts.push(`<rect class="hover-col" x="${(m.left + t * colW).toFixed(1)}" y="${m.top}" width="${colW.toFixed(2)}" height="${h}"${tip(text)}/>`);
  }
  const title = `Expected goals over the match, ${final.club} against ${final.opponent}`;
  return `<svg ${NS} class="chart" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${parts.join("")}</svg>`;
}

/**
 * Nudge overlapping circles apart (display only), so two players who stood close keep readable
 * numbers. Each pass moves both circles of an overlapping pair half the overlap, apart.
 */
export function relax(nodes, rounds = 60) {
  const out = nodes.map((n) => ({ ...n }));
  for (let k = 0; k < rounds; k++) {
    let moved = false;
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i];
        const b = out[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d = Math.hypot(dx, dy);
        const need = a.r + b.r;
        if (d >= need) continue;
        if (d < 1e-6) {
          dx = 1;
          dy = 0;
          d = 1;
        }
        const push = (need - Math.hypot(b.x - a.x, b.y - a.y)) / 2;
        a.x -= (dx / d) * push;
        a.y -= (dy / d) * push;
        b.x += (dx / d) * push;
        b.y += (dy / d) * push;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return out;
}

/** Pass network for the club, until its first substitution. */
export function networkChart(net, { width = 760 } = {}) {
  const pxPerYd = width / 124;
  const maxCount = Math.max(1, ...net.edges.map((e) => e.count));
  const maxPasses = Math.max(1, ...net.nodes.map((n) => n.passes));
  const radiusPx = (n) => 9 + Math.sqrt(n.passes / maxPasses) * 9;
  const placed = relax(net.nodes.map((n) => ({ ...n, r: (radiusPx(n) + 1.5) / pxPerYd })));
  const byId = new Map(placed.map((n) => [n.id, n]));
  const edges = net.edges
    .sort((a, b) => a.count - b.count)
    .map((e) => {
      const a = byId.get(e.a);
      const b = byId.get(e.b);
      const sw = (1 + (e.count / maxCount) * 7).toFixed(1);
      return `<line class="edge" x1="${a.x.toFixed(2)}" y1="${a.y.toFixed(2)}" x2="${b.x.toFixed(2)}" y2="${b.y.toFixed(2)}" stroke-width="${sw}" ${NOSCALE}${tip(`${a.name} and ${b.name}: ${e.count} passes`)}/>`;
    });
  const nodes = placed.map((n) => {
    const r = (radiusPx(n) / pxPerYd).toFixed(2);
    const fs = (11 / pxPerYd).toFixed(2);
    return `<g${tip(`${n.name}${n.jersey ? ` (${n.jersey})` : ""}: ${n.passes} passes completed`)}><circle class="club-fill node" cx="${n.x.toFixed(2)}" cy="${n.y.toFixed(2)}" r="${r}" ${NOSCALE}/><text class="node-label" x="${n.x.toFixed(2)}" y="${(n.y + Number(fs) * 0.36).toFixed(2)}" font-size="${fs}" text-anchor="middle">${n.jersey ?? ""}</text></g>`;
  });
  const title = `${net.team} pass network`;
  return `<svg ${NS} class="chart pitch-chart" viewBox="-2 -2 124 84" width="${width}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${pitchLines()}${edges.join("")}${nodes.join("")}</svg>`;
}

/** Goals against xG per season as a dumbbell: ring = xG, dot = goals, line = the gap. */
export function seasonChart(rows, { width = 760, height = 300, goals = "npGoals", xg = "npxg" } = {}) {
  const m = { left: 40, right: 16, top: 34, bottom: 44 };
  const w = width - m.left - m.right;
  const h = height - m.top - m.bottom;
  const ymax = Math.ceil(Math.max(...rows.flatMap((r) => [r[goals], r[xg]])) / 10) * 10 || 10;
  const x = (i) => m.left + (i + 0.5) * (w / rows.length);
  const y = (v) => m.top + (1 - v / ymax) * h;
  const parts = [];
  for (let v = 0; v <= ymax; v += 10) {
    parts.push(`<line class="grid" x1="${m.left}" x2="${m.left + w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`);
    parts.push(`<text class="muted" x="${m.left - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v}</text>`);
  }
  rows.forEach((r, i) => {
    const label = r.season.replace(/^20(\d\d)\/20(\d\d)$/, "$1/$2");
    parts.push(`<text class="muted" x="${x(i).toFixed(1)}" y="${height - 24}" text-anchor="middle">${label}</text>`);
    parts.push(`<line class="gap" x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${y(r[xg]).toFixed(1)}" y2="${y(r[goals]).toFixed(1)}"/>`);
    parts.push(`<circle class="club-stroke xg-ring" cx="${x(i).toFixed(1)}" cy="${y(r[xg]).toFixed(1)}" r="5"/>`);
    parts.push(`<circle class="club-fill" cx="${x(i).toFixed(1)}" cy="${y(r[goals]).toFixed(1)}" r="5"/>`);
    parts.push(`<rect class="hover-col" x="${(x(i) - w / rows.length / 2).toFixed(1)}" y="${m.top}" width="${(w / rows.length).toFixed(1)}" height="${h}"${tip(`${r.season}: ${r[goals]} goals from ${f1(r[xg])} xG, ${r.shots} shots in ${r.apps} games`)}/>`);
  });
  parts.push(`<circle class="club-fill" cx="${m.left + 6}" cy="14" r="5"/><text class="ink" x="${m.left + 16}" y="18">Goals</text>`);
  parts.push(`<circle class="club-stroke xg-ring" cx="${m.left + 80}" cy="14" r="5"/><text class="ink" x="${m.left + 90}" y="18">Expected goals (xG)</text>`);
  const title = "Goals against expected goals by season";
  return `<svg ${NS} class="chart" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="${title}"><title>${title}</title>${parts.join("")}</svg>`;
}

/**
 * One player's shots on the attacking half, drawn upright with the goal at the top, one group
 * per season so the page can filter. The whole pitch is rotated: StatsBomb (x, y) lands at
 * (y, 120 - x), so the attacker's left stays on the left.
 */
export function seasonShotMap(rows, { width = 760, show = null, depth = 59 } = {}) {
  const pxPerYd = width / 84;
  const groups = rows.map((r) => {
    const marks = [...r.shotList].sort((a, b) => b.xg - a.xg).map((s) => {
      const rr = shotRadius(s.xg, pxPerYd, s.goal).toFixed(2);
      const kind = s.goal ? "club-fill goal-mark" : "club-stroke miss-mark";
      const text = `${s.date}, against ${s.opponent}, ${minuteLabel(s.minute, s.period)}: ${s.goal ? "goal" : s.outcome.toLowerCase()}, xG ${f2(s.xg)}${s.kind === "Penalty" ? ", penalty" : ""}${s.kind === "Free Kick" ? ", free kick" : ""}${s.body === "Head" ? ", header" : ""}`;
      return `<circle class="${kind}" cx="${s.x.toFixed(2)}" cy="${s.y.toFixed(2)}" r="${rr}" ${NOSCALE}${tip(text)}/>`;
    });
    const hidden = show && r.season !== show ? ' style="display:none"' : "";
    return `<g class="season" data-season="${esc(r.season)}"${hidden}>${marks.join("")}</g>`;
  });
  const title = "Every shot, goal at the top";
  return `<svg ${NS} class="chart pitch-chart" viewBox="-2 -3 84 ${depth}" width="${width}" role="img" aria-label="${title}"><title>${title}</title><g transform="matrix(0,-1,1,0,0,120)">${pitchLines()}${groups.join("")}</g></svg>`;
}

/** A season match by match: rolling xG for and against, with a marker where the manager changed. */
export function seasonLine(rows, { width = 760, height = 300, window = 6, club = "", change = null } = {}) {
  const m = { left: 40, right: 120, top: 34, bottom: 52 };
  const w = width - m.left - m.right;
  const h = height - m.top - m.bottom;
  const roll = (key) => rows.map((_, i) => {
    const s = rows.slice(Math.max(0, i - window + 1), i + 1);
    return s.reduce((a, r) => a + r[key], 0) / s.length;
  });
  const xf = roll("xgf");
  const xa = roll("xga");
  const ymax = niceMax(Math.max(...xf, ...xa));
  const x = (i) => m.left + (i / (rows.length - 1)) * w;
  const y = (v) => m.top + (1 - v / ymax) * h;
  const line = (vals) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const parts = [];
  const step = ymax <= 2.5 ? 0.5 : 1;
  for (let v = 0; v <= ymax + 1e-9; v += step) {
    parts.push(`<line class="grid" x1="${m.left}" x2="${m.left + w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`);
    parts.push(`<text class="muted" x="${m.left - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v.toFixed(1)}</text>`);
  }
  if (change !== null) {
    parts.push(`<line class="period" x1="${x(change).toFixed(1)}" x2="${x(change).toFixed(1)}" y1="${m.top}" y2="${m.top + h}"/>`);
    parts.push(`<text class="muted" x="${(x(change) + 6).toFixed(1)}" y="${m.top + 12}">${esc(rows[change].manager)} takes over</text>`);
  }
  parts.push(`<path class="opp-line dashed" d="${line(xa)}"/>`);
  parts.push(`<path class="club-line" d="${line(xf)}"/>`);
  const ly = spread([y(xf.at(-1)), y(xa.at(-1))], 16);
  parts.push(`<text class="ink" x="${m.left + w + 10}" y="${(ly[0] + 4).toFixed(1)}">xG for ${f2(xf.at(-1))}</text>`);
  parts.push(`<text class="ink" x="${m.left + w + 10}" y="${(ly[1] + 4).toFixed(1)}">xG against ${f2(xa.at(-1))}</text>`);
  rows.forEach((r, i) => {
    parts.push(`<text class="result r-${r.result}" x="${x(i).toFixed(1)}" y="${height - 30}" text-anchor="middle">${r.result}</text>`);
    if (i % 5 === 0 || i === rows.length - 1) parts.push(`<text class="muted" x="${x(i).toFixed(1)}" y="${height - 12}" text-anchor="middle">${i + 1}</text>`);
    const colW = w / (rows.length - 1);
    parts.push(`<rect class="hover-col" x="${(x(i) - colW / 2).toFixed(1)}" y="${m.top}" width="${colW.toFixed(1)}" height="${h + 26}"${tip(`Game ${i + 1}, ${r.date}: ${r.opponent} (${r.venue === "H" ? "home" : "away"}) ${r.gf}-${r.ga}, xG ${f2(r.xgf)} to ${f2(r.xga)}, ${r.manager}`)}/>`);
  });
  parts.push(`<line class="club-line" x1="${m.left}" x2="${m.left + 18}" y1="14" y2="14"/><text class="ink" x="${m.left + 24}" y="18">${esc(club)} xG for</text>`);
  const lx = m.left + 24 + (club.length + 8) * 7.2 + 20;
  parts.push(`<line class="opp-line dashed" x1="${lx}" x2="${lx + 18}" y1="14" y2="14"/><text class="ink" x="${lx + 24}" y="18">xG against</text>`);
  parts.push(`<line class="guide" x1="0" x2="0" y1="${m.top}" y2="${m.top + h}" visibility="hidden"/>`);
  const title = `${club}, expected goals for and against, ${window}-game average`;
  return `<svg ${NS} class="chart" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${parts.join("")}</svg>`;
}
