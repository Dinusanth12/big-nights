# Big Nights

[![ci](https://github.com/Dinusanth12/big-nights/actions/workflows/ci.yml/badge.svg)](https://github.com/Dinusanth12/big-nights/actions/workflows/ci.yml)

A Liverpool and Barcelona fan's scouting room. A single page of charts drawn from StatsBomb's free event data.

**Live site:** https://dinusanth12.github.io/big-nights/

## What's on it

- **The squad.** A team sheet of favourites from both clubs: Isak, Wirtz, Szoboszlai, Nyoni and Van Dijk for Liverpool, Yamal and Raphinha for Barcelona, with Messi and Neymar on the bench as legends. Tap a player for his scouting file: every number per 90 minutes, set against everyone who played his position at the same tournaments, his shot map, and his least likely goal. StatsBomb's free data stops short of the current season, so the files use World Cups 2018 and 2022, Euros 2020 and 2024, the 2024 Copa América and Leverkusen's unbeaten 2023/24 for Wirtz. A head to head puts any two side by side.
- **Seven finals.** Every European Cup and Champions League final the two clubs played that StatsBomb has released: Istanbul 2005, Athens 2007, Rome 2009, Wembley 2011, Berlin 2015, Kyiv 2018 and Madrid 2019. Each one gets a shot map, an expected goals race minute by minute, and the passing network of the Liverpool or Barcelona starting eleven up to their first substitution.
- **Messi in La Liga.** All of his league shots for Barcelona from 2004/05 to 2020/21. A season chart sets his goals against his xG, penalties left out, and a shot map shows any single season or the whole run.
- **Liverpool 2015/16.** The season Jürgen Klopp took over from Brendan Rodgers, eight games in. xG for and against, averaged over six games at a time, with the handover marked, and the before and after numbers worked out from the data.

Hover any shot or minute for the detail. The page works in light and dark mode.

## How it's built

```
scripts/fetch.mjs   reads StatsBomb's public repository, caches files in .cache/statsbomb
scripts/build.mjs   checks the numbers, scouts five tournaments, renders dist/index.html
src/stats.js        shots, goals, xG race, passing networks, season rollups
src/scout.js        minutes from lineups, per-90 counts, position groups, peer sets
src/squadpage.js    the board, the scouting files and the head to head
src/svg.js          the chart drawing: pitch, shot maps, race, network, season charts
src/page.js         page copy and layout
site/               stylesheet and the small script for tooltips and pickers
```

No chart library and no runtime dependencies, just Node 22. The build refuses to finish if the goals it counts from the event data don't match the final score StatsBomb records for each match.

## The data

All match data and xG values belong to [StatsBomb](https://github.com/statsbomb/open-data) and are used under their open data terms.

<img src="https://raw.githubusercontent.com/statsbomb/open-data/master/img/SB%20-%20Icon%20Lockup%20-%20Colour%20positive.png" alt="StatsBomb" width="220">

The terms don't allow the data to be redistributed, so none of it is in this repository. GitHub Actions fetches it at build time and only the finished charts are deployed. StatsBomb's set has 519 of Messi's 520 La Liga games, which is why the site counts 472 league goals against the official 474.

## Colours

Liverpool red, Barcelona blue and a neutral grey for the opposition, with separate shades for light and dark mode. Each pair was checked by its OKLab distance under simulated protanopia, deuteranopia and tritanopia. The closest pair, blue against grey under tritanopia in light mode, is 9.3 apart, above the usual floor of 8. Every chart also labels its teams in text, so nothing relies on colour alone.

## Run it yourself

```
npm test          # 25 tests on fixture data, no network needed
npm run build     # first run downloads about 870 match files, then writes dist/
```

Open `dist/index.html` in a browser, or serve the folder with any static server.

## Licence

The code is MIT licensed. The data stays StatsBomb's.

This is an unofficial fan project, not affiliated with Liverpool FC, FC Barcelona or StatsBomb.
