// Pure functions from StatsBomb events to the numbers the charts draw. No I/O here, so every
// function can be tested on a handful of hand-made events.
//
// StatsBomb's pitch is 120 x 80 yards with every team's events recorded attacking left to
// right. Minutes run on across halves (the second half starts at 45), and period 5 is a
// penalty shootout, which counts toward no one's xG.

export const SHOOTOUT = 5;

/** A short display name: the lineup nickname when there is one, else the full name. */
export function displayName(player, names = new Map()) {
  if (!player) return "";
  return names.get(player.id) || player.name;
}

/** The surname-ish last word, for labels on crowded charts: "Steven Gerrard" -> "Gerrard". */
export function shortName(name) {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || "";
  const particles = new Set(["de", "da", "van", "der", "di", "dos", "del"]);
  let i = parts.length - 1;
  while (i > 0 && particles.has(parts[i - 1].toLowerCase())) i--;
  return parts.slice(i).join(" ");
}

/** Lineup files to a player id -> nickname map. */
export function nicknames(lineups = []) {
  const out = new Map();
  for (const team of lineups) for (const p of team.lineup || []) out.set(p.player_id, p.player_nickname || p.player_name);
  return out;
}

const clock = (e) => e.minute + e.second / 60;

const PERIOD_END = { 1: 45, 2: 90, 3: 105, 4: 120 };
/** The match clock as people say it: minute 96 of the second half is "90+7'". */
export function minuteLabel(minute, period) {
  const shown = minute + 1;
  const base = PERIOD_END[period];
  return base && shown > base ? `${base}+${shown - base}'` : `${shown}'`;
}

/** Shots in regular and extra time, oldest first. */
export function shotsOf(events, names) {
  return events
    .filter((e) => e.type?.name === "Shot" && e.period < SHOOTOUT && e.shot)
    .map((e) => ({
      team: e.team.name,
      player: displayName(e.player, names),
      playerId: e.player?.id,
      minute: e.minute,
      t: clock(e),
      period: e.period,
      x: e.location?.[0],
      y: e.location?.[1],
      xg: e.shot.statsbomb_xg ?? 0,
      outcome: e.shot.outcome?.name || "",
      goal: e.shot.outcome?.name === "Goal",
      body: e.shot.body_part?.name || "",
      kind: e.shot.type?.name || "",
    }));
}

/** Own goals, credited to the team that benefits. */
export function ownGoals(events, names) {
  return events
    .filter((e) => e.type?.name === "Own Goal Against" && e.period < SHOOTOUT)
    .map((e) => ({ team: null, against: e.team.name, player: displayName(e.player, names), minute: e.minute, period: e.period, t: clock(e), own: true }));
}

/** Goals in order, own goals included, each with the team it counts for. */
export function goalsOf(events, teams, names) {
  const fromShots = shotsOf(events, names).filter((s) => s.goal).map((s) => ({ team: s.team, player: s.player, minute: s.minute, period: s.period, t: s.t, xg: s.xg, kind: s.kind, body: s.body, own: false }));
  const owns = ownGoals(events, names).map((g) => ({ ...g, team: teams.find((t) => t !== g.against) }));
  return [...fromShots, ...owns].sort((a, b) => a.t - b.t);
}

/** Penalty shootout kicks in order, or [] when there was none. */
export function shootoutOf(events, names) {
  return events
    .filter((e) => e.type?.name === "Shot" && e.period === SHOOTOUT)
    .map((e) => ({ team: e.team.name, player: displayName(e.player, names), goal: e.shot?.outcome?.name === "Goal" }));
}

/** Cumulative xG per team as step points [{t, xg}], starting at 0 and ending at `end`. */
export function xgRace(shots, teams, end) {
  const out = {};
  for (const team of teams) {
    let sum = 0;
    const steps = [{ t: 0, xg: 0 }];
    for (const s of shots.filter((x) => x.team === team).sort((a, b) => a.t - b.t)) {
      sum += s.xg;
      steps.push({ t: s.t, xg: sum });
    }
    steps.push({ t: end, xg: sum });
    out[team] = { steps, total: sum };
  }
  return out;
}

