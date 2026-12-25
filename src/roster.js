// Curated prime-rating roster. Real footballers rated at their PEAK, FUT style: six attributes
// (pace, shooting, passing, dribbling, defending, physical) on a 0-99 scale, an overall, the
// position(s) they cover, and the club and nation they are carded at from that prime. These are
// considered judgements of each player's best season, not numbers pulled from any single dataset,
// so a draft always serves recognisable all-time primes regardless of what match data exists.
//
// This is the DRAFT's rating source. The StatsBomb-derived pool still backs the scouting detail for
// the players it covers (and its credit stays on the page), but the cards you draft come from here.
//
// pos is an array of this engine's position groups: gk, cb, fb, cm, am (wingers + attacking mids),
// fw (strikers). A player who genuinely covered more than one lists them all, so he can be drafted
// into more than one slot; the first is his main group.

/**
 * @typedef {Object} RosterPlayer
 * @property {string} name
 * @property {string[]} pos    position groups, main first
 * @property {string} club     the club he is carded at (used for chemistry links)
 * @property {string} nation   his nation (used for chemistry links)
 * @property {number} overall  0-99
 * @property {number} pace
 * @property {number} shooting
 * @property {number} passing
 * @property {number} dribbling
 * @property {number} defending
 * @property {number} physical
 */

