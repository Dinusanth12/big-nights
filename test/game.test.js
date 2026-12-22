// Now or Never: metric duels, shirt winners and the XI verdict on hand-made records.
import assert from "node:assert/strict";
import test from "node:test";
import { STAT_KEYS } from "../src/scout.js";
import { lineupVerdict, metricDuel, shirtDuel } from "../src/game.js";

// A record with given per-match-ish raw counts over `minutes`. value() turns these into per 90.
const rec = (minutes, counts) => ({ minutes, stats: { ...Object.fromEntries(STAT_KEYS.map((k) => [k, 0])), ...counts } });

test("metricDuel: higher per-90 leads; equal is a tie; no minutes sits it out", () => {
  const now = rec(90, { npGoals: 1 }); // 1.0 / 90
  const peak = rec(180, { npGoals: 4 }); // 2.0 / 90
  assert.equal(metricDuel(now, peak, "npGoals").lead, "peak");
  assert.equal(metricDuel(peak, now, "npGoals").lead, "now");
  assert.equal(metricDuel(rec(90, { npGoals: 1 }), rec(45, { npGoals: 0.5 }), "npGoals").lead, "tie");
  assert.equal(metricDuel(rec(0, {}), peak, "npGoals").lead, "na");
});

test("metricDuel: pass completion is a ratio, not per 90", () => {
  const now = rec(90, { passes: 100, passesDone: 90 });
  const peak = rec(90, { passes: 100, passesDone: 80 });
  const d = metricDuel(now, peak, "passPct");
  assert.equal(d.pct, true);
  assert.equal(d.lead, "now");
});

test("shirtDuel: the shirt goes to whoever leads more profile metrics", () => {
  // Winger profile; make 'now' clearly the better attacker.
  const now = rec(90, { npGoals: 2, npxg: 1.5, xa: 1, keyPasses: 3, dribbles: 4, progCarries: 6, boxReceipts: 5, pressures: 20 });
  const peak = rec(90, { npGoals: 0, npxg: 0.2, xa: 0.1, keyPasses: 0, dribbles: 0, progCarries: 1, boxReceipts: 1, pressures: 2 });
  const s = shirtDuel({ slot: "RW", group: "am", now, peak });
  assert.equal(s.winner, "now");
  assert.equal(s.nowWins, s.metrics.length);
  assert.equal(s.peakWins, 0);
});

test("shirtDuel: an even split is a tie, not an invented tiebreak", () => {
  const now = rec(90, { npGoals: 2, npxg: 2, xa: 0, keyPasses: 0, dribbles: 0, progCarries: 0, boxReceipts: 0, pressures: 0 });
  const peak = rec(90, { npGoals: 0, npxg: 0, xa: 2, keyPasses: 2, dribbles: 2, progCarries: 2, boxReceipts: 0, pressures: 0 });
  const s = shirtDuel({ slot: "RW", group: "am", now, peak });
  assert.equal(s.nowWins, 2);
  assert.equal(s.peakWins, 4);
  assert.equal(s.winner, "peak");
});

test("lineupVerdict counts decided shirts and ties", () => {
  const v = lineupVerdict([{ winner: "now" }, { winner: "now" }, { winner: "peak" }, { winner: "tie" }]);
  assert.deepEqual(v, { shirts: 4, now: 2, peak: 1, ties: 1 });
});
