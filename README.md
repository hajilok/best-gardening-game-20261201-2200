[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?ref=41fw6r6c)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/hajilok/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?ref=41fw6r6c)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/hajilok/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?ref=41fw6r6c)

# Mossbell Garden — A Season of Small Harvests

A complete, original gardening game that runs entirely offline in a desktop browser. Plant six crops across six raised beds, keep the soil watered, chase the season that rewards each crop, and earn 200 coins before Summer ends.

## How it plays

- **Plant** — pick a seed packet from the Seed Pouch, then click an empty plot. Keys `1`–`4` switch tools, `Tab` cycles seeds. Six crops pay off on different schedules: Radish in 2 days, Lettuce in 3, Carrot in 4, Tomato in 5, Sunflower in 6, Pumpkin in 8.
- **Water** — the gardener carries the watering can in hand; moisture carries between days, and dry soil stalls growth. Rain days water every bed for free.
- **Seasons matter** — in-season crops grow 40% faster, out-of-season ones at half speed, so the real choice is what to plant now versus what the season rewards. Sunflowers cheer their bed-mates on (+20% growth).
- **Soil is a resource** — planting and harvesting tire a plot; compost restores it. Weeds sneak in overnight and must be pulled with the shovel.
- **Harvest** — ripe crops glow and sparkle. A well-tended crop (rich soil, moist bed) pays double as a prize crop. Earn 200 coins by the end of Summer (Day 56) to reach the goal, then keep growing.
- **End the day** — `Space` or the End Day button advances the calendar overnight: crops grow, moisture falls, weather rolls for tomorrow. The season calendar, weather forecast, seed inventory and harvest basket stay on screen the whole time.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Staged screenshot scenes live at `?shot=cover|harvest|rain|dusk` — each one
pre-grows the same garden through the game's own actions, so every
screenshot is a real render of the code.

No build step, no network requests: every script is a file under `game/`, all art is procedural canvas drawing, all sounds are synthesised with WebAudio.

## Layout

- `game/index.html` — the page; `game/src/main.js` — game loop and wiring
- `game/src/config.js` — crops, seasons, weather, economy tuning
- `game/src/state.js` — garden state, actions, day advancement
- `game/src/render.js` — sky, beds, plants, gardener, HUD
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/shots.js` — staged screenshot states (`?shot=cover|harvest|rain|dusk`)
- `game/src/random.js` — seeded PRNG for deterministic scenery
- `main.ts` — make.fun entrypoint: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
