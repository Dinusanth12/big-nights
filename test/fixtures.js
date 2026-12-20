// Hand-made StatsBomb-shaped events: small enough to check every number by hand.
let n = 0;
const ev = (type, extra) => ({ id: `e${++n}`, index: n, period: 1, minute: 0, second: 0, type: { name: type }, ...extra });
const team = (name) => ({ team: { name } });
const player = (id, name) => ({ player: { id, name } });

export const HOME = "Reds";
export const AWAY = "Blues";

/** Reds 2-1 Blues after a Blues own goal, plus a shootout kick that must count for nothing. */
export function matchEvents() {
  n = 0;
  return [
    ev("Starting XI", { ...team(HOME), tactics: { formation: 433, lineup: [{ player: { id: 1, name: "Ann Keeper" }, jersey_number: 1 }, { player: { id: 2, name: "Bea Back" }, jersey_number: 4 }, { player: { id: 3, name: "Cy Striker" }, jersey_number: 9 }] } }),
    ev("Starting XI", { ...team(AWAY), tactics: { formation: 442, lineup: [{ player: { id: 11, name: "Dee Defender" }, jersey_number: 5 }] } }),
    ev("Pass", { ...team(HOME), ...player(1, "Ann Keeper"), minute: 1, location: [10, 40], pass: { recipient: { id: 2, name: "Bea Back" }, end_location: [30, 20] } }),
    ev("Pass", { ...team(HOME), ...player(2, "Bea Back"), minute: 2, location: [30, 20], pass: { recipient: { id: 1, name: "Ann Keeper" }, end_location: [10, 40] } }),
    ev("Pass", { ...team(HOME), ...player(2, "Bea Back"), minute: 3, location: [32, 22], pass: { recipient: { id: 3, name: "Cy Striker" }, end_location: [80, 40] } }),
    ev("Pass", { ...team(HOME), ...player(2, "Bea Back"), minute: 4, location: [30, 20], pass: { recipient: { id: 3, name: "Cy Striker" }, end_location: [90, 40], outcome: { name: "Incomplete" } } }),
    ev("Shot", { ...team(HOME), ...player(3, "Cy Striker"), minute: 10, second: 30, location: [108, 40], shot: { statsbomb_xg: 0.4, outcome: { name: "Goal" }, body_part: { name: "Head" }, type: { name: "Open Play" } } }),
    ev("Shot", { ...team(AWAY), ...player(11, "Dee Defender"), minute: 30, location: [100, 30], shot: { statsbomb_xg: 0.1, outcome: { name: "Saved" }, body_part: { name: "Right Foot" }, type: { name: "Open Play" } } }),
    ev("Substitution", { ...team(HOME), ...player(3, "Cy Striker"), minute: 40, substitution: { replacement: { id: 4, name: "Sub Player" } } }),
    ev("Pass", { ...team(HOME), ...player(2, "Bea Back"), minute: 41, location: [30, 20], pass: { recipient: { id: 1, name: "Ann Keeper" }, end_location: [10, 40] } }),
    ev("Own Goal Against", { ...team(AWAY), ...player(11, "Dee Defender"), period: 2, minute: 60 }),
    ev("Own Goal For", { ...team(HOME), period: 2, minute: 60 }),
    ev("Shot", { ...team(AWAY), ...player(11, "Dee Defender"), period: 2, minute: 92, second: 10, location: [110, 40], shot: { statsbomb_xg: 0.78, outcome: { name: "Goal" }, body_part: { name: "Right Foot" }, type: { name: "Penalty" } } }),
    ev("Shot", { ...team(HOME), ...player(2, "Bea Back"), period: 5, minute: 120, location: [108, 40], shot: { statsbomb_xg: 0.78, outcome: { name: "Saved" }, type: { name: "Penalty" } } }),
  ];
}

export function match(id = 1) {
  return {
    match_id: id,
    match_date: "2005-05-25",
    season: { season_name: "2004/2005" },
    stadium: { name: "Test Ground" },
    home_team: { home_team_name: HOME, managers: [{ name: "Rafael Manager", nickname: "Rafa" }] },
    away_team: { away_team_name: AWAY, managers: [{ name: "Other Manager" }] },
    home_score: 2,
    away_score: 1,
  };
}

export const lineups = [{ lineup: [{ player_id: 3, player_name: "Cyrus Long Striker", player_nickname: "Cy Striker" }, { player_id: 2, player_name: "Beatrice Back", player_nickname: null }] }];
