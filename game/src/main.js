// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title (with the how-to-play panel), play,
// how-to, paused and game over.
//
// ?seed=N fixes the round order and the tile shuffles. ?shot=start|play|forge|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER } from './world.js';
import {
  ACTION_CLEAR, ACTION_CONFIRM, ACTION_HOWTO, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_HOWTO, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;
/** Tile rack columns, for arrow-key focus movement. */
const RACK_COLS = 4;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, audio.muted);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  // Testing hooks (the playtest drives the real game through these): the world and the
  // current screen, readable from the page. They change nothing about the game itself.
  window.__world = world;
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let prevReveal = null;
  let prevMessage = world.state.message;

  // Screen readers (and anyone watching the page's text) hear the screen changes and
  // each forge.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    prevReveal = null;
    prevMessage = world.state.message;
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.round().clue}`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function pickTile(index) {
    if (index < 0 || index >= world.state.tiles.length) return;
    const before = world.state.picked.length;
    world.pick(index);
    if (world.state.picked.length > before) audio.pick();
  }

  function moveFocus(dx, dy) {
    const next = Math.min(7, Math.max(0, world.state.focus + dx + dy * RACK_COLS));
    world.state.focus = next;
  }

  function handleActions() {
    const actions = input.takeActions();
    const digit = input.takePick();
    const focusStep = input.takeFocusStep();

    if (actions & ACTION_MUTE) {
      audio.toggleMute();
      announce(audio.muted ? 'Muted.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE) {
      if (actions & (ACTION_CONFIRM | ACTION_RESTART)) {
        audio.unlock();
        startGame();
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_RESTART)) {
        audio.unlock();
        startGame();
      }
      return;
    }
    if (screen === SCREEN_HOWTO) {
      if (actions & (ACTION_CONFIRM | ACTION_HOWTO | ACTION_PAUSE)) screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_CONFIRM | ACTION_PAUSE)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    // SCREEN_PLAY.
    if (digit !== -1) pickTile(digit);
    if (focusStep.dx !== 0 || focusStep.dy !== 0) moveFocus(focusStep.dx, focusStep.dy);
    if (actions & ACTION_CONFIRM) pickTile(world.state.focus);
    if (actions & ACTION_CLEAR) world.clearPicks();
    if (actions & ACTION_HOWTO) {
      screen = SCREEN_HOWTO;
      announce('How to play.');
    } else if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    if (world.state.reveal !== null && prevReveal === null) {
      if (world.state.reveal.kind === 'forged') {
        audio.forge();
        announce(`${world.state.reveal.word}. ${world.state.reveal.text} ${world.state.reveal.points} points.`);
      } else {
        audio.wrong();
        announce(`Out of tries. The answer was ${world.state.reveal.word}.`);
      }
    } else if (world.state.message !== prevMessage
      && (world.state.message.includes('isn’t a word') || world.state.message.includes('real word'))) {
      audio.wrong();
      announce(world.state.message);
    }
    prevReveal = world.state.reveal;
    prevMessage = world.state.message;
    if (events & EVENT_OVER) {
      audio.win();
      endGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    window.__screen = screen;
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, audio.muted);
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    audio.unlock();
    const point = renderer.toField(event.clientX, event.clientY);
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_HOWTO || screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const help = renderer.helpRect();
    if (point.x >= help.x && point.x <= help.x + help.w && point.y >= help.y && point.y <= help.y + help.h) {
      screen = SCREEN_HOWTO;
      announce('How to play.');
      return;
    }
    pickTile(renderer.tileAt(point.x, point.y));
  });

  canvas.addEventListener('pointermove', (event) => {
    if (screen !== SCREEN_PLAY) return;
    const point = renderer.toField(event.clientX, event.clientY);
    world.state.hover = renderer.tileAt(point.x, point.y);
  });

  // Leaving the tab pauses a running game rather than letting the forge fuse unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Compound Forge. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
