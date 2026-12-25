import assert from "node:assert/strict";
import test from "node:test";
import { renderPage } from "../src/page.js";
import { rosterPool } from "../src/roster.js";

const page = () => renderPage({ draft: { pool: rosterPool() }, built: "2026-12-25", repoUrl: "https://github.com/x/big-nights" });

test("the page is the draft game and ships the curated prime pool as JSON", () => {
  const html = page();
  assert.match(html, /<section id="game" data-pool='/);
  assert.match(html, /&quot;ovr&quot;/, "the pool JSON is on the section");
  assert.match(html, /&quot;attrs&quot;/, "each card ships its six FUT attributes");
  assert.match(html, /Lionel Messi/, "a recognisable prime is in the shipped pool");
  assert.match(html, /Big Nights/);
  assert.match(html, /id="pitch"/);
  assert.doesNotMatch(html, /NaN|undefined|\[object Object\]/);
});

test("the lede describes the reveal-the-line mechanic and the prime roster", () => {
  const html = page();
  assert.match(html, /pick line/i, "the reveal mechanic is explained");
  assert.match(html, /prime/i, "the roster is sold as all-time primes");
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
