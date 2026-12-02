// The game's rules and state, with no drawing and no browser in it: the rounds, the
// picked tiles, the forge, the tries, the score and the reveal. step() advances the forge
// fuse and the reveal banner; pick() and forgeNow() are what the player (or a screenshot
// scene) calls. Nothing here allocates after createWorld returns.

import {
  FLASH_SECONDS, FORGE_FUSE_SECONDS, POINTS_FIRST_TRY, POINTS_FLOOR, POINTS_PER_WRONG,
  REVEAL_SECONDS, ROUNDS_PER_GAME, TRIES_PER_ROUND,
} from './config.js';
import { shuffle } from './random.js';
import { answerOf, compoundOf, isAnswer, ROUNDS } from './words.js';

export const EVENT_FORGED = 1;
export const EVENT_WRONG = 2;
export const EVENT_ROUND_LOST = 4;
export const EVENT_OVER = 8;

export function createWorld(random) {
  const state = {
    roundOrder: [],
    roundIndex: 0,
    tiles: [],
    clue: '',
    results: [],
    picked: [],
    focus: 0,
    hover: -1,
    tries: TRIES_PER_ROUND,
    wrongThisRound: 0,
    score: 0,
    solved: 0,
    lost: 0,
    message: '',
    hint: '',
    flash: 0,
    flashBad: false,
    fuse: 0,
    reveal: null,
    over: false,
  };

  function round() {
    return ROUNDS[state.roundOrder[state.roundIndex]];
  }

  function startRound() {
    const current = round();
    state.tiles = shuffle(random, current.tiles);
    state.clue = current.clue;
    state.picked = [];
    state.focus = 0;
    state.tries = TRIES_PER_ROUND;
    state.wrongThisRound = 0;
    state.message = 'Pick two tiles to forge the word the clue wants.';
    state.hint = '';
    state.flash = 0;
    state.fuse = 0;
    state.reveal = null;
  }

  function reset() {
    state.roundOrder = shuffle(random, ROUNDS.map((_, i) => i)).slice(0, ROUNDS_PER_GAME);
    state.roundIndex = 0;
    state.score = 0;
    state.solved = 0;
    state.lost = 0;
    state.over = false;
    state.results = [];
    startRound();
  }

  function tileWord(index) {
    return state.tiles[index];
  }

  /** Pick (or unpick) a tile. Picking the second tile lights the fuse, not the forge:
      unpicking while the fuse burns cancels it. */
  function pick(index) {
    if (state.reveal !== null || state.over) return 0;
    const at = state.picked.indexOf(index);
    if (at !== -1) {
      state.picked.splice(at, 1);
      state.fuse = 0;
      return 0;
    }
    if (state.fuse > 0 || state.picked.length >= 2) return 0;
    state.picked.push(index);
    state.focus = index;
    if (state.picked.length === 2) state.fuse = FORGE_FUSE_SECONDS;
    return 0;
  }

  /** Clear the current picks (Backspace): only while the forge has not lit. */
  function clearPicks() {
    if (state.reveal !== null || state.fuse > 0) return;
    state.picked = [];
  }

  /** Resolve the forge right now: what two picked tiles make, and what it costs. */
  function forgeNow() {
    if (state.picked.length !== 2) return 0;
    const current = round();
    const first = tileWord(state.picked[0]);
    const second = tileWord(state.picked[1]);
    state.fuse = 0;
    state.picked = [];
    if (isAnswer(current, first, second)) {
      const points = Math.max(
        POINTS_FLOOR,
        POINTS_FIRST_TRY - POINTS_PER_WRONG * state.wrongThisRound,
      );
      state.score += points;
      state.solved += 1;
      state.results.push('solved');
      state.reveal = {
        kind: 'forged',
        word: answerOf(current),
        text: state.wrongThisRound === 0 ? 'First-try forge!' : 'Forged!',
        points,
        t: REVEAL_SECONDS,
      };
      state.message = '';
      return EVENT_FORGED;
    }
    state.tries -= 1;
    state.wrongThisRound += 1;
    state.flash = FLASH_SECONDS;
    state.flashBad = true;
    const made = compoundOf(first, second);
    if (made !== null) {
      state.message = `${made} is a real word — but it doesn’t fit the clue!`;
    } else {
      state.message = `${first} + ${second} isn’t a word. Try another pair!`;
    }
    if (state.wrongThisRound === 1) {
      state.hint = `Hint: the answer starts with “${answerOf(current)[0]}”…`;
    }
    if (state.tries <= 0) {
      state.lost += 1;
      state.results.push('lost');
      state.reveal = {
        kind: 'lost',
        word: answerOf(current),
        text: 'Out of tries — the answer was',
        points: 0,
        t: REVEAL_SECONDS,
      };
      return EVENT_WRONG | EVENT_ROUND_LOST;
    }
    return EVENT_WRONG;
  }

  /** Advance one fixed step: burn the fuse, then the reveal, then move on. */
  function step(dt) {
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.fuse > 0) {
      state.fuse -= dt;
      if (state.fuse <= 0) forgeNow();
      return 0;
    }
    if (state.reveal !== null) {
      state.reveal.t -= dt;
      if (state.reveal.t <= 0) {
        state.reveal = null;
        state.roundIndex += 1;
        if (state.roundIndex >= ROUNDS_PER_GAME) {
          state.over = true;
          return EVENT_OVER;
        }
        startRound();
      }
    }
    return 0;
  }

  reset();
  return { state, reset, round, pick, clearPicks, forgeNow, step, tileWord };
}
