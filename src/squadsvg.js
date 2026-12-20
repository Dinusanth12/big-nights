// Charts for the squad section: the board, one scouting strip per number, and the shot map.
import { pitchLines } from "./svg.js";
import { GROUP_NAMES, METRICS, median, pooled, value } from "./scout.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tip = (text) => ` data-tip="${esc(text)}"`;
const NS = 'xmlns="http://www.w3.org/2000/svg"';
export const clubClass = (club) => (club === "Barcelona" ? "fcb" : "lfc");

/** Formats a metric value: percentages as whole numbers, counts per 90 with the metric's decimals. */
export function fmt(key, v) {
  if (!Number.isFinite(v)) return "n/a";
  const m = METRICS[key];
  return m.pct ? `${Math.round(v * 100)}%` : v.toFixed(m.d);
}

const SLOTS = {
  ST: [40, 16], LW: [14, 34], AM: [40, 40], RW: [66, 34], CM: [27, 64], CM2: [53, 64], CB: [40, 92],
  L1: [27, 138], L2: [53, 138],
};

/** His squad on a vertical pitch, attacking upward, legends on the bench below. */
export function squadBoard(squad) {
  const chips = squad.map((p) => {
    const [x, y] = SLOTS[p.slot];
    const cls = clubClass(p.club);
    const ring = p.id ? `class="chip ${cls}"` : `class="chip chip-empty ${cls}"`;
    const label = `${p.name}, ${p.legend ? `${p.club} legend` : p.club}${p.id ? ": open his scouting file" : ": no free match data yet"}`;
    return `<a href="#scout-${p.key}" class="chip-link" data-player="${p.key}" aria-label="${esc(label)}"><g ${ring}><circle cx="${x}" cy="${y}" r="6.2"/><text class="chip-initial" x="${x}" y="${y + 1.6}" text-anchor="middle">${esc(p.short.slice(0, 2).toUpperCase())}</text></g><text class="chip-name" x="${x}" y="${y + 11}" text-anchor="middle">${esc(p.short)}</text></a>`;
  });
  const title = "His squad: Liverpool and Barcelona favourites, legends on the bench";
  return `<svg ${NS} class="chart board" viewBox="-2 -2 84 154" width="420" role="img" aria-label="${title}"><title>${title}</title>`
    + `<g transform="matrix(0,-1,1,0,0,120)">${pitchLines()}</g>`
    + `<text class="bench-label" x="40" y="127.5" text-anchor="middle">LEGENDS</text>`
    + `<line class="bench-line" x1="6" x2="74" y1="129.5" y2="129.5"/>${chips.join("")}</svg>`;
}

const jitter = (id, band) => ((((Number(id) || 0) * 2654435761) >>> 0) % 1000 / 1000 - 0.5) * band;

/**
 * One row per number: the label and his pooled value on top, then a strip with every peer as a
 * faint dot, the peer median as a tick, and his tournaments as club-coloured dots. Drawn at the
 * width it is shown at, so the text stays readable.
 */
export function profileStrips(fav, mine, peers, keys, shortName = (t) => t, { width = 460 } = {}) {
  const rowH = 50;
  const top = 50;
  const pad = 8;
  const plotW = width - 2 * pad;
  const me = pooled(mine);
  const height = top + keys.length * rowH + 4;
  const rows = keys.map((key, k) => {
    const y0 = top + k * rowH;
    const y = y0 + 32;
    const pv = peers.map((r) => ({ r, v: value(r, key) })).filter((d) => Number.isFinite(d.v));
    const mv = mine.map((r) => ({ r, v: value(r, key) })).filter((d) => Number.isFinite(d.v));
    const pct = METRICS[key].pct;
    const all = [...pv.map((d) => d.v), ...mv.map((d) => d.v)];
    const max = Math.max(pct ? 1 : 0.1, ...all);
    const lo = pct ? Math.min(0.6, ...all) : 0;
    const x = (v) => pad + ((v - lo) / (max - lo || 1)) * plotW;
    const med = median(pv.map((d) => d.v));
    const dots = pv.map(({ r, v }) => `<circle class="peer" cx="${x(v).toFixed(1)}" cy="${(y + jitter(r.id, 12)).toFixed(1)}" r="2.6"${tip(`${r.name} (${r.team}), ${r.tournament}: ${fmt(key, v)}`)}/>`);
    const medTick = Number.isFinite(med) ? `<line class="median" x1="${x(med).toFixed(1)}" x2="${x(med).toFixed(1)}" y1="${y - 9}" y2="${y + 9}"${tip(`Median of the ${pv.length} others: ${fmt(key, med)}`)}/>` : "";
    const his = mv.map(({ r, v }) => `<circle class="club-fill fav" cx="${x(v).toFixed(1)}" cy="${y}" r="6"${tip(`${fav.short}, ${r.tournament}: ${fmt(key, v)} (${Math.round(r.minutes)} minutes)`)}/>`);
    const label = `<text class="ink metric" x="0" y="${y0 + 14}">${esc(METRICS[key].label)}</text>`;
    const val = `<text class="ink metric-val" x="${width}" y="${y0 + 14}" text-anchor="end">${fmt(key, value(me, key))}</text>`;
    const base = `<line class="strip-base" x1="${pad}" x2="${pad + plotW}" y1="${y}" y2="${y}"/>`;
    return `<g>${label}${val}${base}${dots.join("")}${medTick}${his.join("")}</g>`;
  });
  const when = [...new Set(mine.map((r) => shortName(r.tournament)))].join(", ");
  const legend = `<circle class="club-fill" cx="6" cy="12" r="5"/><text class="ink" x="16" y="16">${esc(fav.short)}, ${esc(when)}</text>`
    + `<text class="muted" x="${width}" y="16" text-anchor="end">per 90</text>`
    + `<circle class="peer" cx="6" cy="33" r="3"/><text class="ink" x="16" y="37">other ${esc(GROUP_NAMES[fav.group])}, 270+ minutes</text>`
    + `<line class="median" x1="${width - 82}" x2="${width - 82}" y1="26" y2="40"/><text class="ink" x="${width}" y="37" text-anchor="end">their median</text>`;
  const title = `${fav.name} per 90 minutes against other ${GROUP_NAMES[fav.group]}`;
  return `<svg ${NS} class="chart strips" viewBox="0 0 ${width} ${height}" width="${width}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${legend}${rows.join("")}</svg>`;
}
