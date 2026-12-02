# TIDE CLAW — Tide Pool Defender

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/putri43/tide-claw-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/putri43/tide-claw-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun "Make the best arcade game" bounty ($100). You are a big red crab guarding tide pools on a sunny beach. **One rule: snap close, shoot far — don't let the gulls take the pearls.**

## How to play

- **Move:** mouse or arrow keys / WASD — the crab chases the cursor.
- **Click:** flick a shell toward the pointer (+300 × chain).
- **Space / X:** claw snap — a close-range arc that pays +1,200 × chain. One hit costs a life and drops the chain to x1, so snap close only when it counts.
- **Gulls:** dive for the pearls in your pools. A gull that escapes with a pearl costs you the pearl and the chain.
- **Jellyfish:** sting on touch — pop them from afar (+400 × chain). **Hermit crabs:** scuttle in and steal your shells. **Starfish:** a golden bonus worth +5,000 × chain.
- **Waves:** 9 named tides — LOW TIDE, GULL RUSH, JELLY DRIFT, HERMIT MARCH, then the GREAT HERON boss on wave 5 — then KING TIDE and beyond.
- **Lives:** 3 claws. Lose them all and the tide takes the pearls.
- **R:** instant restart · **P:** pause · **M:** mute · **Enter/Space:** start.

Score is shown at the top, claws in the top-left corner, wave number top-right, and game over shows the final score with the reason the tide won.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Deterministic stills for the screenshots: `?shot=cover|tide|boss|over&seed=1`. The whole game is static files under `game/` (no build step, no network requests, no external assets).

---

<sub>Entered on [make.fun](https://make.fun/?ref=t70w2dhy&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
