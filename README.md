# VERDANT VALE

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/ariffforai/verdant-vale-garden/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/ariffforai/verdant-vale-garden/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Tend 12 beds through four seasons — plant, water, harvest — and earn **600 coins** by the Harvest Festival on Day 28.

Bounty page: https://make.fun/bounty/best-gardening-game-20261201-2200

## How to play

Serve `game/` with any static server and open `index.html` in a desktop browser. No build step, no network requests, no files beyond `game/`.

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

- **WASD / Arrows** — walk the gardener (watering can always in hand)
- **Click a bed** — plant the selected seed / water / harvest / shoo aphids / clear wilt
- **1–5** — select a seed · **B** — buy the selected seed · **Space** — water · **E** — harvest
- **R** — refill the can at the pond · **N** — end the day · **P / Esc** — pause

## The rules

- **One verb:** tend. Everything else follows.
- **Crops pay off on different schedules:** Lettuce 2 days / 8c, Carrot 3d / 14c, Tomato 4d / 24c, Pumpkin 6d / 45c, Moonmelon 5d / 60c. Each season has a **star crop that sells for double** (Spring Lettuce, Summer Tomato, Autumn Pumpkin, Winter Moonmelon) — plant now, or wait for the season that rewards it.
- **Water and soil carry between days:** a crop grows overnight only if its bed was watered; watered soil stays moist into the next day. A bed dry for 2 days wilts and must be cleared. Rain waters every bed free; drought dries soil twice as fast.
- **Threats:** aphids swarm a bed and eat a growth stage a day (click to shoo); crows steal a ripe crop on some nights — build a scarecrow (40c) to stop them.
- **The basket sells at dusk:** everything harvested during the day is sold when the day ends, star crops at double. Reach 600 coins by the end of Day 28 to win the Harvest Festival.

## The garden

- 12 beds, a pond to refill the can, a tool shed, a scarecrow to build
- A season calendar (4 seasons × 7 days) with the star crop of each season
- Seed and harvest inventories with live counts, a coins-to-goal bar, energy and water-can meters
- Procedural WebAudio sounds only — no audio files, no network

## Screenshots

`?shot=cover|harvest|drought|festival` renders each staged scene deterministically (see `shots.json`).
