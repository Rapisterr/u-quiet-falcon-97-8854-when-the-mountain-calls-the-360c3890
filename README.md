# When the Mountain Calls — The ASCII Roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Rapisterr/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Rapisterr/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

An original desktop browser roguelike drawn in ASCII, built for the
[make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890):
**When the Mountain Calls: The ASCII Roguelike**.

One adventurer, shown as `@`, crosses a seeded mountain pass of nine
connected regions, one keyboard turn at a time. Each seed sets exactly one
quest — recover a relic, break a curse, or drive out a beast. A true clue
points the way, the gear you find gets you past the danger, and the pass is
changed when you turn back through it. Death ends the run, and the run
reports its outcome.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
http://localhost:8080). No network, no build step.

- **Move:** arrows / WASD / HJKL — one turn per keypress
- **G** take gear · **E** use the relic, shrine or beast · **X** eat rations
- **.** wait a turn · **?** help

Every ordinary encounter is a real choice: **Fight** (a round per press),
**Sneak** past (turns and a chance), **Use gear** (lantern, rations, rope,
horn — whatever fits), or **Retreat** (turns, and it may follow). Each
costs something different.

Finish the quest, then walk home to the Trailhead (Region 1). The pass
will not be the pass you left: rockfall buries the old trail, a new cut
opens, the storm moves in, and the mountain wakes.

## Layout

- `game/src/rng.js` — seeded random numbers
- `game/src/data.js` — regions, gear, creatures, quests (tables only)
- `game/src/world.js` — the seeded nine-region pass, and the changed pass
- `game/src/quest.js` — the seed's one quest and its true clue
- `game/src/gear.js` — what gear does, and how it gates danger
- `game/src/encounter.js` — ordinary encounters and their four choices
- `game/src/render.js` — the ASCII screen: map, quest panel, overlays
- `game/src/input.js` — the keyboard, one turn per keypress
- `game/src/main.js` — the run: state, turns, winning and dying
- `game/src/shots.js` — deterministic staging for the screenshots
- `main.ts` — the make.fun entrypoint: copies `game/` + `screenshots/`,
  writes `dossier.json` with the vendored `makefun-game.ts` library

## Screenshots

Four real renders of the game (seed `MOUNTAIN-7`, quest: Recover the Relic):

1. `1-cover.jpg` — the pass, the panel (seed, region, quest, clue, gear)
2. `2-encounter.jpg` — an ordinary encounter with its real choice
3. `3-return.jpg` — the changed pass on the way back
4. `4-end.jpg` — the run's end, with its outcome

## Credits

Art: pure ASCII, drawn in code — no external assets. An original game,
not a fork or port of any existing roguelike.
