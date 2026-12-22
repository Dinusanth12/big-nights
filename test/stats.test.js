import assert from "node:assert/strict";
import test from "node:test";
import {
  clubMatches, endMinute, finalSummary, goalsOf, minuteLabel, nicknames, passNetwork, playerSeasons, rolling, shootoutOf, shortName, shotsOf, teamMatchTotals, xgRace,
} from "../src/stats.js";
import { AWAY, HOME, lineups, match, matchEvents } from "./fixtures.js";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

test("shots leave out the shootout and keep what the charts need", () => {
  const shots = shotsOf(matchEvents());
  assert.equal(shots.length, 3, "the period-5 kick is not a shot for xG");
  assert.deepEqual(shots.map((s) => s.team), [HOME, AWAY, AWAY]);
  assert.equal(shots[0].goal, true);
  close(shots[0].t, 10.5);
  assert.equal(shots[0].body, "Head");
  assert.equal(shots[2].kind, "Penalty");
});

test("goals include own goals, credited to the other side, in time order", () => {
  const goals = goalsOf(matchEvents(), [HOME, AWAY]);
  assert.deepEqual(goals.map((g) => [g.team, g.player, g.own]), [[HOME, "Cy Striker", false], [HOME, "Dee Defender", true], [AWAY, "Dee Defender", false]]);
});

test("the shootout is its own list", () => {
  assert.deepEqual(shootoutOf(matchEvents()), [{ team: HOME, player: "Bea Back", goal: false }]);
});

test("xG race steps up at each shot and runs to the end", () => {
  const race = xgRace(shotsOf(matchEvents()), [HOME, AWAY], 95);
  assert.deepEqual(race[HOME].steps.map((s) => s.xg), [0, 0.4, 0.4]);
  close(race[AWAY].total, 0.88);
  assert.equal(race[AWAY].steps.at(-1).t, 95);
});

test("endMinute is at least 90 and rounds the last event up", () => {
  assert.equal(endMinute(matchEvents()), 93, "minute 92:10 rounds up; the shootout does not count");
  assert.equal(endMinute([{ period: 1, minute: 10, second: 0 }]), 90);
});

test("minute labels say stoppage time the way people do", () => {
  assert.equal(minuteLabel(96, 2), "90+7'");
  assert.equal(minuteLabel(44, 1), "45'");
  assert.equal(minuteLabel(45, 1), "45+1'");
  assert.equal(minuteLabel(53, 2), "54'");
  assert.equal(minuteLabel(110, 4), "111'");
});

test("pass network: completed passes only, until the first substitution, edges either way", () => {
  const net = passNetwork(matchEvents(), HOME, new Map(), 1);
  assert.equal(net.until, 40);
  assert.equal(net.formation, 433);
  const pair = net.edges.find((e) => e.a === 1 && e.b === 2);
  assert.equal(pair.count, 2, "1->2 and 2->1 count together; the pass after the sub does not");
  assert.equal(net.edges.find((e) => e.a === 2 && e.b === 3).count, 1, "the incomplete pass is left out");
  const back = net.nodes.find((n) => n.id === 2);
  assert.equal(back.passes, 2);
  assert.equal(back.jersey, 4);
  close(back.x, (30 + 30 + 32) / 3, 1e-9);
  assert.equal(passNetwork(matchEvents(), HOME, new Map(), 2).edges.length, 1, "minEdge drops thin links");
});

test("finalSummary: score, winner and nicknames", () => {
  const f = finalSummary(match(), matchEvents(), lineups, HOME);
  assert.deepEqual(f.score, { [HOME]: 2, [AWAY]: 1 });
  assert.equal(f.won, true);
  assert.equal(f.opponent, AWAY);
  assert.deepEqual(f.pens, { [HOME]: 0, [AWAY]: 0 });
  assert.deepEqual(f.managers, ["Rafa"]);
  assert.equal(f.goals[0].player, "Cy Striker");
  assert.equal(nicknames(lineups).get(2), "Beatrice Back", "no nickname falls back to the name");
});

test("finalSummary: a level score is settled by the shootout", () => {
  const events = matchEvents().filter((e) => e.type.name !== "Own Goal Against");
  events.push({ id: "k1", period: 5, minute: 121, second: 0, type: { name: "Shot" }, team: { name: AWAY }, player: { id: 11, name: "Dee Defender" }, shot: { statsbomb_xg: 0.78, outcome: { name: "Goal" } } });
  const f = finalSummary({ ...match(), home_score: 1, away_score: 1 }, events, [], HOME);
  assert.deepEqual(f.score, { [HOME]: 1, [AWAY]: 1 });
  assert.deepEqual(f.pens, { [HOME]: 0, [AWAY]: 1 });
  assert.equal(f.won, false);
});

test("playerSeasons counts only games the player was in, and splits penalties", () => {
  const events = new Map([[1, matchEvents()], [2, matchEvents().filter((e) => e.type.name !== "Starting XI")]]);
  const rows = playerSeasons([{ season: "2004/2005", matches: [{ ...match(1), home_team: { home_team_name: "Barcelona" } }, { ...match(2), home_team: { home_team_name: "Barcelona" } }] }], events, 11);
  const r = rows[0];
  assert.equal(r.apps, 1, "match 2 has no line-up with him");
  assert.equal(r.shots, 2);
  assert.equal(r.goals, 1);
  assert.equal(r.npGoals, 0);
  close(r.npxg, 0.1);
  assert.equal(r.penGoals, 1);
  assert.equal(r.shotList[0].opponent, AWAY);
});

test("clubMatches reads the club's side and the manager", () => {
  const rows = clubMatches([match(1)], new Map([[1, matchEvents()]]), AWAY);
  assert.deepEqual(rows[0], { date: "2005-05-25", opponent: HOME, venue: "A", gf: 1, ga: 2, result: "L", xgf: 0.88, xga: 0.4, manager: "Other Manager" });
});

test("teamMatchTotals: goals with penalties, pressing proxy, and passes into the final third", () => {
  const t = teamMatchTotals(matchEvents(), HOME);
  assert.equal(t.shots, 1, "only the Reds' open-play goal is a Reds shot");
  assert.equal(t.npGoals, 1);
  close(t.npxg, 0.4);
  assert.equal(t.penGoals, 0, "the Reds took no penalty");
  // Two Reds passes reach into the final third (x>=80): one completed to [80,40], one incomplete to [90,40].
  assert.equal(t.finalThirdPasses, 2);
  assert.equal(t.finalThirdPassesDone, 1, "the incomplete one does not arrive");
  const a = teamMatchTotals(matchEvents(), AWAY);
  assert.equal(a.penGoals, 1, "the Blues scored the penalty");
  assert.equal(a.npGoals, 0);
  assert.equal(a.shots, 2, "the saved shot and the penalty, but not the shootout kick");
});

test("rolling and shortName", () => {
  assert.deepEqual(rolling([1, 2, 3, 4], 2), [1, 1.5, 2.5, 3.5]);
  assert.equal(shortName("Steven Gerrard"), "Gerrard");
  assert.equal(shortName("Virgil van Dijk"), "van Dijk");
  assert.equal(shortName("Pedro"), "Pedro");
});
