# sunset-shoals-gp

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/liu-zhengqi/sunset-shoals-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/liu-zhengqi/sunset-shoals-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Sunset Shoals GP** — an original top-down kart racer that plays fully offline
in a desktop browser. Eight karts on a sunset island circuit, 3 laps, item
boxes (🚀 nitro, 🍌 banana, ⭐ star shield), drift-boost cornering, live
standings, lap times, a minimap and a photo-finish results screen. You start
last on the grid: overtake the whole field and cross the line first.

## Run it

Open `game/index.html` in Chrome — no server, no network, no dependencies.
Or hand the entry in with Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- `W A S D` / arrow keys — drive
- `SHIFT` — drift (hold through a corner, release for a mini-turbo)
- `SPACE` — use item
- Touch buttons appear on mobile

## Layout

- `main.ts` — copies `game/` + `screenshots/` to the output and writes
  `dossier.json` via the vendored make.fun library
- `vendor/makefun-game.ts` — kit library, copied unchanged
- `game/index.html` + `game/src/track.js` (circuit), `render.js` (drawing),
  `game.js` (race logic) — plain Canvas 2D, zero external assets
- `screenshots/` — 4 real captures of the game running

MIT licensed (see `LICENSE`); `vendor/makefun-game.ts` remains under its own
terms.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
