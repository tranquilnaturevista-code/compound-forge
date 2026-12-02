// Keyboard and pointer input. Held keys give a focus direction across the tile rack;
// one-shot presses (pick, clear, how-to, pause, mute) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HOWTO = 4;
export const ACTION_MUTE = 8;
export const ACTION_CLEAR = 16;
export const ACTION_RESTART = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const HOWTO = new Set(['KeyH']);
const MUTE = new Set(['KeyM']);
const CLEAR = new Set(['Backspace']);
const RESTART = new Set(['KeyR']);
const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8'];
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);

export function createInput() {
  let actions = 0;
  /** A tile index the player asked to pick, or -1 when none is queued. */
  let queuedPick = -1;
  /** Focus steps queued since the last take: { dx, dy }. */
  let focusStep = { dx: 0, dy: 0 };

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) focusStep.dx -= 1;
    else if (RIGHT.has(event.code)) focusStep.dx += 1;
    else if (UP.has(event.code)) focusStep.dy -= 1;
    else if (DOWN.has(event.code)) focusStep.dy += 1;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (HOWTO.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HOWTO;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (DIGITS.includes(event.code)) {
      if (!event.repeat) queuedPick = DIGITS.indexOf(event.code);
    } else return;
    event.preventDefault();
  });
  // A key released while the tab is hidden never sends keyup: nothing held is kept here,
  // so there is nothing to drop on blur. Pointer clicks are read by main.js, which needs
  // the click's position to hit-test the tiles; this module owns the keyboard only.

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** A queued tile pick (digit key), or -1; taken once. */
    takePick() {
      const pick = queuedPick;
      queuedPick = -1;
      return pick;
    },
    /** Focus steps queued since the last call, taken once. */
    takeFocusStep() {
      const step = focusStep;
      focusStep = { dx: 0, dy: 0 };
      return step;
    },
  };
}
