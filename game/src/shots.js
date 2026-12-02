// The screenshot scenes behind ?shot=start|play|forge|end. Each one plays the real rules
// forward from a fresh world with a scripted player — a first-try forge, a wrong forge
// against a decoy word, a lost round — so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { REVEAL_SECONDS } from './config.js';
import { compoundOf, isAnswer } from './words.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Pick the tile holding `word` in the current round. */
function pickWord(world, word) {
  const index = world.state.tiles.indexOf(word);
  if (index !== -1) world.pick(index);
}

/** Forge the current round's answer pair right away (no fuse wait). */
function solveRound(world) {
  const round = world.round();
  pickWord(world, round.a);
  pickWord(world, round.b);
  world.forgeNow();
}

/**
 * A decoy pair from the current rack: two tiles that forge a real word that is NOT the
 * answer. `used` holds the words already tried, so a scene can make several different
 * wrong forges in one round. Returns the tile indices, or null when there is none.
 */
function decoyPair(world, used) {
  const round = world.round();
  const tiles = world.state.tiles;
  let fallback = null;
  for (let i = 0; i < tiles.length; i += 1) {
    for (let j = i + 1; j < tiles.length; j += 1) {
      const made = compoundOf(tiles[i], tiles[j]);
      if (made === null || isAnswer(round, tiles[i], tiles[j])) continue;
      if (fallback === null) fallback = [i, j];
      if (!used.has(made)) {
        used.add(made);
        return [i, j];
      }
    }
  }
  return fallback;
}

/** Forge a wrong pair: the decoy word, or any non-answer pair when no decoy is fresh. */
function wrongForge(world, used) {
  const pair = decoyPair(world, used);
  if (pair === null) return;
  world.pick(pair[0]);
  world.pick(pair[1]);
  world.forgeNow();
}

/** Move past the reveal banner into the next round (or the end of the game). */
function advance(world) {
  world.step(REVEAL_SECONDS + 0.1);
}

/**
 * Set `world` to the named scene (start, play, forge or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    solveRound(world);
    advance(world);
    const used = new Set();
    wrongForge(world, used);
    // One tile of the answer already picked, the message still showing.
    pickWord(world, world.round().a);
    return { screen: SCREEN_PLAY, best: 100 };
  }
  if (name === 'forge') {
    solveRound(world);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    const used = new Set();
    for (let round = 0; round < 4; round += 1) {
      solveRound(world);
      advance(world);
    }
    wrongForge(world, used);
    solveRound(world);
    advance(world);
    wrongForge(world, used);
    wrongForge(world, used);
    wrongForge(world, used);
    advance(world);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