/** The last minute played, rounded up to a whole minute, at least 90. */
export function endMinute(events) {
  const last = Math.max(0, ...events.filter((e) => e.period < SHOOTOUT).map(clock));
  return Math.max(90, Math.ceil(last));
}

/**
 * Who passed to whom for one team, from kick-off until its first substitution (after that the
 * shape mixes two line-ups). Nodes sit at the average spot of each player's passes and
 * receptions; an edge counts completed passes either way between two players.
 */
export function passNetwork(events, team, names, minEdge = 3) {
  const xi = events.find((e) => e.type?.name === "Starting XI" && e.team?.name === team);
  const firstSub = events.find((e) => e.type?.name === "Substitution" && e.team?.name === team);
  const until = firstSub ? clock(firstSub) : endMinute(events);
  const jersey = new Map((xi?.tactics?.lineup || []).map((p) => [p.player.id, p.jersey_number]));
  const spots = new Map();
  const add = (id, x, y) => {
    const s = spots.get(id) || { sx: 0, sy: 0, n: 0, passes: 0 };
    s.sx += x;
    s.sy += y;
    s.n += 1;
    spots.set(id, s);
    return s;
  };
  const pairs = new Map();
  const people = new Map();
  for (const e of events) {
    if (e.type?.name !== "Pass" || e.team?.name !== team || clock(e) >= until || e.period >= SHOOTOUT) continue;
    if (e.pass?.outcome || !e.pass?.recipient || !e.location || !e.pass.end_location) continue; // completed passes only
    const a = e.player.id;
    const b = e.pass.recipient.id;
    if (!jersey.has(a) || !jersey.has(b)) continue;
    people.set(a, e.player);
    people.set(b, e.pass.recipient);
    add(a, e.location[0], e.location[1]).passes += 1;
    add(b, e.pass.end_location[0], e.pass.end_location[1]);
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    pairs.set(key, (pairs.get(key) || 0) + 1);
  }
  const nodes = [...spots].map(([id, s]) => ({ id, name: displayName(people.get(id), names), jersey: jersey.get(id), x: s.sx / s.n, y: s.sy / s.n, passes: s.passes }));
  const edges = [...pairs]
    .filter(([, n]) => n >= minEdge)
    .map(([key, count]) => {
      const [a, b] = key.split("-").map(Number);
      return { a, b, count };
    });
  return { team, until, nodes, edges, formation: xi?.tactics?.formation ?? null };
}

/** Everything one final's panel needs. `club` is the side the site follows. */
export function finalSummary(match, events, lineups, club) {
  const names = nicknames(lineups);
  const home = match.home_team.home_team_name;
  const away = match.away_team.away_team_name;
  const teams = [home, away];
  const shots = shotsOf(events, names);
  const end = endMinute(events);
  const goals = goalsOf(events, teams, names);
  const kicks = shootoutOf(events, names);
  const pens = Object.fromEntries(teams.map((t) => [t, kicks.filter((k) => k.team === t && k.goal).length]));
  const score = Object.fromEntries(teams.map((t) => [t, goals.filter((g) => g.team === t).length]));
  const opponent = teams.find((t) => t !== club);
  const won = score[club] > score[opponent] || (score[club] === score[opponent] && pens[club] > pens[opponent]);
  return {
    id: match.match_id,
    date: match.match_date,
    season: match.season?.season_name,
    stadium: match.stadium?.name || "",
    club,
    opponent,
    home,
    away,
    score,
    pens: kicks.length ? pens : null,
    won,
    extraTime: end > 90 + 10,
    end,
    goals,
    shots,
    shootout: kicks,
    race: xgRace(shots, teams, end),
    network: passNetwork(events, club, names),
    managers: (match.home_team.home_team_name === club ? match.home_team.managers : match.away_team.managers)?.map((m) => m.nickname || m.name) || [],
  };
}

