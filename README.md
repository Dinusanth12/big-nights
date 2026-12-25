# Big Nights

[![ci](https://github.com/Dinusanth12/big-nights/actions/workflows/ci.yml/badge.svg)](https://github.com/Dinusanth12/big-nights/actions/workflows/ci.yml)

A FUT-style draft game. Build an all-time XI from real players, each rated only on what he did in StatsBomb's free event data, then kick off against a CPU side for points, wins and a streak. One page, no backend.

**Live site:** https://dinusanth12.github.io/big-nights/

## The game

Pick a formation, then draft eleven players. For every slot you get a small shortlist drawn from the pool for that position; pick one and the overall lands on the pitch. Each player carries a 0 to 99 overall worked out from his per-90 output against everyone who played the same position at the same tournaments. The colour on each overall runs on a smooth 50 to 99 ramp, no tiers and no grade out of anything.

When the XI is full, kick off. The match is simulated from the rating gap between your side and a CPU draft, so a stronger squad wins more often but never always. A win banks three points and extends your streak, a draw banks one, a loss resets the streak. Points, wins, current streak and best streak persist in the browser, so a career builds across sessions. Auto-draft fills the XI for you; reset clears it.

Every number is a pure function with its own unit tests in `test/`.

## How it's built

```
scripts/fetch.mjs   reads StatsBomb's public repository, caches files in .cache/statsbomb
scripts/build.mjs   scouts the tournaments, builds the per-position player pool, renders dist/index.html
src/scout.js        minutes from lineups, per-90 counts, position groups, peer sets
src/stats.js        shot and event rollups used by the scout
src/draft.js        the pool, overalls, candidate draws, chemistry, squad rating, CPU draft, match sim
src/draftpage.js    the game section markup and the JSON pool handed to the browser
src/page.js         page shell and the StatsBomb credit
site/               stylesheet and the browser script that runs the game
```

The browser script runs the game from the same tested engine (`src/draft.js`) the build uses. Only the per-position player pool is shipped to the page as JSON, no raw match data. No chart library and no runtime dependencies, just Node 22.

## The data

All match data and player ratings are derived from [StatsBomb](https://github.com/statsbomb/open-data) open data, used under their open data terms.

<img src="https://raw.githubusercontent.com/statsbomb/open-data/master/img/SB%20-%20Icon%20Lockup%20-%20Colour%20positive.png" alt="StatsBomb" width="220">

The terms don't allow the data to be redistributed, so none of it is in this repository. GitHub Actions fetches it at build time and only the finished pool is deployed.

## Run it yourself

```
npm test          # fixture-data tests, no network needed
npm run build     # first run downloads the match files, then writes dist/
```

Open `dist/index.html` in a browser, or serve the folder with any static server.

## Licence

The code is MIT licensed. The data stays StatsBomb's.

This is an unofficial fan project, not affiliated with StatsBomb.
