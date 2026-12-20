// The squad section: his favourites on a board, a scouting file each, and a head-to-head.
import { GROUP_NAMES, METRICS, PROFILE, SQUAD, TOURNAMENTS, mainGroup, peersFor, pooled, value } from "./scout.js";
import { clubClass, fmt, profileStrips, squadBoard } from "./squadsvg.js";
import { minuteLabel } from "./stats.js";
import { seasonShotMap } from "./svg.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const shortOf = (name) => TOURNAMENTS.find((t) => t.name === name)?.short || name;
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;
export const H2H_KEYS = ["npGoals", "npxg", "xa", "keyPasses", "dribbles", "progCarries", "progPasses", "pressures", "recoveries", "tackles", "interceptions", "aerials"];

/** Crop a shot map to the deepest shot, so close-range shooters do not get an empty half. */
export const depthFor = (shots) => Math.min(59, Math.max(26, Math.ceil(120 - Math.min(...shots.map((s) => s.x))) + 6));

function shotRows(shots, names) {
  return names.map((n) => ({ season: n, shotList: shots.filter((s) => s.tournament === n) })).filter((r) => r.shotList.length);
}

/** Text for the least likely goal he scored in a set of shots, or "". */
export function unlikeliest(shots) {
  const goals = shots.filter((s) => s.goal && s.kind !== "Penalty");
  if (!goals.length) return "";
  const g = goals.sort((a, b) => a.xg - b.xg)[0];
  const stage = g.stage && !/Regular Season/.test(g.stage) ? `, ${g.stage.toLowerCase()}` : "";
  return `His least likely goal here: ${g.xg.toFixed(2)} xG against ${g.opponent} at ${g.tournament}${stage}, ${minuteLabel(g.minute, g.period)}.`;
}

/** His group is where he played most minutes at his tournaments; the config is only the fallback. */
export function withGroup(fav, records) {
  const by = {};
  for (const r of records) {
    if (r.id !== fav.id || !fav.tournaments.includes(r.tournament)) continue;
    for (const [g, v] of Object.entries(r.byGroup)) by[g] = (by[g] || 0) + v;
  }
  return Object.keys(by).length ? { ...fav, group: mainGroup(by) } : fav;
}

function fileFor(favIn, scout) {
  const fav = withGroup(favIn, scout.records);
  const cls = clubClass(fav.club);
  const role = fav.legend ? `${fav.club} legend` : fav.club;
  if (!fav.id) {
    return `<article class="scout ${cls}" id="scout-${fav.key}" data-player="${fav.key}"><h3>${esc(fav.name)}</h3><p class="meta">${esc(role)}, ${esc(GROUP_NAMES[fav.group])}</p><p>${esc(fav.name)} has not played a match in StatsBomb's free data yet. His file fills in on its own when one is released.</p></article>`;
  }
  const { mine, peers } = peersFor(fav, scout.records);
  const me = pooled(mine);
  const shots = scout.shots.get(fav.id) || [];
  const tShots = shots.filter((s) => fav.tournaments.includes(s.tournament));
  const goals = tShots.filter((s) => s.goal).length;
  const pens = tShots.filter((s) => s.goal && s.kind === "Penalty").length;
  const cover = mine.map((r) => `${r.tournament}: ${plural(r.matches, "match", "matches")}, ${Math.round(r.minutes)} minutes`).join(". ");
  const h2h = Object.fromEntries(H2H_KEYS.map((k) => [k, Number(value(me, k).toFixed(3))]));
  const parts = [`<article class="scout ${cls}" id="scout-${fav.key}" data-player="${fav.key}" data-name="${esc(fav.short)}" data-club="${cls}" data-h2h='${esc(JSON.stringify(h2h))}'>`,
    `<h3>${esc(fav.name)}</h3>`,
    `<p class="meta">${esc(role)}. Compared with ${esc(GROUP_NAMES[fav.group])}. ${esc(cover)}.</p>`,
    `<p>${goals ? `${plural(goals, "goal")}${pens ? ` (${pens} from the spot)` : ""} from ${plural(tShots.length, "shot")}` : `No goals from ${plural(tShots.length, "shot")}`} worth ${f1(me.stats.npxg)} expected goals without penalties, and he set up chances worth ${f1(me.stats.xa)} xG for team-mates. ${esc(unlikeliest(tShots))}</p>`,
    profileStrips(fav, mine, peers, PROFILE[fav.group], shortOf)];
  if (tShots.length) {
    parts.push(`<h4>Every shot at ${esc(fav.tournaments.join(" and "))}</h4><p class="hint">Filled circles are goals. Bigger circles were better chances.</p>${seasonShotMap(shotRows(tShots, fav.tournaments), { depth: depthFor(tShots) })}`);
  }
  if (fav.clubSeason && scout.club) {
    const c = scout.club;
    const rec = scout.records.find((r) => r.id === fav.id && r.tournament === c.name);
    const cs = shots.filter((s) => s.tournament === c.name);
    if (rec && cs.length) {
      parts.push(`<h4>${esc(c.team)}, ${esc(c.name)}: the unbeaten season</h4><p>${plural(rec.matches, "match", "matches")}, ${Math.round(rec.minutes)} minutes. ${plural(cs.filter((s) => s.goal).length, "goal")} from ${plural(cs.length, "shot")} worth ${f1(rec.stats.npxg)} non-penalty xG, plus ${f1(rec.stats.xa)} expected assists and ${rec.stats.keyPasses} passes that led to a shot. ${esc(unlikeliest(cs))}</p>${seasonShotMap(shotRows(cs, [c.name]), { depth: depthFor(cs) })}`);
    }
  }
  parts.push("</article>");
  return parts.join("\n");
}

export function squadSection(scout) {
  const withData = SQUAD.filter((p) => p.id);
  const options = (sel) => withData.map((p) => `<option value="${p.key}"${p.key === sel ? " selected" : ""}>${esc(p.name)}</option>`).join("");
  const labels = Object.fromEntries(H2H_KEYS.map((k) => [k, METRICS[k].label]));
  return `<section id="squad">
<h2>The squad</h2>
<p>Your favourites from both clubs on one team sheet, with Messi and Neymar on the bench as legends. Tap a player for his scouting file: every number per 90 minutes, set against everyone who played his position at the same tournaments. StatsBomb's free data stops short of the current season, so the files use the biggest stages it does cover: World Cups, Euros, the Copa América, and Leverkusen's unbeaten year for Wirtz.</p>
<div class="squad-wrap">${squadBoard(SQUAD)}<div class="scout-files">${SQUAD.map((p) => fileFor(p, scout)).join("\n")}</div></div>
<h3 id="h2h-title">Head to head</h3>
<p class="hint">Two players side by side, per 90 minutes across the tournaments in their files. Different positions do different jobs, so read it as a style comparison.</p>
<div class="h2h-pick"><label>Left <select id="h2h-a">${options("yamal")}</select></label><label>Right <select id="h2h-b">${options("raphinha")}</select></label></div>
<div id="h2h" data-labels='${esc(JSON.stringify(labels))}'></div>
</section>`;
}
