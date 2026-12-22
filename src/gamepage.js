// The game section: the side you watch now against the greatest version of the same club, played as
// four short modes. build.mjs precomputes every number (src/game.js and src/modes.js, both tested),
// so this file only lays out the HTML and hands the numbers to site/app.js as JSON. The Guess the
// Side charts are server-rendered SVG, name-stripped, hidden until a guess is made.
//
// No tiers and no score out of anything: the headline is one plain number (shirts the current side
// takes, out of the shirts the data can decide), a guess is right or wrong, a metric is won or lost.
import { networkChart, shotMap } from "./svg.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// JSON goes into a single-quoted attribute, so the apostrophe in "Klopp's" has to be escaped too.
const attr = (s) => esc(s).replace(/'/g, "&#39;");
const CLUB_CLASS = { Liverpool: "lfc", Barcelona: "fcb" };

/** The pre-rendered, name-stripped charts for one Guess the Side option. */
function sideCharts(side) {
  return `<div class="side-charts">
<h5>How they passed</h5>
<p class="hint">Each circle sits where a shirt usually passed and received; thicker lines mean more passes between the pair. Shirt numbers are shown; names are not.</p>
${networkChart(side.chart.network)}
<h5>Every shot</h5>
<p class="hint">This team attacks to the right. Bigger circles were better chances; filled circles went in.</p>
${shotMap(side.chart)}</div>`;
}

/** One club's whole game: the modes are driven by app.js from the JSON; the charts ship pre-drawn. */
function clubGame(g) {
  const cls = CLUB_CLASS[g.club] ?? "lfc";
  // One hidden chart block per Guess the Side option, keyed by the option so app.js can show one.
  const charts = g.sides.map((s, i) => `<div class="side-chart" data-side="${esc(s.key)}" data-i="${i}" hidden>${sideCharts(s)}</div>`).join("\n");
  return `<div class="club-game ${cls}" data-club="${esc(g.club)}" data-game='${attr(JSON.stringify(gamePayload(g)))}' hidden>
<p class="game-current">For ${esc(g.club)}, "now" is the newest free StatsBomb football: ${esc(g.current.players)} for the players, ${esc(g.current.club)} for the team numbers. No live or paid data.</p>
<p class="game-headline" aria-live="polite"></p>

<article class="mode" data-mode="now-or-never">
<h3>1. Now or Never</h3>
<p>Shirt by shirt, the player you watch now against the greatest version in that shirt. Reveal who takes it.</p>
<div class="mode-body"></div>
</article>

<article class="mode" data-mode="guess-the-side">
<h3>2. Guess the Side</h3>
<p>One of this club's sides, with the names stripped off. Read the shape and the shots, then call it.</p>
<div class="mode-body"></div>
<div class="side-charts-wrap">${charts}</div>
</article>

<article class="mode" data-mode="peak-xi">
<h3>3. Build the Peak XI</h3>
<p>For each shirt, keep the current player or bring back the legend. See what each swap wins and loses per 90.</p>
<div class="mode-body"></div>
</article>

<article class="mode" data-mode="the-verdict">
<h3>4. The Verdict</h3>
<p>The whole side now against its best-ever self, across the team numbers. One plain line at the end.</p>
<div class="mode-body"></div>
</article>
</div>`;
}

/** The numbers app.js needs, kept small: no raw records, only the decided rows. */
function gamePayload(g) {
  return {
    club: g.club,
    peakName: g.peakName,
    peakBlurb: g.peakBlurb,
    current: g.current,
    headline: g.headline,
    duels: g.duels.map((d) => ({
      label: d.label,
      nowName: d.nowName,
      peakName: d.peakName,
      era: d.era,
      winner: d.winner,
      nowWins: d.nowWins,
      peakWins: d.peakWins,
      metrics: d.metrics.map((m) => ({ label: m.label, now: round(m.now, m.d), peak: round(m.peak, m.d), lead: m.lead, pct: m.pct })),
    })),
    xi: g.xiShirts.map((s) => ({
      label: s.label,
      nowName: s.nowName,
      peakName: s.peakName,
      gains: s.gains.map(rowNums),
      losses: s.losses.map(rowNums),
    })),
    verdict: {
      line: g.verdict.line,
      nowWins: g.verdict.nowWins,
      peakWins: g.verdict.peakWins,
      ties: g.verdict.ties,
      rows: g.verdict.rows.map((r) => ({ label: r.label, now: round(r.now, r.d), peak: round(r.peak, r.d), lead: r.lead, pct: !!r.pct })),
    },
    sides: g.sides.map((s) => ({ key: s.key, name: s.name, era: s.era, opponent: s.opponentReveal, date: s.date })),
  };
}

const round = (x, d = 1) => (Number.isFinite(x) ? Number(x.toFixed(d ?? 1)) : null);
const rowNums = (r) => ({ label: r.label, pick: round(r.pick, r.pct ? 3 : 2), canonical: round(r.canonical, r.pct ? 3 : 2), delta: round(r.delta, r.pct ? 3 : 2), pct: !!r.pct });

/** The whole game section: a club picker, then one hidden block per club. */
export function gameSection(game) {
  const clubs = Object.values(game);
  const buttons = clubs.map((g, i) => `<button class="club-pick ${CLUB_CLASS[g.club] ?? "lfc"}" data-club="${esc(g.club)}" aria-pressed="${i === 0}"><span class="club-pick-name">${esc(g.club)}</span><span class="club-pick-peak">now against ${esc(g.peakName)}</span></button>`).join("");
  return `<section id="game">
<h2>The game</h2>
<p>The side you watch now against the greatest version your club ever fielded, played as four short rounds. Pick a club. Every number comes from StatsBomb open data; "now" means the newest free data there is, labelled with its date, never anything live or paid.</p>
<div class="club-picks" role="group" aria-label="Choose a club">${buttons}</div>
${clubs.map(clubGame).join("\n")}
</section>`;
}
