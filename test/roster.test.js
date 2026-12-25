import { test } from "node:test";
import assert from "node:assert/strict";
import { ROSTER, ATTRS, rosterId, rosterPool } from "../src/roster.js";
import { FORMATIONS, flatPool, drawWeighted, fit, effectiveOvr, OOP_PENALTY, cpuDraft, rng } from "../src/draft.js";

const GROUPS = ["gk", "cb", "fb", "cm", "am", "fw"];
const ATTR_KEYS = ATTRS.map(([k]) => k);

test("the curated roster is a good size and every card is well-formed", () => {
  assert.ok(ROSTER.length >= 70, `roster should be ~70-90, got ${ROSTER.length}`);
  const names = new Set();
  for (const p of ROSTER) {
    assert.ok(p.name && typeof p.name === "string", "a name");
    assert.ok(!names.has(p.name), `duplicate player ${p.name}`);
    names.add(p.name);
    assert.ok(Array.isArray(p.pos) && p.pos.length, `${p.name} needs positions`);
    for (const g of p.pos) assert.ok(GROUPS.includes(g), `${p.name} bad group ${g}`);
    assert.ok(p.club && p.nation, `${p.name} needs club and nation`);
    for (const k of ["overall", ...ATTR_KEYS]) {
      assert.ok(Number.isInteger(p[k]) && p[k] >= 0 && p[k] <= 99, `${p.name}.${k} must be 0-99, got ${p[k]}`);
    }
  }
});

test("every position group has enough primes to fill an XI slot for it", () => {
  const pool = rosterPool();
  // The whole flat pool covers each group through players' secondary positions too.
  for (const g of GROUPS) {
    const coverage = flatPool(pool).filter((p) => fit(p, g)).length;
    assert.ok(coverage >= 4, `only ${coverage} players can play ${g}`);
  }
});

test("rosterPool keys by group, sorts best first, and carries the six attributes", () => {
  const pool = rosterPool();
  assert.deepEqual(Object.keys(pool).sort(), GROUPS.slice().sort());
  for (const g of GROUPS) {
    const list = pool[g];
    assert.ok(list.length, `${g} is empty`);
    for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].ovr >= list[i].ovr, `${g} not sorted`);
    for (const p of list) {
      assert.equal(p.group, g, "main group matches the bucket");
      assert.equal(p.team && typeof p.team, "string");
      assert.equal(p.tournament && typeof p.tournament, "string");
      for (const k of ATTR_KEYS) assert.ok(Number.isFinite(p.attrs[k]), `${p.name} missing ${k}`);
    }
  }
});

test("Messi is carded as a Barcelona prime and plays as a winger and forward", () => {
  const messi = flatPool(rosterPool()).find((p) => p.name === "Lionel Messi");
  assert.ok(messi, "Messi is in the pool");
  assert.equal(messi.team, "Barcelona");
  assert.equal(messi.tournament, "Argentina");
  assert.ok(messi.ovr >= 95, "a prime overall");
  assert.ok(fit(messi, "am") && fit(messi, "fw"), "covers winger and striker");
});

test("rosterId is stable and collision-free across the roster", () => {
  const ids = ROSTER.map((p) => rosterId(p.name));
  assert.equal(new Set(ids).size, ids.length, "no id collisions");
  assert.equal(rosterId("Lionel Messi"), rosterId("Lionel Messi"), "stable");
});

test("fit and effectiveOvr dock a player lined up out of position", () => {
  const p = { ovr: 90, pos: ["fw"] };
  assert.ok(fit(p, "fw"));
  assert.ok(!fit(p, "gk"));
  assert.equal(effectiveOvr(p, "fw"), 90, "full in position");
  assert.equal(effectiveOvr(p, "gk"), 90 - OOP_PENALTY, "docked out of position");
});

test("the reveal line draw is weighted, distinct, seed-stable and honours taken cards", () => {
  const all = flatPool(rosterPool());
  const taken = new Set([all[0].id]);
  const a = drawWeighted(all, 4, rng(99), taken);
  const b = drawWeighted(all, 4, rng(99), taken);
  assert.equal(a.length, 4, "a full line of candidates");
  assert.deepEqual(a.map((p) => p.id), b.map((p) => p.id), "same seed, same line");
  assert.equal(new Set(a.map((p) => p.id)).size, 4, "no repeats in a line");
  assert.ok(!a.some((p) => p.id === all[0].id), "a taken card never appears");
});

test("a full XI of real primes can be drafted from the roster in every formation", () => {
  const pool = rosterPool();
  for (const [name, slots] of Object.entries(FORMATIONS)) {
    const xi = cpuDraft(pool, slots, rng(5));
    assert.equal(xi.length, 11, `${name} must field eleven`);
    assert.ok(xi.every(Boolean), `${name}: every slot filled with a real player`);
    assert.equal(new Set(xi.map((p) => p.id)).size, 11, `${name}: no player used twice`);
  }
});
