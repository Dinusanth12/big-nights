// Scouting maths on hand-made lineups and events: minutes, counts, groups, peers, the page parts.
import assert from "node:assert/strict";
import test from "node:test";
import { mainGroup, matchEnd, matchStats, minutesFrom, peersFor, pooled, positionGroup, progressive, value } from "../src/scout.js";

test("position groups", () => {
  assert.equal(positionGroup("Left Center Back"), "cb");
  assert.equal(positionGroup("Right Wing Back"), "fb");
  assert.equal(positionGroup("Left Back"), "fb");
  assert.equal(positionGroup("Center Defensive Midfield"), "cm");
  assert.equal(positionGroup("Right Center Midfield"), "cm");
  assert.equal(positionGroup("Center Attacking Midfield"), "am");
  assert.equal(positionGroup("Right Wing"), "am");
  assert.equal(positionGroup("Left Midfield"), "am");
  assert.equal(positionGroup("Center Forward"), "fw");
  assert.equal(positionGroup("Goalkeeper"), "gk");
});

test("minutes come from the lineup's position spans; an open span runs to the end", () => {
  const lineup = [{ team_name: "Spain", lineup: [
    { player_id: 1, player_name: "Lamine Yamal Nasraoui Ebana", player_nickname: "Lamine Yamal", positions: [{ position: "Right Wing", from: "00:00", to: "70:30" }] },
    { player_id: 2, player_name: "Sub", positions: [{ position: "Right Wing", from: "70:30", to: "80:00" }, { position: "Center Forward", from: "80:00", to: null }] },
    { player_id: 3, player_name: "Bench", positions: [] },
  ] }];
  const m = minutesFrom(lineup, 95);
  assert.equal(m.get(1).name, "Lamine Yamal");
  assert.equal(m.get(1).minutes, 70.5);
  assert.equal(m.get(2).minutes, 24.5);
  assert.deepEqual(m.get(2).byGroup, { am: 9.5, fw: 15 });
  assert.equal(m.has(3), false);
  assert.equal(matchEnd([{ period: 2, minute: 96, second: 30 }, { period: 5, minute: 130, second: 0 }]), 96.5, "shootout ignored");
});

test("progressive: a quarter closer to goal, ending in the attacking half", () => {
  assert.equal(progressive([60, 40], [90, 40]), true);
  assert.equal(progressive([20, 40], [50, 40]), false, "ends in its own half");
  assert.equal(progressive([100, 40], [104, 40]), false, "under 5 yards");
});

const ev = (type, player, extra = {}) => ({ id: `${type}-${Math.random()}`, type: { name: type }, period: 1, minute: 10, second: 0, player: { id: player }, team: { name: "T" }, ...extra });

test("matchStats counts shots, xA through the key pass, and the defensive actions", () => {
  const kp = ev("Pass", 2, { id: "kp1", location: [80, 40], pass: { end_location: [105, 40], shot_assist: true } });
  const events = [
    kp,
    ev("Shot", 1, { shot: { statsbomb_xg: 0.3, outcome: { name: "Goal" }, type: { name: "Open Play" }, key_pass_id: "kp1" } }),
    ev("Shot", 1, { shot: { statsbomb_xg: 0.78, outcome: { name: "Goal" }, type: { name: "Penalty" } } }),
    ev("Shot", 1, { period: 5, shot: { statsbomb_xg: 0.78, outcome: { name: "Goal" }, type: { name: "Penalty" } } }),
    ev("Pass", 2, { location: [10, 10], pass: { end_location: [20, 10], type: { name: "Corner" } } }),
    ev("Pass", 2, { location: [50, 40], pass: { end_location: [60, 40], outcome: { name: "Incomplete" } } }),
    ev("Dribble", 1, { dribble: { outcome: { name: "Complete" } } }),
    ev("Dribble", 1, { dribble: { outcome: { name: "Incomplete" } } }),
    ev("Ball Receipt*", 1, { location: [110, 40] }),
    ev("Duel", 3, { duel: { type: { name: "Tackle" }, outcome: { name: "Won" } } }),
    ev("Duel", 3, { duel: { type: { name: "Tackle" }, outcome: { name: "Lost In Play" } } }),
    ev("Interception", 3, { interception: { outcome: { name: "Success In Play" } } }),
    ev("Clearance", 3, { clearance: { aerial_won: true } }),
    ev("Pressure", 3),
  ];
  const s = matchStats(events);
  const a = s.get(1);
  assert.equal(a.shots, 2, "the shootout kick is not a shot");
  assert.equal(a.npShots, 1);
  assert.equal(a.npGoals, 1);
  assert.ok(Math.abs(a.npxg - 0.3) < 1e-12);
  assert.equal(a.dribbles, 1);
  assert.equal(a.boxReceipts, 1);
  const b = s.get(2);
  assert.ok(Math.abs(b.xa - 0.3) < 1e-12, "xA goes to the passer");
  assert.equal(b.keyPasses, 1);
  assert.equal(b.passes, 2, "the corner is left out");
  assert.equal(b.passesDone, 1);
  assert.equal(b.progPasses, 1);
  const c = s.get(3);
  assert.deepEqual([c.tackles, c.interceptions, c.clearances, c.aerials, c.pressures], [1, 1, 1, 1, 1]);
});

const rec = (id, tournament, minutes, stats, group = "am", name = `P${id}`) => ({ id, tournament, minutes, matches: 3, name, team: "T", byGroup: { [group]: minutes }, stats: { ...zero(), ...stats } });
function zero() {
  return { shots: 0, npShots: 0, npxg: 0, npGoals: 0, xa: 0, keyPasses: 0, passes: 0, passesDone: 0, progPasses: 0, progCarries: 0, dribbles: 0, boxReceipts: 0, pressures: 0, recoveries: 0, tackles: 0, interceptions: 0, clearances: 0, aerials: 0 };
}

test("per 90, peers and his group", () => {
  const fav = { id: 9, key: "x", short: "X", name: "Player X", club: "Barcelona", group: "am", tournaments: ["Euro 2024"] };
  const records = [
    rec(9, "Euro 2024", 450, { npGoals: 2, passes: 100, passesDone: 90 }, "am"),
    rec(9, "World Cup 2022", 900, { npGoals: 9 }, "am"),
    rec(1, "Euro 2024", 300, { npGoals: 1 }, "am"),
    rec(2, "Euro 2024", 200, { npGoals: 1 }, "am"),
    rec(3, "Euro 2024", 400, {}, "cb"),
  ];
  const { mine, peers } = peersFor(fav, records);
  assert.equal(mine.length, 1, "only his chosen tournaments");
  assert.deepEqual(peers.map((p) => p.id), [1], "same group, 270+ minutes");
  assert.equal(value(pooled(mine), "npGoals"), 0.4);
  assert.equal(value(pooled(mine), "passPct"), 0.9);
  assert.equal(mainGroup({ am: 10, fw: 30 }), "fw");
});
