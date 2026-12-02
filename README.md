# gardening-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/wl0502749-code/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/wl0502749-code/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Sunpatch Garden is a tiny original gardening game. Plant four kinds of crops in twelve beds, keep the soil wet with your watering can, pull weeds, shoo aphids, and sell the harvest at market. Each season has a coin goal — miss it and you lose a heart — and every crop grows best in its favourite season. Grow through all four seasons to finish the year and earn your grade.

## Run it

Play it locally (Node 22+):

```sh
node serve.ts --port 18425
```

Then open http://localhost:18425 in a desktop browser. Keyboard (WASD/arrows to walk, 1–4 pick a seed, 5 watering can, 6 basket, Space use the bed, R refill at the pond, P pause) and mouse (click a bed to plant, water or harvest) both work. No network requests: the game is plain static files under `game/`.

Package the entry (writes `game/`, `screenshots/` and `dossier.json` to `/output`, or to `$MAKEFUN_OUTPUT_DIR` when set):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=4rzbqkgp&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
