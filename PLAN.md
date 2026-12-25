# Big Nights — the rework

*SUPERSEDED 2026-12-25. The page is now a single FUT-style draft game: pick a formation, draft an XI from the real StatsBomb player pool (each player a 0 to 99 overall), then kick off against a CPU side for points, wins and a streak. Every other section (seven finals, Messi, Liverpool 2015/16, the squad, the four now-vs-peak modes) was removed on his instruction. See README.md for the current design. Everything below this line is kept only as the record of the earlier four-mode "now vs peak" design and no longer describes what ships.*

*Reworked 2026-12-22. This replaces the old "scouting room" framing. BUILT AND SHIPPED 2026-12-22 (commit 4d0cb10): the four-mode game was live at https://dinusanth12.github.io/big-nights/ on the free StatsBomb data. This file is kept as the design record.*

## The new idea, one line

**The team you watch now, put up against the greatest version that club ever fielded — and a game that makes you earn the comparison.** Every view on the page answers one question a fan actually argues about at the pub: *is this as good as it was?*

Two clubs, two peaks everyone already fights about:

- **Barcelona** — Pep's 2008–2012 (the 2009 sextuple, the 2010/11 side most people call the best club team ever), and the MSN front three of 2014/15 (122 goals, the treble).
- **Liverpool** — Klopp's 2018–2020: the 2019 Champions League win in Madrid and the 2019/20 league title at 99 points, the best Liverpool since the 80s.

## The logistics wall — read this first, it shapes everything

StatsBomb's **free** data is the whole engine of this site (we can't store or redistribute it, CI fetches it at build). It does **not** include the current season, and the newest club football in it is years old. Here is exactly what we have:

| Club | Best-ever side | Is it in the free data? | Newest club data we have |
| --- | --- | --- | --- |
| **Barcelona** | Pep 2010/11, MSN 2014/15 | **Yes, fully** — every La Liga season 2004/05→2020/21 is in the Messi dataset | La Liga 2020/21 |
| **Liverpool** | 2018/19 (Madrid), 2019/20 (99 pts) | **Only as two finals** — Kyiv 2018 + Madrid 2019. No league seasons except 2015/16 | EPL 2015/16 (Rodgers→Klopp, a rebuild, *not* the peak) |

Newest player data for anyone current: **Euro 2024 and Copa América 2024** (Yamal, Raphinha, Van Dijk, Szoboszlai, Wirtz), plus Leverkusen's Bundesliga 2023/24 for Wirtz.

**What this means honestly:**
1. There is **no live 2026/27 club data** anywhere in the free set. "Current" on this site has to mean *the most recent football StatsBomb has given us*, and the page should say so with a date, not pretend to be live.
2. **Barcelona's comparison is a dream** — the greatest side ever is sitting right there, season by season. We can build it in full.
3. **Liverpool's comparison is lopsided** — the peak only exists as two finals, and there's no current league season to set against it. Liverpool's side of the game has to run through the 2018/2019 finals (team level) plus each current player's best 2024 tournament (player level). Doable and still fun, but it must be labelled on the card so it isn't a lie.

If that definition of "current" isn't good enough for you, the only way to get the real 2026/27 season is a paid StatsBomb licence or scraping a site like FBref/Understat (attribution and terms-of-use risk). That's the one decision at the bottom.

## The game — how a fan learns the teams by playing

Four modes, all running on numbers precomputed at build time into the one page (no backend, same architecture as now). Every reveal ends with one fact worth remembering, so you leave knowing the team better.

**1. Now or Never** *(the spine)*
Go through the XI one position at a time. Two stat cards, names hidden: the current player and the peak-era player in that shirt. You pick who's better on the shown metric (goals/90, xG, chances created, duels…). Reveal shows who they were, the era, and the real gap. Play all eleven and you've learned the peak XI without being lectured.
- Barça: Yamal (RW) vs **Messi 2010/11** · Raphinha (LW) vs **Neymar 2014/15** · current CM vs **Xavi / Iniesta 2010/11** · current 9 vs **Eto'o / Suárez**.
- Liverpool: **Van Dijk now vs Van Dijk 2019** (same man, peak vs now — the best talking point on the site) · Szoboszlai vs **Henderson / Wijnaldum 2019** · Isak vs **Firmino / Salah 2019** · Wirtz vs **Coutinho / Mané**.
- Score = positions you called right, plus a single **"gap" number**: how many of the eleven shirts the current side actually wins. One number you can screenshot and argue about.

**2. Guess the Side**
A passing network or a shot map with every name stripped off. You guess which team it is: Pep 2011? MSN 2015? the Madrid 2019 final? now? Teaches the *shape* of each great team — Pep's dense triangle web vs Klopp's vertical, direct gegenpress look completely different on the page and you start to recognise them. Reuses the passing-network and shot-map drawing we already have, so it's cheap to build.

