// Assembles the site's one page from the summaries in src/stats.js and the charts in src/svg.js.
import { minuteLabel, shortName } from "./stats.js";
import { networkChart, raceChart, seasonChart, seasonLine, seasonShotMap, shotMap } from "./svg.js";
import { squadSection } from "./squadpage.js";
import { draftSection } from "./draftpage.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1);
const f2 = (x) => x.toFixed(2);
// English ordinal: 1st, 2nd, 3rd, 4th... 21st, 22nd, 23rd. The teens (11th-13th) all take "th".
const ordinal = (n) => {
  const t = n % 100;
  const suffix = t >= 11 && t <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return `${n}${suffix}`;
};

// Where each final was played, and one line on how it went. Facts only; the numbers on the
// page come from the data.
export const FINAL_NOTES = {
  2302764: { city: "Istanbul", note: "Three down at half-time, three goals in six minutes after it, then Jerzy Dudek in the shootout." },
  3750200: { city: "Athens", note: "The rematch. Filippo Inzaghi scored twice and Dirk Kuyt's header came in the 89th minute." },
  3750201: { city: "Rome", note: "Samuel Eto'o in the tenth minute, then Lionel Messi with a header." },
  18236: { city: "Wembley", note: "Pedro, Messi and David Villa. Wayne Rooney's equaliser lasted twenty minutes." },
  18242: { city: "Berlin", note: "Ivan Rakitić after four minutes, Álvaro Morata's equaliser, then Luis Suárez and Neymar." },
  18245: { city: "Kyiv", note: "Mohamed Salah went off injured before the half hour. Loris Karius's errors led to two of Madrid's goals, and Gareth Bale's overhead kick was the other." },
  22912: { city: "Madrid", note: "A penalty in the second minute and Divock Origi near the end." },
};

const CLUB_CLASS = { Liverpool: "lfc", Barcelona: "fcb" };

function scoreLine(f) {
  const main = `${f.home} ${f.score[f.home]}-${f.score[f.away]} ${f.away}`;
  if (!f.pens) return main;
  const winner = f.pens[f.club] > f.pens[f.opponent] ? f.club : f.opponent;
  const loser = winner === f.club ? f.opponent : f.club;
  return `${main}, ${winner} won ${f.pens[winner]}-${f.pens[loser]} on penalties`;
}

function goalsTable(f) {
  const rows = f.goals.map((g) => `<tr><td>${minuteLabel(g.minute, g.period)}</td><td>${esc(g.team)}</td><td>${esc(g.player)}${g.own ? " (own goal)" : ""}${g.kind === "Penalty" ? " (penalty)" : ""}${g.body === "Head" ? " (header)" : ""}</td><td class="num">${g.own ? "" : f2(g.xg)}</td></tr>`);
  return `<table><thead><tr><th>Minute</th><th>Team</th><th>Scorer</th><th class="num">xG</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

function shootoutList(f) {
  if (!f.shootout.length) return "";
  const kicks = f.shootout.map((k) => `<li>${esc(k.team)}: ${esc(k.player)} <span class="${k.goal ? "scored" : "missed"}">${k.goal ? "scored" : "missed"}</span></li>`);
  return `<h4>The shootout</h4><ol class="shootout">${kicks.join("")}</ol>`;
}

export function finalPanel(f) {
  const n = FINAL_NOTES[f.id] || { city: f.stadium, note: "" };
  const year = f.date.slice(0, 4);
  const xgLine = `On expected goals it finished ${f.club} ${f1(f.race[f.club].total)}, ${f.opponent} ${f1(f.race[f.opponent].total)}.`;
  const subNote = f.network.until < f.end - 1
    ? `From kick-off to ${f.club}'s first substitution, in the ${ordinal(Math.floor(f.network.until) + 1)} minute.`
    : `${f.club} made no substitution, so this covers the whole match.`;
  return `<article class="final ${CLUB_CLASS[f.club] ?? "lfc"}" id="final-${f.id}" data-final="${f.id}">
<h3>${esc(n.city)} ${year}: ${esc(scoreLine(f))}</h3>
<p class="meta">${esc(f.stadium)} · ${esc(new Date(`${f.date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }))} · ${esc(f.club)} manager ${esc(f.managers.join(", "))}</p>
<p>${esc(n.note)} ${esc(xgLine)}</p>
<h4>Expected goals, minute by minute</h4>
<p class="hint">Each step is a shot, its height the shot's xG. Dots are goals. Hover for the running totals.</p>
${raceChart(f)}
<h4>Every shot</h4>
<p class="hint">${esc(f.club)} attack to the right, ${esc(f.opponent)} to the left. Bigger circles were better chances; filled circles went in.</p>
${shotMap(f)}
<h4>How ${esc(f.club)} passed</h4>
<p class="hint">${esc(subNote)} Each circle sits where that player usually passed and received; thicker lines mean more passes between the pair.</p>
${networkChart(f.network)}
<details><summary>Goals${f.shootout.length ? " and the shootout" : ""}</summary>${goalsTable(f)}${shootoutList(f)}</details>
</article>`;
}

function finalsSection(finals) {
  const ordered = [...finals].sort((a, b) => a.date.localeCompare(b.date));
  const cards = ordered.map((f) => {
    const n = FINAL_NOTES[f.id] || { city: f.stadium };
    const result = f.won ? "won" : "lost";
    return `<button class="pick ${CLUB_CLASS[f.club] ?? "lfc"}" data-show="${f.id}" aria-controls="final-${f.id}"><span class="pick-club">${esc(f.club)}</span><span class="pick-city">${esc(n.city)} ${f.date.slice(0, 4)}</span><span class="pick-result">${result} against ${esc(f.opponent)}</span></button>`;
  });
  const lfc = ordered.filter((f) => f.club === "Liverpool");
  const fcb = ordered.filter((f) => f.club === "Barcelona");
  return `<section id="finals">
