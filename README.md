# Big Nights

[![ci](https://github.com/Dinusanth12/big-nights/actions/workflows/ci.yml/badge.svg)](https://github.com/Dinusanth12/big-nights/actions/workflows/ci.yml)

The side you watch now against the greatest version your club ever fielded, played as a game. One page, no backend, every number drawn from StatsBomb's free event data.

**Live site:** https://dinusanth12.github.io/big-nights/

## The game

Pick a club, Liverpool or Barcelona, and play four short rounds of now against peak. The peak is the best side each club has fielded in the StatsBomb set: Pep Guardiola's Barcelona of 2010/11 with the Messi, Suárez and Neymar front line of 2014/15, and Jürgen Klopp's Liverpool through the 2018 and 2019 Champions League finals. "Now" means the newest free data there is, labelled with its date on the page, never anything live or paid.

- **Now or Never.** Shirt by shirt, the player you watch now against the greatest version in that shirt, per 90 minutes. Reveal who takes it. The headline is one plain number: the shirts the current side wins, out of the shirts the data can decide.
- **Guess the Side.** One of the club's teams with the names stripped off, shown as its passing shape and its shots. Read it, then call whether you are looking at the side now or a peak era.
- **Build the Peak XI.** For each shirt, keep the current player or bring back the legend, and see what the swap wins and loses per 90.
- **The Verdict.** The whole side now against its best-ever self across the team numbers, ending in one plain fan-voice line.

Every round is a pure function with its own unit tests in `test/`. There are no tiers and no score out of anything: a shirt is won or lost, a guess is right or wrong, the headline is a count.

## The receipts

Below the game, the same charts that started this project, as supporting evidence.

- **Seven finals.** Every European Cup and Champions League final the two clubs played that StatsBomb has released: Istanbul 2005, Athens 2007, Rome 2009, Wembley 2011, Berlin 2015, Kyiv 2018 and Madrid 2019. Each gets a shot map, an expected goals race minute by minute, and the passing network of the Liverpool or Barcelona starting eleven up to their first substitution.
- **Messi in La Liga.** All of his league shots for Barcelona from 2004/05 to 2020/21. A season chart sets his goals against his xG, penalties left out, and a shot map shows any single season or the whole run.
- **Liverpool 2015/16.** The season Klopp took over from Brendan Rodgers, eight games in. xG for and against, averaged over six games at a time, with the handover marked, and the before and after numbers worked out from the data.
- **The squad.** The scouting files behind the current players: every number per 90 minutes, set against everyone who played the same position at the same tournaments, a shot map, and the least likely goal.

StatsBomb's free data stops short of the current club season, so "now" for the players uses the latest internationals in the set (Euro 2024 and the 2024 Copa América) and "now" for the team numbers uses each club's most recent released league season. Every "now" is labelled with its date on the page so nothing is passed off as more current than it is. Hover any shot or minute for the detail. The page works in light and dark mode.

## How it's built

```
scripts/fetch.mjs   reads StatsBomb's public repository, caches files in .cache/statsbomb
scripts/build.mjs   checks the numbers, scouts the tournaments and the peak eras, renders dist/index.html
src/stats.js        shots, goals, xG race, passing networks, season and team rollups
src/scout.js        minutes from lineups, per-90 counts, position groups, peer sets
src/game.js         Now or Never: the shirt duels and the headline count
src/modes.js        Guess the Side, Build the Peak XI and The Verdict
src/peaks.js        which seasons make each club's peak, and the current labels
src/gamepage.js     the game section markup and the JSON handed to the browser
src/squadpage.js    the scouting files and the head to head
src/svg.js          the chart drawing: pitch, shot maps, race, network, season charts
src/page.js         page copy and layout
site/               stylesheet and the small script for the game and the tooltips
```

The browser script is a thin renderer. Every game number is worked out at build time by the tested functions in `src/`, rounded, and shipped to the page as JSON, so nothing about who wins a shirt is decided in the browser. No chart library and no runtime dependencies, just Node 22. The build refuses to finish if the goals it counts from the event data don't match the final score StatsBomb records for each match.

## The data

All match data and xG values belong to [StatsBomb](https://github.com/statsbomb/open-data) and are used under their open data terms.

<img src="https://raw.githubusercontent.com/statsbomb/open-data/master/img/SB%20-%20Icon%20Lockup%20-%20Colour%20positive.png" alt="StatsBomb" width="220">

The terms don't allow the data to be redistributed, so none of it is in this repository. GitHub Actions fetches it at build time and only the finished charts are deployed. StatsBomb's set has 519 of Messi's 520 La Liga games, which is why the site counts 472 league goals against the official 474.

## Colours

Liverpool red, Barcelona blue and a neutral grey for the opposition, with separate shades for light and dark mode. Each pair was checked by its OKLab distance under simulated protanopia, deuteranopia and tritanopia. The closest pair, blue against grey under tritanopia in light mode, is 9.3 apart, above the usual floor of 8. Every chart also labels its teams in text, so nothing relies on colour alone.

## Run it yourself

```
npm test          # fixture-data tests, no network needed
npm run build     # first run downloads the match files, then writes dist/
```

Open `dist/index.html` in a browser, or serve the folder with any static server.

## Licence

The code is MIT licensed. The data stays StatsBomb's.

This is an unofficial fan project, not affiliated with Liverpool FC, FC Barcelona or StatsBomb.
