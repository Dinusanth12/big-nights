// The game's data model: the current side set against the greatest version of each club, and the
// honest definition of "current" for a dataset that stops years short of today. Everything here is
// config and labels; the numbers come out of build.mjs reading StatsBomb. No tiers, no scores out of
// anything: a shirt is won or it is not, and the headline is one plain number (shirts the current
// side takes, out of the shirts the data can decide).

// La Liga seasons that make up each Barcelona era, and the Liverpool finals that stand in for a peak
// the free data never gave us as a league season. comp/season ids are StatsBomb's.
export const PEAK_SEASONS = {
  barcaPep: { comp: 11, season: 22, name: "La Liga 2010/11", short: "Pep 2010/11" },
  barcaMSN: { comp: 11, season: 26, name: "La Liga 2014/15", short: "MSN 2014/15" },
  barcaNow: { comp: 11, season: 90, name: "La Liga 2020/21", short: "Barcelona 2020/21" },
  lfcNow: { comp: 2, season: 27, name: "Premier League 2015/16", short: "Liverpool 2015/16" },
};
// The two finals that carry Liverpool's peak (Kyiv 2018 + Madrid 2019).
export const LFC_PEAK_FINALS = [18245, 22912];

// How honest the "current" label has to be: the newest free football for each side, with its date.
export const CURRENT_LABEL = {
  Barcelona: { players: "Euro and Copa América 2024", club: "La Liga 2020/21" },
  Liverpool: { players: "Euro 2024 and Euro 2020", club: "Premier League 2015/16" },
};

// A club's peak side, the version of it the data holds. `now` names a current squad player (a key in
// src/scout.js SQUAD) or null when the free data has no current player for that shirt yet; `peakIds`
// are the StatsBomb player ids whose pooled peak-era record fills the shirt (more than one = a
// position shared across the peak, pooled). `era` is which peak season the peak record is drawn from.
export const GAME = {
  Liverpool: {
    club: "Liverpool",
    peakName: "Liverpool 2018/19",
    peakBlurb: "Klopp's side across the two finals the free data holds: Kyiv 2018 and Madrid 2019.",
    source: "finals",
    finals: LFC_PEAK_FINALS,
    nowSeason: "lfcNow",
    shirts: [
      { slot: "CB", label: "Centre-back", group: "cb", now: "vandijk", peakIds: [3669], peakName: "Van Dijk", era: "2019" },
      { slot: "CM", label: "Midfield", group: "cm", now: "szoboszlai", peakIds: [3532, 3567], peakName: "Henderson & Wijnaldum", era: "2019" },
      { slot: "AM", label: "The creator", group: "am", now: "wirtz", peakIds: [3629], peakName: "Mané", era: "2019" },
      { slot: "ST", label: "The front three", group: "fw", now: "isak", peakIds: [3535, 3531], peakName: "Firmino & Salah", era: "2019" },
    ],
  },
  Barcelona: {
    club: "Barcelona",
    peakName: "Barcelona 2010/11 & 2014/15",
    peakBlurb: "Pep's 2010/11 side and the MSN front three of 2014/15, from the La Liga seasons in full.",
    source: "league",
    nowSeason: "barcaNow",
    shirts: [
      { slot: "RW", label: "Right wing", group: "am", now: "yamal", peakIds: [5503], peakSeason: "barcaPep", peakName: "Messi", era: "2010/11" },
      { slot: "LW", label: "Left wing", group: "am", now: "raphinha", peakIds: [4320], peakSeason: "barcaMSN", peakName: "Neymar", era: "2014/15" },
      { slot: "CM", label: "Midfield", group: "cm", now: null, nowName: "the 2020/21 midfield", nowIds: [8118, 30486], peakIds: [20131, 5216], peakSeason: "barcaPep", peakName: "Xavi & Iniesta", era: "2010/11" },
      { slot: "ST", label: "The striker", group: "fw", now: null, nowName: "Griezmann", nowIds: [5487], peakIds: [5246], peakSeason: "barcaMSN", peakName: "Suárez", era: "2014/15" },
    ],
  },
};

// Team-level metrics The Verdict tallies, all higher-is-better, computed per 90 from a side's pooled
// events. A pressing proxy stands in for a stat the data has no single field for.
export const TEAM_METRICS = [
  { key: "goals90", label: "Goals per 90", d: 2 },
  { key: "npxg90", label: "Expected goals per 90", d: 2 },
  { key: "shots90", label: "Shots per 90", d: 1 },
  { key: "finalThirdPassPct", label: "Pass completion into the final third", pct: true },
  { key: "pressures90", label: "Pressures per 90 (a pressing proxy)", d: 1 },
];

// The four La Liga Barcelona seasons / Premier League season / finals that a Guess the Side chart can
// be drawn from, with the human name and the era tag a guess is scored against.
export const SIDE_OPTIONS = {
  Barcelona: [
    { key: "pep11", name: "Pep's 2010/11 Barcelona", era: "peak" },
    { key: "msn15", name: "The 2014/15 MSN side", era: "peak" },
    { key: "now21", name: "Barcelona 2020/21 (now)", era: "now" },
  ],
  Liverpool: [
    { key: "madrid19", name: "The Madrid 2019 final side", era: "peak" },
    { key: "kyiv18", name: "The Kyiv 2018 final side", era: "peak" },
    { key: "now16", name: "Liverpool 2015/16 (now)", era: "now" },
  ],
};