<h2>Seven finals</h2>
<p>StatsBomb has published full event data for ${ordered.length} European Cup and Champions League finals these two clubs played: ${lfc.length} for Liverpool, ${fcb.length} for Barcelona. Pick one.</p>
<div class="picks" role="group" aria-label="Choose a final">${cards.join("")}</div>
${ordered.map(finalPanel).join("\n")}
</section>`;
}

function messiSection(rows) {
  const tot = (k) => rows.reduce((a, r) => a + r[k], 0);
  const beat = rows.filter((r) => r.npGoals > r.npxg).length;
  const best = [...rows].sort((a, b) => b.goals - a.goals)[0];
  const table = rows.map((r) => `<tr><td>${esc(r.season)}</td><td class="num">${r.apps}</td><td class="num">${r.shots}</td><td class="num">${r.goals}</td><td class="num">${f1(r.xg)}</td><td class="num">${r.npGoals}</td><td class="num">${f1(r.npxg)}</td><td class="num">${r.penGoals} of ${r.pens}</td></tr>`);
  const options = rows.map((r) => `<option value="${esc(r.season)}"${r.season === best.season ? " selected" : ""}>${esc(r.season)} (${r.goals} goals)</option>`);
  return `<section id="messi" class="fcb">
<h2>Messi in La Liga</h2>
<p>Every league shot Lionel Messi took for Barcelona, from 2004/05 to 2020/21. StatsBomb's set holds ${tot("apps")} of his 520 La Liga games, so it counts ${tot("goals")} goals, two short of the official 474. Without penalties he scored ${tot("npGoals")} from ${f1(tot("npxg"))} expected goals, and he beat his non-penalty xG in ${beat} of ${rows.length} seasons. His biggest year was ${esc(best.season)}: ${best.goals} goals.</p>
<h4>Non-penalty goals against non-penalty xG</h4>
<p class="hint">The line is the gap between what an average finisher would have scored from the same chances and what he did score.</p>
${seasonChart(rows)}
<h4>Where the shots came from</h4>
<p class="hint">Bigger circles were better chances; filled circles went in. It opens on ${esc(best.season)}; pick another season or all of them.</p>
<label class="season-pick">Season <select id="season" data-target="messi-map"><option value="all">All ${rows.length} seasons (${tot("shots")} shots)</option>${options.join("")}</select></label>
<div id="messi-map">${seasonShotMap(rows, { show: best.season })}</div>
<details><summary>Season by season</summary><table><thead><tr><th>Season</th><th class="num">Games</th><th class="num">Shots</th><th class="num">Goals</th><th class="num">xG</th><th class="num">Goals without penalties</th><th class="num">xG without penalties</th><th class="num">Penalties scored</th></tr></thead><tbody>${table.join("")}</tbody></table></details>
</section>`;
}

function lfcSection(rows) {
  const found = rows.findIndex((r) => /Klopp/.test(r.manager));
  const change = found > 0 ? found : null;
  const split = (rs) => {
    const n = rs.length || 1;
    const pts = rs.reduce((a, r) => a + (r.result === "W" ? 3 : r.result === "D" ? 1 : 0), 0);
    return { n: rs.length, pts, ppg: pts / n, xgf: rs.reduce((a, r) => a + r.xgf, 0) / n, xga: rs.reduce((a, r) => a + r.xga, 0) / n };
  };
  const before = split(change === null ? rows : rows.slice(0, change));
  const after = split(change === null ? [] : rows.slice(change));
  const all = split(rows);
  const line = (name, s) => `<tr><td>${esc(name)}</td><td class="num">${s.n}</td><td class="num">${s.pts}</td><td class="num">${f2(s.ppg)}</td><td class="num">${f2(s.xgf)}</td><td class="num">${f2(s.xga)}</td></tr>`;
  const matches = rows.map((r, i) => `<tr><td class="num">${i + 1}</td><td>${esc(r.date)}</td><td>${esc(r.opponent)}</td><td>${r.venue === "H" ? "Home" : "Away"}</td><td class="num">${r.gf}-${r.ga}</td><td class="num">${f2(r.xgf)}</td><td class="num">${f2(r.xga)}</td><td>${esc(shortName(r.manager))}</td></tr>`);
  return `<section id="klopp" class="lfc">
