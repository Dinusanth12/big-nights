import { test } from "node:test";
import assert from "node:assert/strict";
import { STAT_KEYS } from "../src/scout.js";
import { FORMATIONS, buildPool, candidatesFor, chemistry, squadRating, rng } from "../src/draft.js";

const blank = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));

// A forward record: `goals` is goals and shots per 90 before the /90, so bigger = better.
function fw(id, goals, { team = "A", tournament = "T", minutes = 900 } = {}) {
  const stats = blank();
  stats.npGoals = goals * (minutes / 90);
  stats.npxg = goals * (minutes / 90);
  stats.npShots = goals * (minutes / 90);
  stats.boxReceipts = goals * (minutes / 90);
  return { id, name: `P${id}`, team, tournament, minutes, byGroup: { fw: minutes }, stats };
}

test("formations each have eleven slots with a known group", () => {
  const groups = new Set(["gk", "cb", "fb", "cm", "am", "fw"]);
  for (const [name, slots] of Object.entries(FORMATIONS)) {
    assert.equal(slots.length, 11, `${name} must be eleven`);
    for (const s of slots) assert.ok(groups.has(s.group), `${name} ${s.label} bad group`);
  }
});

test("overall ranks players by their per-90 output and stays in 50-99", () => {
  const recs = [fw(1, 1.0), fw(2, 0.5), fw(3, 0.1)];
  const pool = buildPool(recs, { minMinutes: 100 });
  const fws = pool.fw;
  assert.equal(fws.length, 3);
  assert.deepEqual(fws.map((p) => p.id), [1, 2, 3]); // sorted best first
  assert.ok(fws[0].ovr > fws[2].ovr);
  for (const p of fws) assert.ok(p.ovr >= 50 && p.ovr <= 99);
});

test("minutes threshold drops cameo records", () => {
  const pool = buildPool([fw(1, 1.0, { minutes: 900 }), fw(2, 2.0, { minutes: 50 })], { minMinutes: 450 });
  assert.deepEqual(pool.fw.map((p) => p.id), [1]);
});

test("a player's best-minutes record is the one kept", () => {
  const recs = [fw(1, 1.0, { minutes: 400, tournament: "T1" }), fw(1, 0.2, { minutes: 900, tournament: "T2" })];
  const pool = buildPool(recs, { minMinutes: 100 });
  assert.equal(pool.fw.length, 1);
  assert.equal(pool.fw[0].tournament, "T2");
});

test("candidatesFor returns distinct players, honours taken, and is seed-stable", () => {
  const recs = Array.from({ length: 8 }, (_, i) => fw(i + 1, (8 - i) * 0.2));
  const pool = buildPool(recs, { minMinutes: 100 });
  const a = candidatesFor(pool, "fw", 5, rng(42), new Set([1]));
  const b = candidatesFor(pool, "fw", 5, rng(42), new Set([1]));
  assert.equal(a.length, 5);
  assert.deepEqual(a.map((p) => p.id), b.map((p) => p.id)); // same seed, same draw
  assert.ok(!a.some((p) => p.id === 1)); // taken excluded
  assert.equal(new Set(a.map((p) => p.id)).size, 5); // no repeats
});

test("chemistry counts shared club or tournament links", () => {
  const xi = [
    { team: "A", tournament: "T1", ovr: 80 },
    { team: "A", tournament: "T2", ovr: 80 }, // links via club
    { team: "B", tournament: "T2", ovr: 80 }, // links to #2 via tournament
  ];
  const { score, links } = chemistry(xi);
  assert.equal(links, 2);
  assert.equal(score, Math.round((2 / 3) * 100));
});

test("squad rating is mean overall plus a chemistry bonus, ignoring empty slots", () => {
  const xi = [
    { team: "A", tournament: "T", ovr: 90 },
    { team: "A", tournament: "T", ovr: 80 },
    null,
  ];
  const r = squadRating(xi);
  assert.equal(r.base, 85);
  assert.equal(r.chem, 100);
  assert.equal(r.rating, 89); // 85 + 4
});
