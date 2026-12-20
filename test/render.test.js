import assert from "node:assert/strict";
import test from "node:test";
import { renderPage } from "../src/page.js";
import { clubMatches, finalSummary, playerSeasons } from "../src/stats.js";
import { minuteTicks, niceMax, raceChart, relax, seasonShotMap, shotMap, shotRadius, spread } from "../src/svg.js";
import { AWAY, HOME, lineups, match, matchEvents } from "./fixtures.js";

const final = () => finalSummary(match(), matchEvents(), lineups, HOME);
const count = (s, re) => (s.match(re) || []).length;

test("shot map: one marker per shot, opponent mirrored to the left half", () => {
  const svg = shotMap(final());
  assert.equal(count(svg, /<circle class="(club|opp)-(fill|stroke)/g), 3);
  const away = [...svg.matchAll(/<circle class="opp-[a-z]+[^"]*" cx="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.ok(away.every((x) => x < 60), "the opponent attacks left");
  assert.match(svg, /data-tip="Cy Striker, 11&#?[^"]*goal, xG 0.40, header"|data-tip="Cy Striker, 11', Reds: goal, xG 0.40, header"/);
  assert.doesNotMatch(svg, /NaN|undefined/);
});

test("markers never drop under 8 px across, and goals stay visibly filled", () => {
  assert.equal(shotRadius(0, 10) * 10, 4);
  assert.equal(shotRadius(0.01, 10, true) * 10, 5.5);
  assert.ok(shotRadius(0.81, 10) > shotRadius(0.09, 10));
});

test("race chart: goals marked, hover columns per minute, labels kept apart", () => {
  const f = final();
  const svg = raceChart(f);
  assert.equal(count(svg, /goal-dot/g), 3);
  assert.equal(count(svg, /class="hover-col"/g), f.end);
  assert.match(svg, /Goal for Reds: Dee Defender \(own goal\), 61'/);
  assert.match(svg, /Goal for Blues: Dee Defender, 90\+3', xG 0.78/);
  assert.doesNotMatch(svg, /NaN|undefined/);
  assert.deepEqual(spread([100, 105], 16), [100, 116]);
  assert.deepEqual(minuteTicks(120).at(-1), 120);
  assert.equal(niceMax(3.16), 4);
  assert.equal(niceMax(0.3), 0.5);
});

test("relax pushes overlapping nodes apart and leaves spaced ones alone", () => {
  const out = relax([{ x: 10, y: 10, r: 2 }, { x: 11, y: 10, r: 2 }, { x: 50, y: 50, r: 2 }]);
  assert.ok(Math.hypot(out[1].x - out[0].x, out[1].y - out[0].y) >= 4 - 1e-6);
  assert.deepEqual([out[2].x, out[2].y], [50, 50]);
});

test("season shot map hides every season but the one asked for", () => {
  const rows = [{ season: "A", shotList: [] }, { season: "B", shotList: [] }];
  const svg = seasonShotMap(rows, { show: "B" });
  assert.match(svg, /data-season="A" style="display:none"/);
  assert.match(svg, /data-season="B">/);
});

test("the page carries the StatsBomb credit and logo, and no broken numbers", () => {
  const events = new Map([[1, matchEvents()]]);
  const messi = playerSeasons([{ season: "2004/2005", matches: [{ ...match(1), home_team: { home_team_name: "Barcelona" } }] }], events, 11);
  const lfc = clubMatches([match(1), { ...match(1), match_date: "2005-06-01", home_team: { home_team_name: HOME, managers: [{ name: "Jürgen Klopp" }] } }], events, HOME);
  const html = renderPage({ finals: [final()], messi, lfc, built: "2026-12-20", repoUrl: "https://github.com/x/big-nights" });
  assert.match(html, /<img src="statsbomb-logo.png" alt="StatsBomb"/);
  assert.match(html, /StatsBomb open data/);
  assert.match(html, /not affiliated with Liverpool FC, FC Barcelona or StatsBomb/);
  assert.match(html, /href="https:\/\/github.com\/x\/big-nights"/);
  assert.doesNotMatch(html, /NaN|undefined|\[object Object\]/);
  assert.equal(count(html, /<article class="final/g), 1);
  for (const id of ["finals", "messi", "klopp", "about"]) assert.match(html, new RegExp(`id="${id}"`));
});
