# Compound Forge

[![Make the best word game](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tranquilnaturevista-code/compound-forge/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tranquilnaturevista-code/compound-forge/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An original word game, built for [make.fun's Build a Word Game People Want to Play bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

Two little words walk into a forge. One big word walks out. Each round gives you a
clue and eight word-tiles. Pick two tiles and forge them into the one compound word
the clue wants — SUN + FLOWER = SUNFLOWER. The twist: the rack is full of decoys
that forge REAL words of their own (RAINBOW, MOONLIGHT, SUNFISH), so the only way
to pick the right pair is to read the clue. A wrong forge costs a try (three per
round) and reveals a hint; the game tells you honestly whether your pair was a real
word that didn't fit the clue, or not a word at all. Solve all six rounds, first-try
forges score 100 points, and the forge names you Master Smith.

## How to play

- **Click a tile** (or press **1–8**) — pick it; pick a second tile and the forge
  lights. Click a picked tile again while the fuse burns to take it back.
- **Arrow keys** — move the focus across the rack, **Space / Enter** — pick the
  focused tile, **Backspace** — clear your picks.
- **H** — how to play, **P** — pause, **M** — mute, **R** — restart after game over.
- **Click / Enter** — start and restart.

A first-try forge scores 100 points; each wrong forge in the round costs 25. Three
wrong forges lose the round and the answer is revealed. The best score is kept in
your browser.

## Play it

Open `game/index.html` in a desktop browser, or serve the `game/` folder with any
static server (`node serve.ts`, then http://localhost:8080). No build step, no
network requests — every sound is synthesised in code.

## Files

- `game/` — the playable game (HTML5 Canvas, vanilla ES modules)
- `game/src/` — one file per job: `config`, `random`, `words`, `world`, `input`,
  `audio`, `render`, `shots`, `main`
- `screenshots/` — real renders of the game: how-to-play, a round in progress, a
  forge, and the end of a game
- `main.ts` — the entrypoint that hands the game in