/** @type {RosterPlayer[]} */
export const ROSTER = [
  // --- Goalkeepers ---
  { name: "Gianluigi Buffon", pos: ["gk"], club: "Juventus", nation: "Italy", overall: 94, pace: 52, shooting: 25, passing: 55, dribbling: 60, defending: 42, physical: 86 },
  { name: "Iker Casillas", pos: ["gk"], club: "Real Madrid", nation: "Spain", overall: 92, pace: 58, shooting: 22, passing: 52, dribbling: 62, defending: 40, physical: 80 },
  { name: "Manuel Neuer", pos: ["gk"], club: "Bayern Munich", nation: "Germany", overall: 93, pace: 60, shooting: 30, passing: 72, dribbling: 68, defending: 46, physical: 88 },
  { name: "Oliver Kahn", pos: ["gk"], club: "Bayern Munich", nation: "Germany", overall: 92, pace: 50, shooting: 24, passing: 48, dribbling: 56, defending: 44, physical: 90 },
  { name: "Peter Schmeichel", pos: ["gk"], club: "Manchester United", nation: "Denmark", overall: 91, pace: 52, shooting: 26, passing: 50, dribbling: 54, defending: 42, physical: 92 },
  { name: "Edwin van der Sar", pos: ["gk"], club: "Manchester United", nation: "Netherlands", overall: 90, pace: 50, shooting: 22, passing: 66, dribbling: 60, defending: 40, physical: 84 },
  { name: "Petr Cech", pos: ["gk"], club: "Chelsea", nation: "Czech Republic", overall: 90, pace: 54, shooting: 22, passing: 54, dribbling: 58, defending: 42, physical: 86 },
  { name: "Dino Zoff", pos: ["gk"], club: "Juventus", nation: "Italy", overall: 90, pace: 48, shooting: 20, passing: 46, dribbling: 52, defending: 40, physical: 85 },

  // --- Centre-backs ---
  { name: "Paolo Maldini", pos: ["cb", "fb"], club: "AC Milan", nation: "Italy", overall: 94, pace: 82, shooting: 48, passing: 80, dribbling: 78, defending: 93, physical: 88 },
  { name: "Franco Baresi", pos: ["cb"], club: "AC Milan", nation: "Italy", overall: 93, pace: 76, shooting: 46, passing: 82, dribbling: 72, defending: 94, physical: 86 },
  { name: "Fabio Cannavaro", pos: ["cb"], club: "Real Madrid", nation: "Italy", overall: 92, pace: 84, shooting: 40, passing: 70, dribbling: 72, defending: 93, physical: 84 },
  { name: "Sergio Ramos", pos: ["cb", "fb"], club: "Real Madrid", nation: "Spain", overall: 91, pace: 78, shooting: 66, passing: 74, dribbling: 72, defending: 90, physical: 90 },
  { name: "Virgil van Dijk", pos: ["cb"], club: "Liverpool", nation: "Netherlands", overall: 92, pace: 81, shooting: 60, passing: 72, dribbling: 72, defending: 92, physical: 93 },
  { name: "Alessandro Nesta", pos: ["cb"], club: "AC Milan", nation: "Italy", overall: 91, pace: 80, shooting: 38, passing: 70, dribbling: 72, defending: 93, physical: 85 },
  { name: "Carles Puyol", pos: ["cb"], club: "Barcelona", nation: "Spain", overall: 90, pace: 80, shooting: 44, passing: 68, dribbling: 66, defending: 91, physical: 88 },
  { name: "Gerard Pique", pos: ["cb"], club: "Barcelona", nation: "Spain", overall: 89, pace: 70, shooting: 52, passing: 80, dribbling: 72, defending: 88, physical: 84 },
  { name: "Rio Ferdinand", pos: ["cb"], club: "Manchester United", nation: "England", overall: 90, pace: 78, shooting: 42, passing: 74, dribbling: 72, defending: 90, physical: 86 },
  { name: "Nemanja Vidic", pos: ["cb"], club: "Manchester United", nation: "Serbia", overall: 89, pace: 72, shooting: 48, passing: 62, dribbling: 60, defending: 91, physical: 92 },
  { name: "Lucio", pos: ["cb"], club: "Internazionale", nation: "Brazil", overall: 88, pace: 82, shooting: 56, passing: 70, dribbling: 72, defending: 88, physical: 90 },

  // --- Full-backs ---
  { name: "Cafu", pos: ["fb"], club: "AC Milan", nation: "Brazil", overall: 90, pace: 90, shooting: 58, passing: 80, dribbling: 82, defending: 84, physical: 86 },
  { name: "Roberto Carlos", pos: ["fb"], club: "Real Madrid", nation: "Brazil", overall: 91, pace: 93, shooting: 82, passing: 80, dribbling: 82, defending: 82, physical: 88 },
  { name: "Philipp Lahm", pos: ["fb", "cm"], club: "Bayern Munich", nation: "Germany", overall: 90, pace: 84, shooting: 58, passing: 84, dribbling: 84, defending: 86, physical: 76 },
  { name: "Dani Alves", pos: ["fb"], club: "Barcelona", nation: "Brazil", overall: 89, pace: 88, shooting: 62, passing: 84, dribbling: 86, defending: 80, physical: 74 },
  { name: "Ashley Cole", pos: ["fb"], club: "Chelsea", nation: "England", overall: 88, pace: 88, shooting: 50, passing: 76, dribbling: 80, defending: 86, physical: 80 },
  { name: "Javier Zanetti", pos: ["fb", "cm"], club: "Internazionale", nation: "Argentina", overall: 88, pace: 84, shooting: 56, passing: 78, dribbling: 76, defending: 85, physical: 84 },
  { name: "Marcelo", pos: ["fb"], club: "Real Madrid", nation: "Brazil", overall: 88, pace: 87, shooting: 64, passing: 82, dribbling: 88, defending: 78, physical: 72 },
  { name: "Gianluca Zambrotta", pos: ["fb"], club: "Juventus", nation: "Italy", overall: 86, pace: 85, shooting: 56, passing: 76, dribbling: 76, defending: 83, physical: 82 },

  // --- Central / defensive midfield ---
  { name: "Andrea Pirlo", pos: ["cm"], club: "AC Milan", nation: "Italy", overall: 91, pace: 60, shooting: 82, passing: 93, dribbling: 84, defending: 72, physical: 70 },
  { name: "Xavi", pos: ["cm"], club: "Barcelona", nation: "Spain", overall: 92, pace: 66, shooting: 74, passing: 95, dribbling: 88, defending: 68, physical: 68 },
  { name: "Andres Iniesta", pos: ["cm", "am"], club: "Barcelona", nation: "Spain", overall: 92, pace: 74, shooting: 76, passing: 92, dribbling: 93, defending: 64, physical: 66 },
  { name: "Steven Gerrard", pos: ["cm"], club: "Liverpool", nation: "England", overall: 91, pace: 78, shooting: 86, passing: 88, dribbling: 82, defending: 78, physical: 86 },
  { name: "Frank Lampard", pos: ["cm"], club: "Chelsea", nation: "England", overall: 89, pace: 72, shooting: 88, passing: 84, dribbling: 80, defending: 72, physical: 82 },
  { name: "Paul Scholes", pos: ["cm"], club: "Manchester United", nation: "England", overall: 88, pace: 66, shooting: 84, passing: 90, dribbling: 80, defending: 70, physical: 74 },
  { name: "Clarence Seedorf", pos: ["cm", "am"], club: "AC Milan", nation: "Netherlands", overall: 88, pace: 74, shooting: 82, passing: 86, dribbling: 84, defending: 70, physical: 82 },
  { name: "Patrick Vieira", pos: ["cm"], club: "Arsenal", nation: "France", overall: 89, pace: 76, shooting: 72, passing: 80, dribbling: 80, defending: 85, physical: 90 },
  { name: "Roy Keane", pos: ["cm"], club: "Manchester United", nation: "Ireland", overall: 88, pace: 72, shooting: 74, passing: 80, dribbling: 76, defending: 86, physical: 88 },
  { name: "Claude Makelele", pos: ["cm"], club: "Chelsea", nation: "France", overall: 87, pace: 74, shooting: 52, passing: 76, dribbling: 76, defending: 88, physical: 84 },
  { name: "Luka Modric", pos: ["cm"], club: "Real Madrid", nation: "Croatia", overall: 91, pace: 76, shooting: 76, passing: 90, dribbling: 90, defending: 72, physical: 68 },
  { name: "Toni Kroos", pos: ["cm"], club: "Real Madrid", nation: "Germany", overall: 90, pace: 62, shooting: 80, passing: 93, dribbling: 82, defending: 72, physical: 74 },
  { name: "Sergio Busquets", pos: ["cm"], club: "Barcelona", nation: "Spain", overall: 89, pace: 58, shooting: 60, passing: 88, dribbling: 80, defending: 85, physical: 80 },
  { name: "Yaya Toure", pos: ["cm"], club: "Manchester City", nation: "Ivory Coast", overall: 88, pace: 76, shooting: 82, passing: 82, dribbling: 82, defending: 78, physical: 92 },
  { name: "Michael Essien", pos: ["cm"], club: "Chelsea", nation: "Ghana", overall: 86, pace: 80, shooting: 76, passing: 76, dribbling: 76, defending: 84, physical: 90 },

  // --- Wingers / attacking midfield ---
  { name: "Lionel Messi", pos: ["am", "fw"], club: "Barcelona", nation: "Argentina", overall: 97, pace: 92, shooting: 92, passing: 90, dribbling: 97, defending: 40, physical: 68 },
  { name: "Zinedine Zidane", pos: ["am", "cm"], club: "Real Madrid", nation: "France", overall: 95, pace: 76, shooting: 84, passing: 92, dribbling: 96, defending: 62, physical: 84 },
  { name: "Ronaldinho", pos: ["am", "fw"], club: "Barcelona", nation: "Brazil", overall: 94, pace: 88, shooting: 86, passing: 90, dribbling: 96, defending: 42, physical: 80 },
  { name: "Cristiano Ronaldo", pos: ["am", "fw"], club: "Real Madrid", nation: "Portugal", overall: 96, pace: 92, shooting: 93, passing: 82, dribbling: 90, defending: 42, physical: 88 },
  { name: "Kaka", pos: ["am"], club: "AC Milan", nation: "Brazil", overall: 91, pace: 88, shooting: 85, passing: 84, dribbling: 89, defending: 48, physical: 80 },
  { name: "Neymar", pos: ["am", "fw"], club: "Barcelona", nation: "Brazil", overall: 90, pace: 90, shooting: 84, passing: 82, dribbling: 94, defending: 40, physical: 64 },
  { name: "David Beckham", pos: ["am"], club: "Manchester United", nation: "England", overall: 88, pace: 72, shooting: 80, passing: 92, dribbling: 80, defending: 58, physical: 76 },
  { name: "Luis Figo", pos: ["am"], club: "Real Madrid", nation: "Portugal", overall: 90, pace: 84, shooting: 80, passing: 86, dribbling: 91, defending: 48, physical: 76 },
  { name: "Ryan Giggs", pos: ["am"], club: "Manchester United", nation: "Wales", overall: 88, pace: 86, shooting: 78, passing: 82, dribbling: 88, defending: 52, physical: 74 },
  { name: "Arjen Robben", pos: ["am"], club: "Bayern Munich", nation: "Netherlands", overall: 89, pace: 92, shooting: 84, passing: 80, dribbling: 90, defending: 40, physical: 70 },
  { name: "Franck Ribery", pos: ["am"], club: "Bayern Munich", nation: "France", overall: 88, pace: 88, shooting: 78, passing: 82, dribbling: 90, defending: 46, physical: 72 },
  { name: "Eden Hazard", pos: ["am", "fw"], club: "Chelsea", nation: "Belgium", overall: 90, pace: 90, shooting: 82, passing: 84, dribbling: 93, defending: 44, physical: 74 },
  { name: "Mohamed Salah", pos: ["am", "fw"], club: "Liverpool", nation: "Egypt", overall: 90, pace: 93, shooting: 88, passing: 80, dribbling: 88, defending: 44, physical: 76 },
  { name: "Kevin De Bruyne", pos: ["am", "cm"], club: "Manchester City", nation: "Belgium", overall: 91, pace: 76, shooting: 86, passing: 93, dribbling: 86, defending: 62, physical: 78 },
  { name: "Andriy Shevchenko", pos: ["fw", "am"], club: "AC Milan", nation: "Ukraine", overall: 90, pace: 88, shooting: 90, passing: 74, dribbling: 84, defending: 42, physical: 84 },
  { name: "Pavel Nedved", pos: ["am", "cm"], club: "Juventus", nation: "Czech Republic", overall: 88, pace: 84, shooting: 82, passing: 82, dribbling: 84, defending: 62, physical: 84 },
  { name: "Rivaldo", pos: ["am", "fw"], club: "Barcelona", nation: "Brazil", overall: 90, pace: 82, shooting: 88, passing: 84, dribbling: 90, defending: 46, physical: 78 },

  // --- Strikers ---
  { name: "Ronaldo Nazario", pos: ["fw"], club: "Internazionale", nation: "Brazil", overall: 95, pace: 95, shooting: 93, passing: 76, dribbling: 94, defending: 34, physical: 84 },
  { name: "Thierry Henry", pos: ["fw", "am"], club: "Arsenal", nation: "France", overall: 93, pace: 94, shooting: 90, passing: 82, dribbling: 91, defending: 40, physical: 82 },
  { name: "Marco van Basten", pos: ["fw"], club: "AC Milan", nation: "Netherlands", overall: 93, pace: 80, shooting: 93, passing: 78, dribbling: 86, defending: 38, physical: 84 },
  { name: "Romario", pos: ["fw"], club: "Barcelona", nation: "Brazil", overall: 92, pace: 90, shooting: 92, passing: 74, dribbling: 92, defending: 30, physical: 70 },
  { name: "Gabriel Batistuta", pos: ["fw"], club: "Fiorentina", nation: "Argentina", overall: 91, pace: 84, shooting: 93, passing: 68, dribbling: 80, defending: 36, physical: 88 },
  { name: "Robert Lewandowski", pos: ["fw"], club: "Bayern Munich", nation: "Poland", overall: 92, pace: 80, shooting: 92, passing: 76, dribbling: 84, defending: 42, physical: 86 },
  { name: "Didier Drogba", pos: ["fw"], club: "Chelsea", nation: "Ivory Coast", overall: 89, pace: 82, shooting: 89, passing: 72, dribbling: 80, defending: 44, physical: 92 },
  { name: "Samuel Eto'o", pos: ["fw"], club: "Barcelona", nation: "Cameroon", overall: 89, pace: 90, shooting: 88, passing: 72, dribbling: 84, defending: 44, physical: 82 },
  { name: "Wayne Rooney", pos: ["fw", "am"], club: "Manchester United", nation: "England", overall: 89, pace: 82, shooting: 87, passing: 82, dribbling: 84, defending: 56, physical: 86 },
  { name: "Zlatan Ibrahimovic", pos: ["fw"], club: "AC Milan", nation: "Sweden", overall: 90, pace: 78, shooting: 90, passing: 80, dribbling: 86, defending: 42, physical: 90 },
  { name: "Raul", pos: ["fw", "am"], club: "Real Madrid", nation: "Spain", overall: 89, pace: 82, shooting: 88, passing: 78, dribbling: 84, defending: 40, physical: 72 },
  { name: "Alan Shearer", pos: ["fw"], club: "Newcastle United", nation: "England", overall: 89, pace: 78, shooting: 92, passing: 70, dribbling: 76, defending: 42, physical: 90 },
  { name: "Ruud van Nistelrooy", pos: ["fw"], club: "Manchester United", nation: "Netherlands", overall: 88, pace: 78, shooting: 91, passing: 68, dribbling: 76, defending: 36, physical: 82 },
  { name: "David Villa", pos: ["fw", "am"], club: "Barcelona", nation: "Spain", overall: 88, pace: 84, shooting: 89, passing: 76, dribbling: 84, defending: 42, physical: 72 },
  { name: "Fernando Torres", pos: ["fw"], club: "Liverpool", nation: "Spain", overall: 88, pace: 90, shooting: 86, passing: 72, dribbling: 82, defending: 38, physical: 80 },
  { name: "Karim Benzema", pos: ["fw"], club: "Real Madrid", nation: "France", overall: 90, pace: 80, shooting: 88, passing: 82, dribbling: 86, defending: 44, physical: 80 },
  { name: "Luis Suarez", pos: ["fw"], club: "Barcelona", nation: "Uruguay", overall: 90, pace: 82, shooting: 90, passing: 80, dribbling: 88, defending: 46, physical: 82 },
  { name: "Harry Kane", pos: ["fw"], club: "Tottenham Hotspur", nation: "England", overall: 89, pace: 70, shooting: 91, passing: 82, dribbling: 80, defending: 46, physical: 86 },
  { name: "Kylian Mbappe", pos: ["fw", "am"], club: "Paris Saint-Germain", nation: "France", overall: 91, pace: 97, shooting: 89, passing: 78, dribbling: 90, defending: 38, physical: 78 },
];

