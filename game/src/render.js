// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Flat shapes and canvas text for the HUD, the tile rack, the forge and the panels.
// Text that holds a number is rebuilt only when the number changes, so a frame allocates
// nothing.
//
// Layout (field coordinates, 1280x720): top bar 0-56, clue panel 66-138, forge slots
// 152-236, feedback 258-292, tile rack 312-534, footnotes 580-612.
import { FIELD, FONT, PALETTE, RANKS, ROUNDS_PER_GAME, TRIES_PER_ROUND } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The tile rack: 2 rows of 4, and the forge slots above it. */
const RACK = { x: 50, y: 312, tileW: 280, tileH: 100, gapX: 20, gapY: 22, cols: 4 };
const FORGE = { y: 152, slotW: 220, slotH: 84 };
const HELP = { x: 1208, y: 12, size: 36 };

const HOWTO_LINES = [
  'Each round gives you a clue and 8 word-tiles.',
  'Pick TWO tiles and forge them into one compound word',
  'that matches the clue — SUN + FLOWER = SUNFLOWER.',
  'Beware: decoy tiles forge REAL words that don’t fit the clue.',
  'A wrong forge costs a try (3 per round) — and reveals a hint.',
  'Solve all 6 rounds. A first-try forge scores 100 points.',
];
const HOWTO_CONTROLS = 'Click tiles to pick · keys 1–8 quick-pick · Backspace unpicks · H how-to · P pause · M mute';

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function rankTitle(score) {
  for (const rank of RANKS) if (score >= rank.min) return rank.title;
  return 'Coal Carrier';
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const roundLabel = cachedLabel('Round ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const solvedLabel = cachedLabel('Rounds solved ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = `${size}${bold ? 'b' : ''}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function tileRect(index) {
    const col = index % RACK.cols;
    const row = Math.floor(index / RACK.cols);
    return {
      x: RACK.x + col * (RACK.tileW + RACK.gapX),
      y: RACK.y + row * (RACK.tileH + RACK.gapY),
      w: RACK.tileW,
      h: RACK.tileH,
    };
  }

  /** Which tile, if any, holds a point in field coordinates. */
  function tileAt(x, y) {
    for (let i = 0; i < 8; i += 1) {
      const r = tileRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
    }
    return -1;
  }

  /** Window (client) coordinates into field coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / (rect.width / FIELD.width),
      y: (clientY - rect.top) / (rect.height / FIELD.height),
    };
  }

  function drawAnvil(cx, y, scale) {
    // A small anvil in flat shapes: base, waist, top — the forge's mark.
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(cx - 52 * scale, y + 26 * scale, 104 * scale, 12 * scale);
    context.fillRect(cx - 14 * scale, y + 6 * scale, 28 * scale, 22 * scale);
    context.beginPath();
    context.moveTo(cx - 58 * scale, y + 8 * scale);
    context.lineTo(cx + 56 * scale, y + 8 * scale);
    context.lineTo(cx + 78 * scale, y);
    context.lineTo(cx + 44 * scale, y - 8 * scale);
    context.lineTo(cx - 44 * scale, y - 8 * scale);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.ember;
    for (let i = 0; i < 5; i += 1) {
      const sx = cx - 70 * scale + i * 34 * scale;
      const sy = y - 22 * scale - (i % 2) * 10 * scale;
      context.beginPath();
      context.arc(sx, sy, 3.5 * scale, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt, promptColor, topY) {
    const width = 1000;
    const x = (FIELD.width - width) / 2;
    const lineH = 34;
    const height = 150 + lines.length * lineH + 96;
    const y = topY === undefined ? (FIELD.height - height) / 2 : topY;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.ember, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 96 + 34 + i * lineH, 22, PALETTE.cream, 'center');
    }
    text(HOWTO_CONTROLS, FIELD.width / 2, y + height - 62, 19, PALETTE.muted, 'center');
    text(prompt, FIELD.width / 2, y + height - 26, 24, promptColor, 'center', true);
  }

  function drawDots(state) {
    const cx = 258;
    const cy = 30;
    for (let i = 0; i < ROUNDS_PER_GAME; i += 1) {
      const x = cx + i * 26;
      const result = state.results[i];
      context.beginPath();
      context.arc(x, cy, 8, 0, Math.PI * 2);
      if (result === 'solved') {
        context.fillStyle = PALETTE.good;
        context.fill();
      } else if (result === 'lost') {
        context.fillStyle = PALETTE.bad;
        context.fill();
      } else if (i === state.roundIndex) {
        context.strokeStyle = PALETTE.ember;
        context.lineWidth = 3;
        context.stroke();
      } else {
        context.strokeStyle = PALETTE.muted;
        context.lineWidth = 2;
        context.stroke();
      }
    }
  }

  function drawHud(state, muted) {
    context.textBaseline = 'top';
    text(roundLabel(state.roundIndex + 1), 24, 16, 26, PALETTE.cream, 'left', true);
    text(`of ${ROUNDS_PER_GAME}`, 152, 20, 20, PALETTE.muted, 'left');
    drawDots(state);
    text(scoreLabel(state.score), FIELD.width / 2, 16, 26, PALETTE.cream, 'center', true);
    // Tries as sparks: filled while they remain.
    text('Tries', FIELD.width - 322, 16, 22, PALETTE.muted, 'left');
    for (let i = 0; i < TRIES_PER_ROUND; i += 1) {
      context.beginPath();
      context.arc(FIELD.width - 254 + i * 26, 30, 8, 0, Math.PI * 2);
      context.fillStyle = i < state.tries ? PALETTE.ember : PALETTE.tile;
      context.fill();
    }
    // The how-to button, and the mute state beside it.
    context.fillStyle = PALETTE.panel;
    roundRect(HELP.x, HELP.y, HELP.size, HELP.size, 8);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    // The HUD draws with a 'top' baseline; the '?' is centred on an alphabetic one.
    context.textBaseline = 'alphabetic';
    text('?', HELP.x + HELP.size / 2, HELP.y + 27, 24, PALETTE.cream, 'center', true);
    context.textBaseline = 'top';
    text(muted ? 'M: muted' : 'M: sound', HELP.x - 14, 24, 18, PALETTE.muted, 'right');
  }

  function drawRack(state) {
    context.textBaseline = 'alphabetic';
    for (let i = 0; i < state.tiles.length; i += 1) {
      const r = tileRect(i);
      const word = state.tiles[i];
      const picked = state.picked.includes(i);
      context.fillStyle = picked ? PALETTE.tilePicked : PALETTE.tile;
      roundRect(r.x, r.y, r.w, r.h, 12);
      context.fill();
      context.lineWidth = picked ? 4 : 2;
      context.strokeStyle = picked ? PALETTE.emberDeep : PALETTE.tileEdge;
      if (i === state.focus && !picked) {
        context.strokeStyle = PALETTE.tileFocus;
        context.lineWidth = 3;
      }
      if (i === state.hover && !picked) {
        context.strokeStyle = PALETTE.cream;
        context.lineWidth = 3;
      }
      context.stroke();
      text(word, r.x + r.w / 2, r.y + 62, 30, picked ? '#241708' : PALETTE.cream, 'center', true);
      text(String(i + 1), r.x + 14, r.y + 26, 16, picked ? '#7a5a22' : PALETTE.muted, 'left');
    }
  }

  function drawForgeSlots(state) {
    const total = FORGE.slotW * 2 + 70;
    const x0 = (FIELD.width - total) / 2;
    const fusing = state.fuse > 0;
    for (let slot = 0; slot < 2; slot += 1) {
      const x = x0 + slot * (FORGE.slotW + 70);
      const pickedIndex = state.picked[slot];
      context.fillStyle = PALETTE.panel;
      roundRect(x, FORGE.y, FORGE.slotW, FORGE.slotH, 12);
      context.fill();
      context.setLineDash([8, 6]);
      context.lineWidth = 2;
      context.strokeStyle = fusing ? PALETTE.ember : PALETTE.panelEdge;
      context.stroke();
      context.setLineDash([]);
      if (pickedIndex !== undefined) {
        text(state.tiles[pickedIndex], x + FORGE.slotW / 2, FORGE.y + 54, 30, PALETTE.ember, 'center', true);
      }
    }
    context.textBaseline = 'alphabetic';
    text('+', FIELD.width / 2, FORGE.y + 56, 34, PALETTE.ember, 'center', true);
  }

  function drawFeedback(state) {
    context.textBaseline = 'alphabetic';
    if (state.hint) {
      text(state.hint, FIELD.width / 2, 258, 22, PALETTE.hint, 'center');
    }
    const wrong = state.message.includes('real word') || state.message.includes('isn’t a word');
    text(state.message, FIELD.width / 2, 288, 22, wrong ? PALETTE.bad : PALETTE.muted, 'center');
  }

  function drawReveal(state) {
    const reveal = state.reveal;
    if (reveal === null) return;
    context.fillStyle = 'rgba(12, 9, 6, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const w = 860;
    const h = 280;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 18);
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = reveal.kind === 'forged' ? PALETTE.good : PALETTE.bad;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(reveal.text, FIELD.width / 2, y + 66, 26, PALETTE.cream, 'center', true);
    text(reveal.word, FIELD.width / 2, y + 158, 68, reveal.kind === 'forged' ? PALETTE.good : PALETTE.bad, 'center', true);
    if (reveal.kind === 'forged') {
      text(`+${reveal.points} points`, FIELD.width / 2, y + 216, 26, PALETTE.ember, 'center', true);
    } else {
      text('No points this round — the next clue is coming.', FIELD.width / 2, y + 216, 22, PALETTE.muted, 'center');
    }
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.field;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    if (screen === SCREEN_TITLE) {
      context.textBaseline = 'alphabetic';
      drawAnvil(FIELD.width / 2, 66, 1);
      text('COMPOUND FORGE', FIELD.width / 2, 156, 64, PALETTE.cream, 'center', true);
      text('Two little words walk in. One big word walks out.', FIELD.width / 2, 192, 24, PALETTE.muted, 'center');
      drawPanel('How to play', HOWTO_LINES.slice(), 'Press Space or click to start', PALETTE.ember, 216);
      if (best > 0) {
        text(bestLabel(best), FIELD.width / 2, 694, 20, PALETTE.muted, 'center');
      }
      return;
    }

    if (screen === SCREEN_OVER) {
      context.textBaseline = 'alphabetic';
      drawAnvil(FIELD.width / 2, 84, 1);
      text(rankTitle(state.score), FIELD.width / 2, 204, 56, PALETTE.ember, 'center', true);
      const lines = [
        finalLabel(state.score),
        solvedLabel(`${state.solved} of ${ROUNDS_PER_GAME}`),
        bestLabel(best),
      ];
      drawPanel('The forge cools', lines, 'Press Space or click to forge again', PALETTE.ember, 240);
      return;
    }

    // Play, how-to and paused all draw the board underneath.
    drawHud(state, muted);
    context.fillStyle = PALETTE.panel;
    roundRect(50, 66, FIELD.width - 100, 72, 12);
    context.fill();
    context.textBaseline = 'alphabetic';
    text('CLUE', 78, 98, 16, PALETTE.ember, 'left', true);
    text(state.clue || '', FIELD.width / 2, 116, 28, PALETTE.cream, 'center', true);
    drawForgeSlots(state);
    drawFeedback(state);
    drawRack(state);
    text('Decoys forge real words too — trust the clue, not the first word you spot.',
      FIELD.width / 2, 580, 20, PALETTE.muted, 'center');
    text('Click a tile (or press 1–8) · Backspace unpicks · H how-to · P pause · M mute',
      FIELD.width / 2, 612, 18, PALETTE.muted, 'center');
    drawReveal(state);

    if (screen === SCREEN_HOWTO) {
      context.fillStyle = 'rgba(12, 9, 6, 0.72)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('How to play', HOWTO_LINES.slice(), 'Press H or click to return to the forge', PALETTE.ember);
    } else if (screen === SCREEN_PAUSED) {
      context.fillStyle = 'rgba(12, 9, 6, 0.72)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('Paused', ['The forge will wait for you.'], 'Press P to resume', PALETTE.ember);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return {
    draw,
    tileAt,
    toField,
    helpRect() {
      return { x: HELP.x, y: HELP.y, w: HELP.size, h: HELP.size };
    },
  };
}