**3. Build the Peak XI**
Pick your all-time club XI from a pool across the eras. The site scores each pick against the data-backed canonical peak side and tells you, per 90, what you gained or lost by going off-script. The way you actually learn who the legends were and why.

**4. The Verdict** *(the payoff screen)*
After you play, the site tallies current vs peak across the shared team metrics it can compute — goals/90, xG, shot volume, pass completion into the final third, a pressing proxy — and gives a plain fan-voice verdict:
> *Your 2026 Barça clears the bar at 6 of 11 shirts. The 2010/11 side still owns the midfield by a street.*

## What's on the page, reworked around this

- **Pick a club** at the top — Liverpool or Barça — the whole page is one team's "now vs best."
- **The headline gap** — the single number from Now or Never, up top, with the honest "current = data through \<date\>" label.
- **The four game modes** above, in order: play Now or Never, then Guess the Side, then Build the Peak XI, then read The Verdict.
- **Legend cards on reveal** — each peak player's scouting file (we already have these: per-90 vs same-position peers, shot map, least likely goal), unlocked when you reveal them in a game instead of just listed.
- Keep **Messi in La Liga** and the **seven finals** as a "the receipts" section underneath — they're the evidence the peak was real, and they feed Guess the Side.

## What carries over vs what changes

- **Keep:** the StatsBomb fetch/build pipeline, the chart renderers (pitch, shot map, xG race, passing network, season chart), the scouting-file maths, the colour-blind-checked palette, the tests.
- **Change:** the organising idea goes from "here are some interesting things" to "now vs peak, as a game." The squad board becomes the Now or Never line-up. The finals and Messi sections move to supporting evidence.
- **Add:** game state + scoring in `site/app.js`; a peak-era dataset for Barça (Pep 2010/11, MSN 2014/15 pulled from the La Liga seasons already fetched) and for Liverpool (2018+2019 finals, already fetched).

## Getting the real 2026/27 season — priced (he chose this path, 2026-12-22)

The research turned up one hard truth that decides everything: **the charts that make Big Nights what it is — shot maps, passing networks, the xG race — need event-level data with x/y coordinates for every shot and pass.** Cheap football APIs don't sell that. Only enterprise event data (StatsBomb full, Opta) carries coordinates, and that's priced for clubs, not fans.

So the real 2026/27 season comes at two very different price/quality points:

| Option | What it costs | What the current season would actually look like |
| --- | --- | --- |
| **A — API-Football** (api-sports.io) | **~$19/mo Pro, ~$29/mo Ultra** (≈ $230–350/yr) | Current-season **numbers only**: goals, xG totals, chances created, pass %. **No shot maps, no passing networks** — the events feed has no shot x/y. Powers *Now or Never* and *The Verdict*; *Guess the Side* and the maps stay on the historical free data. |
| **B — Sportmonks** base + xG add-on | **€19–99/mo** for the xG add-on on top of a paid base plan (≈ €250–1,200/yr) | Numbers + xG, and pass coordinates **only where optical tracking exists** (not reliable for EPL/La Liga) and **no shot freeze frames**. Marginally more than A for a lot more money. |
| **C — StatsBomb full / Opta** (enterprise) | **~£3,000–8,000/yr** individual StatsBomb; **$5k–50k+/yr** Opta | The only one that gives the current team at **full chart parity** — real 2026/27 shot maps, passing networks, xG race, exactly what the site does today but live. A club-budget spend, not a fan-project one. |

**The honest read:** there is no option that gives the current team the signature charts for a sane price. Option C preserves the whole identity of the site but costs thousands a year. Options A/B get live 2026/27 *numbers* for ~$20–100/month, but the current-season views become stat cards, not the maps — a mixed-fidelity site where "now" is numbers and "the best-ever" is the full charts.

**RESOLVED 2026-12-22 — he chose the free option. No paid data.** "Current" means the latest football StatsBomb free gives us (Euro/Copa 2024 for players, 2020/21 La Liga / 2015/16 Liverpool for clubs), labelled on the page with its date. The table above stays as the record of why the paid paths were rejected: none gives the current team the signature charts at a fan-project price. Build proceeds on the free data, full chart fidelity throughout, with the honest "current = data through \<date\>" framing from the top of this plan.

*Sources: [LSports 2026 sports-data cost guide](https://www.lsports.eu/blog/sports-data-cost), [SportDex API-Sports pricing](https://sportdex.net/providers/api-sports/), [Sportmonks xG pricing](https://www.sportmonks.com/football-api/xg-data/), [Sportmonks events docs](https://docs.sportmonks.com/v3/tutorials-and-guides/tutorials/includes/events), [StatsBomb/Hudl pricing overview](https://apis.io/providers/statsbomb/).*
