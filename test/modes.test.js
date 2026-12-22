// The three game-mode engines on hand-made records, same style as game.test.js: every number here
// is small enough to check by hand.
import assert from "node:assert/strict";
import test from "node:test";
import { STAT_KEYS } from "../src/scout.js";
import { PROFILE } from "../src/scout.js";
import { blankTeam, scorePick, scoreSideGuess, scoreXI, teamValue, verdict } from "../src/modes.js";

const rec = (minutes, counts) => ({ minutes, stats: { ...Object.fromEntries(STAT_KEYS.map((k) => [k, 0])), ...counts } });
const team = (minutes, counts) => ({ ...blankTeam(), minutes, ...counts });

test("scoreSideGuess: a hit is correct; a miss inside the same era still gets the era right", () => {
  const opts = [
    { key: "pep11", era: "peak" },
    { key: "msn15", era: "peak" },
    { key: "now21", era: "now" },
  ];
  assert.deepEqual(
    { correct: true, eraRight: true },
    (({ correct, eraRight }) => ({ correct, eraRight }))(scoreSideGuess(opts, "pep11", "pep11")),
  );
  const near = scoreSideGuess(opts, "pep11", "msn15");
  assert.equal(near.correct, false);
  assert.equal(near.eraRight, true, "two peak sides share an era");
  const far = scoreSideGuess(opts, "pep11", "now21");
  assert.equal(far.eraRight, false);
  assert.throws(() => scoreSideGuess(opts, "pep11", "nope"), /unknown side/);
});

test("scorePick: on-script when it is the canonical player; gains and losses are the per-90 gaps", () => {
  const keys = PROFILE.am;
  const canonical = { id: 1, slot: "RW", group: "am", rec: rec(90, { npGoals: 1, xa: 0.5, keyPasses: 2, dribbles: 3, npxg: 0.8, progCarries: 4, boxReceipts: 5, pressures: 10 }) };
  const same = scorePick({ id: 1, slot: "RW", group: "am", rec: canonical.rec }, canonical, keys);
  assert.equal(same.onScript, true);
  assert.equal(same.gains.length, 0);
  assert.equal(same.losses.length, 0);

  // A pick that scores more but creates less.
  const pick = { id: 2, slot: "RW", group: "am", rec: rec(90, { npGoals: 2, xa: 0.1, keyPasses: 2, dribbles: 3, npxg: 0.8, progCarries: 4, boxReceipts: 5, pressures: 10 }) };
  const s = scorePick(pick, canonical, keys);
  assert.equal(s.onScript, false);
  assert.deepEqual(s.gains.map((g) => g.key), ["npGoals"]);
  assert.deepEqual(s.losses.map((l) => l.key), ["xa"]);
  assert.equal(s.gains[0].delta, 1, "2.0 minus 1.0 goals per 90");
});

test("scoreXI rolls up on-script count and every gain and loss", () => {
  const canonicals = [
    { id: 1, slot: "RW", group: "am", rec: rec(90, { npGoals: 1 }) },
    { id: 3, slot: "ST", group: "fw", rec: rec(90, { npGoals: 2 }) },
  ];
  const picks = [
    { id: 1, slot: "RW", group: "am", rec: rec(90, { npGoals: 1 }) }, // on script
    { id: 4, slot: "ST", group: "fw", rec: rec(90, { npGoals: 3 }) }, // off script, more goals
  ];
  const out = scoreXI(picks, canonicals, (g) => PROFILE[g]);
  assert.equal(out.onScript, 1);
  assert.equal(out.changed, 1);
  assert.equal(out.gains.length, 1);
  assert.equal(out.gains[0].key, "npGoals");
  assert.throws(() => scoreXI([{ slot: "GK", group: "gk", id: 9, rec: rec(90, {}) }], canonicals, (g) => PROFILE[g]), /no canonical/);
});

test("teamValue: goals per 90 include penalties, final-third completion is a ratio", () => {
  const t = team(180, { npGoals: 2, penGoals: 1, shots: 20, npxg: 3, pressures: 100, finalThirdPasses: 100, finalThirdPassesDone: 75 });
  assert.equal(teamValue(t, "goals90"), 1.5, "3 goals (2 open + 1 pen) over 180 minutes");
  assert.equal(teamValue(t, "shots90"), 10);
  assert.equal(teamValue(t, "finalThirdPassPct"), 0.75);
  assert.ok(Number.isNaN(teamValue(team(0, {}), "goals90")), "no minutes, no number");
});

test("verdict: counts team metrics won and leads with the shirt gap in a plain line", () => {
  const metrics = [
    { key: "goals90", label: "Goals per 90" },
    { key: "npxg90", label: "Expected goals per 90" },
    { key: "shots90", label: "Shots per 90" },
  ];
  const now = team(90, { npGoals: 2, npxg: 1.5, shots: 12 });
  const peak = team(90, { npGoals: 3, npxg: 2.5, shots: 10 });
  const v = verdict(now, peak, metrics, { shirtGap: 6, shirts: 11 });
  assert.equal(v.nowWins, 1, "now only wins shots");
  assert.equal(v.peakWins, 2);
  assert.match(v.line, /clears the bar at 6 of 11 shirts/);
  assert.match(v.line, /wins 1 of 3 team numbers/);

  const level = verdict(now, peak, metrics, { shirtGap: 2, shirts: 4 });
  assert.match(level.line, /draws level/);
  const under = verdict(now, peak, metrics, { shirtGap: 1, shirts: 11 });
  assert.match(under.line, /falls short/);
});
