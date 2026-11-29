# ember-clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/recx82-ship-it/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/recx82-ship-it/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** — a complete two-player fighting game on a dusk rooftop. Four original fighters (ASH the Ember Knight, GALE the Storm Duelist, BRAMBLE the Thorn Warden, VOLT the Spark Runner) fight best-of-3 rounds on one keyboard, or against the CPU. Jab, kick and sweep each have distinct reach and recovery; block by holding away from your foe (sweeps beat a standing block — crouch to stop them); build super meter and spend 35 on a unique special per fighter: Ember Bolt fireball, Cyclone Rush lunge, Root Slam ground wave, Arc Dash pass-through. Hits stop the action, sparks fly, the screen shakes, and a K.O. plays out in slow motion. All art is procedural canvas drawing and all sounds are synthesized live with WebAudio — no assets, no network requests.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Or serve `game/` with any static HTTP server and open `game/index.html`.

## Controls

| | P1 | P2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Jab | F | , |
| Kick | G | . |
| Sweep | V | / |
| Special (35 super) | H | ' |
| Dash | Left Shift | Right Shift |

ENTER starts a 2-player match, C starts versus CPU, M mutes. Block by holding away from your opponent.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