const GROUPS = ["gk", "cb", "fb", "cm", "am", "fw"];

/**
 * A stable integer id for a roster player from his name, so the engine's taken-id sets and the card
 * ids are deterministic from build to build without hand-numbering seventy players.
 */
export function rosterId(name) {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) {
    h ^= name.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 1000000;
}

/**
 * Turn the curated roster into the pool shape the draft engine expects: an object keyed by position
 * group, each a list of card records. club maps to `team` and nation to `tournament`, so the existing
 * chemistry (shared club or shared nation links) works unchanged. The six FUT attributes travel on
 * `attrs` for the cards; `ovr` is the curated overall, `pos` the groups he can be drafted into, and
 * `group` his main group so the CPU draft and any group lookups keep working.
 */
export function rosterPool(roster = ROSTER, faces = {}) {
  const pool = Object.fromEntries(GROUPS.map((g) => [g, []]));
  for (const p of roster) {
    const group = p.pos[0];
    if (!pool[group]) continue;
    pool[group].push({
      id: rosterId(p.name),
      name: p.name,
      team: p.club,
      tournament: p.nation,
      group,
      pos: p.pos.slice(),
      ovr: p.overall,
      photo: faces[p.name] || null,
      attrs: {
        pace: p.pace,
        shooting: p.shooting,
        passing: p.passing,
        dribbling: p.dribbling,
        defending: p.defending,
        physical: p.physical,
      },
    });
  }
  for (const g of GROUPS) pool[g].sort((a, b) => b.ovr - a.ovr);
  return pool;
}

/** The six FUT attribute keys and their short card labels, in display order. */
export const ATTRS = [
  ["pace", "PAC"],
  ["shooting", "SHO"],
  ["passing", "PAS"],
  ["dribbling", "DRI"],
  ["defending", "DEF"],
  ["physical", "PHY"],
];