/** One player's league seasons: shots, goals and xG, penalties split out. */
export function playerSeasons(seasons, events, playerId, club = "Barcelona") {
  return seasons.map(({ season, matches }) => {
    const shots = [];
    let apps = 0;
    for (const m of matches) {
      const ev = events.get(m.match_id) || [];
      const played = ev.some((e) => (e.type?.name === "Starting XI" && e.tactics?.lineup?.some((p) => p.player.id === playerId)) || (e.type?.name === "Substitution" && e.substitution?.replacement?.id === playerId));
      if (!played) continue;
      apps++;
      const opponent = [m.home_team.home_team_name, m.away_team.away_team_name].find((t) => t !== club);
      for (const s of shotsOf(ev)) if (s.playerId === playerId) shots.push({ ...s, date: m.match_date, opponent });
    }
    const pens = shots.filter((s) => s.kind === "Penalty");
    const open = shots.filter((s) => s.kind !== "Penalty");
    const sum = (a) => a.reduce((t, s) => t + s.xg, 0);
    return {
      season,
      apps,
      shots: shots.length,
      goals: shots.filter((s) => s.goal).length,
      xg: sum(shots),
      npGoals: open.filter((s) => s.goal).length,
      npxg: sum(open),
      penGoals: pens.filter((s) => s.goal).length,
      pens: pens.length,
      shotList: shots,
    };
  });
}

/** A club's league matches, oldest first, with xG for and against and the manager that day. */
export function clubMatches(matches, events, club) {
  return [...matches]
    .sort((a, b) => a.match_date.localeCompare(b.match_date))
    .map((m) => {
      const home = m.home_team.home_team_name === club;
      const side = home ? m.home_team : m.away_team;
      const shots = shotsOf(events.get(m.match_id) || []);
      const sum = (pred) => shots.filter(pred).reduce((t, s) => t + s.xg, 0);
      const gf = home ? m.home_score : m.away_score;
      const ga = home ? m.away_score : m.home_score;
      return {
        date: m.match_date,
        opponent: home ? m.away_team.away_team_name : m.home_team.home_team_name,
        venue: home ? "H" : "A",
        gf,
        ga,
        result: gf > ga ? "W" : gf < ga ? "L" : "D",
        xgf: sum((s) => s.team === club),
        xga: sum((s) => s.team !== club),
        manager: (side.managers || []).map((x) => x.nickname || x.name).join(", "),
      };
    });
}

/**
 * One match's team-level totals for The Verdict, for the team named `team`: shots and non-penalty
 * xG, goals (penalties included, so it reads like a scoreline not an xG model), pressures as a
 * pressing proxy, and open-play passes that tried to enter the final third (x >= 80) with how many
 * arrived. Set pieces are left out of the pass count, as in the scouting maths. Shootouts (period 5)
 * count toward nothing. Pure: pass it one match's events.
 */
export function teamMatchTotals(events, team) {
  const t = { shots: 0, npxg: 0, npGoals: 0, penGoals: 0, pressures: 0, finalThirdPasses: 0, finalThirdPassesDone: 0 };
  const SET_PIECES = new Set(["Corner", "Free Kick", "Throw-in", "Goal Kick", "Kick Off"]);
  for (const e of events) {
    if (e.team?.name !== team || e.period >= SHOOTOUT) continue;
    const name = e.type?.name;
    if (name === "Shot" && e.shot) {
      const pen = e.shot.type?.name === "Penalty";
      const goal = e.shot.outcome?.name === "Goal";
      t.shots++;
      if (pen) {
        if (goal) t.penGoals++;
      } else {
        t.npxg += e.shot.statsbomb_xg || 0;
        if (goal) t.npGoals++;
      }
    } else if (name === "Pass" && e.pass) {
      if (SET_PIECES.has(e.pass.type?.name)) continue;
      const into = (e.pass.end_location?.[0] ?? 0) >= 80 && (e.location?.[0] ?? 0) < 80;
      if (!into) continue;
      t.finalThirdPasses++;
      if (!e.pass.outcome) t.finalThirdPassesDone++;
    } else if (name === "Pressure") {
      t.pressures++;
    }
  }
  return t;
}

/** Trailing mean over up to n values (shorter at the start, so the line starts at match one). */
export function rolling(values, n) {
  return values.map((_, i) => {
    const w = values.slice(Math.max(0, i - n + 1), i + 1);
    return w.reduce((a, b) => a + b, 0) / w.length;
  });
}
