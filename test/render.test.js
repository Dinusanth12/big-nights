import assert from "node:assert/strict";
import test from "node:test";
import { renderPage } from "../src/page.js";
import { buildPool } from "../src/draft.js";
import { STAT_KEYS } from "../src/scout.js";

const blank = () => Object.fromEntries(STAT_KEYS.map((k) => [k, 0]));
function fw(id, goals, { team = "A", tournament = "T", minutes = 900 } = {}) {
  const stats = blank();
  stats.npGoals = stats.npxg = stats.npShots = stats.boxReceipts = goals * (minutes / 90);
  return { id, name: `P${id}`, team, tournament, minutes, byGroup: { fw: minutes }, stats };
}

const page = () => {
  const pool = buildPool([fw(1, 1.0), fw(2, 0.5), fw(3, 0.2)], { minMinutes: 100 });
  return renderPage({ draft: { pool }, built: "2026-12-25", repoUrl: "https://github.com/x/big-nights" });
};

test("the page is the draft game and ships the player pool as JSON", () => {
  const html = page();
  assert.match(html, /<section id="game" data-pool='/);
  assert.match(html, /&quot;ovr&quot;/, "the pool JSON is on the section");
  assert.match(html, /Big Nights/);
  assert.match(html, /id="pitch"/);
  assert.doesNotMatch(html, /NaN|undefined|\[object Object\]/);
});

test("the removed sections are gone", () => {
  const html = page();
  for (const id of ["finals", "messi", "klopp", "squad", "receipts-intro"]) {
    assert.doesNotMatch(html, new RegExp(`id="${id}"`), `${id} should be removed`);
  }
});

test("the StatsBomb credit and source link are kept", () => {
  const html = page();
  assert.match(html, /<img src="statsbomb-logo.png" alt="StatsBomb"/);
  assert.match(html, /StatsBomb open data/);
  assert.match(html, /not affiliated with StatsBomb/);
  assert.match(html, /href="https:\/\/github.com\/x\/big-nights"/);
});
