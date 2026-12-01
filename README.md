[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?ref=hajilok)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/hajilok/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?ref=hajilok)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/hajilok/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?ref=hajilok)

# Mossbell Garden — a cosy 56-day gardening game with seasons, soil and prize crops

Plant, water, weed and harvest your way to 200 coins before Day 56 in
**Mossbell Garden**, a complete browser gardening game drawn entirely on
one canvas with vanilla JavaScript — no libraries, no network, no assets
to download.

## How it plays

- **24 beds in a 6×4 garden.** Click a seed in the pouch, then a bed to
  plant it. Click a ripe crop to harvest it for coins.
- **Six crops on six schedules.** Radish (2 days) and lettuce (3) pay
  fast; carrot (3) and tomato (5) pay mid-game; sunflower (6) cheers its
  neighbours with +25% growth; pumpkin (8) is the slow giant worth 45
  coins. A lucky few grow up as prize crops worth 3×.
- **Four seasons, 14 days each.** Crops grow 1.4× in their favourite
  season and 0.5× out of it, so the calendar on screen is a real choice:
  plant spring greens in spring, tomatoes in summer, roots in autumn,
  and rest the beds in winter.
- **Soil that carries between days.** Every bed has moisture (sun dries
  it, rain soaks it for free, the watering can refills it) and fertility
  (crops drain it, compost restores it). Dry or tired soil slows growth;
  weeds sprout overnight and must be pulled.
- **Weather with a forecast.** Each day is sunny, cloudy or rainy, and
  the HUD shows tomorrow's weather so you can plan watering.
- **Immediate feedback.** Every action answers at once — a toast, a
  sound blip, a growth bar that moves — and Space (or the End Day
  button) closes the day cleanly: crops grow, weather rolls, weeds may
  sprout, and the season turns.

## Controls

| Input | Action |
| --- | --- |
| Click seed (or keys 1–6) | Select a seed |
| Click a bed | Plant / harvest a ripe crop |
| Q / W / E / R | Seed pouch / watering can / compost / weed puller |
| Space or End Day button | Advance one day |
| M | Mute the sound blips |
| R (after the season ends) | Start a new season |

## Run it

```sh
node serve.ts        # http://localhost:8080
```

## Files

- `game/index.html` — canvas page and UI shell
- `game/src/config.js` — crops, seasons, tuning, layout
- `game/src/state.js` — plots, soil, days, economy
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse and keyboard handling
- `game/src/random.js` — seeded RNG, weather, weed and prize rolls
- `game/src/audio.js` — WebAudio blips (plant, water, harvest)
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — game loop and wiring
- `main.ts` — make.fun program/v1 entrypoint (writes `dossier.json`)

Screenshots: `?shot=cover`, `?shot=harvest`, `?shot=rain` and `?shot=dusk`
stage the garden deterministically for the four shots in `screenshots/`.

MIT licensed — see `LICENSE`.