<h2>Liverpool 2015/16: the season Klopp arrived</h2>
<p>Brendan Rodgers managed the first ${before.n} league games. Jürgen Klopp took over in October and his first match was a 0-0 at Tottenham. Liverpool finished eighth with ${all.pts} points. Under Klopp the expected goals they created went from ${f2(before.xgf)} a game to ${f2(after.xgf)}, and the expected goals they allowed went from ${f2(before.xga)} to ${f2(after.xga)}.</p>
<h4>Expected goals for and against, six-game average</h4>
<p class="hint">Letters along the bottom are results: W, D, L. Hover a game for the score.</p>
${seasonLine(rows, { club: "Liverpool", change })}
<table><thead><tr><th>Manager</th><th class="num">Games</th><th class="num">Points</th><th class="num">Points per game</th><th class="num">xG for per game</th><th class="num">xG against per game</th></tr></thead><tbody>${line("Brendan Rodgers", before)}${line("Jürgen Klopp", after)}</tbody></table>
<details><summary>All ${rows.length} games</summary><table><thead><tr><th class="num">#</th><th>Date</th><th>Opponent</th><th>Venue</th><th class="num">Score</th><th class="num">xG for</th><th class="num">xG against</th><th>Manager</th></tr></thead><tbody>${matches.join("")}</tbody></table></details>
</section>`;
}

export function renderPage({ finals, messi, lfc, scout = null, draft = null, built, repoUrl = "" }) {
  const lede = draft
    ? "Draft an all-time XI, one shirt at a time, from real players rated only on what they did in StatsBomb open data. Then the receipts: seven finals, every Messi league shot, and the season Klopp arrived. Every dot is a shot, sized by its expected goals (xG): the share of shots from that spot, in that situation, that an average player scores."
    : "Liverpool and Barcelona, shot by shot. Every dot on this page is a shot, sized by its expected goals (xG): the share of shots from that spot, in that situation, that an average player scores.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Big Nights: the side you watch now against the greatest version of your club</title>
<meta name="description" content="A game for Liverpool and Barcelona fans: the current side against the greatest version each club ever fielded, from StatsBomb open data. Then the receipts: seven Champions League finals, Messi's La Liga shots and Liverpool's 2015/16 season.">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header>
<h1>Big Nights</h1>
<p class="lede">${lede}</p>
<nav>${draft ? '<a href="#game">The draft</a>' : ""}${scout ? '<a href="#squad">The squad</a>' : ""}<a href="#finals">Seven finals</a><a href="#messi">Messi in La Liga</a><a href="#klopp">Liverpool 2015/16</a><a href="#about">About the data</a></nav>
</header>
<main>
${draft ? draftSection(draft) : ""}
${draft ? '<section id="receipts-intro"><h2>The receipts</h2><p>Where the draft gets its big nights: the finals these two clubs played, every league shot Messi took for Barcelona, and the season Klopp walked into at Liverpool.</p></section>' : ""}
${scout ? squadSection(scout) : ""}
${finalsSection(finals)}
${messiSection(messi)}
${lfcSection(lfc)}
<section id="about">
<h2>About the data</h2>
<p class="credit"><img src="statsbomb-logo.png" alt="StatsBomb" width="180"><span>All match data comes from <a href="https://github.com/statsbomb/open-data">StatsBomb open data</a>, and the xG values are StatsBomb's own. The data is not stored on this site or in its code: the build reads it from StatsBomb's public repository and keeps only these charts.</span></p>
<p>xG is a probability, so a 0.30 chance goes in about three times in ten. Adding a team's xG gives the goals an average side would expect from the same chances. Penalties sit near 0.78, and shootout kicks count toward no one's xG.</p>
<p>An unofficial fan project, not affiliated with Liverpool FC, FC Barcelona or StatsBomb.${repoUrl ? ` <a href="${esc(repoUrl)}">Source code</a>.` : ""} Built ${esc(built)}.</p>
</section>
</main>
<div id="tip" role="status" hidden></div>
<script type="module" src="app.js"></script>
</body>
</html>
`;
}
