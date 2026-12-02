// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A game is this many rounds, drawn from the word list in words.js. */
export const ROUNDS_PER_GAME = 6;

/** Wrong forges allowed in one round before the round is lost. */
export const TRIES_PER_ROUND = 3;

/** Points for solving a round first try; each wrong forge in the round costs this much. */
export const POINTS_FIRST_TRY = 100;
export const POINTS_PER_WRONG = 25;
/** A solved round never scores below this, however many tries it took. */
export const POINTS_FLOOR = 25;

/** Seconds the two picked tiles glow in the forge before the forge resolves. */
export const FORGE_FUSE_SECONDS = 0.35;
/** Seconds the forged-word banner stays up before the next round begins. */
export const REVEAL_SECONDS = 1.9;
/** Seconds a wrong-forge flash tints the picked tiles. */
export const FLASH_SECONDS = 0.7;

/** Rank titles on the end screen, by final score (a perfect game is 600). */
export const RANKS = [
  { min: 550, title: 'Master Smith' },
  { min: 450, title: 'Journeyman Smith' },
  { min: 300, title: 'Apprentice Smith' },
  { min: 150, title: 'Spark Tender' },
  { min: 0, title: 'Coal Carrier' },
];

export const PALETTE = {
  backdrop: '#171310',
  field: '#1e1813',
  panel: '#2a2118',
  panelEdge: '#4a3823',
  ember: '#f2a33c',
  emberDeep: '#e5533a',
  cream: '#f5ead9',
  muted: '#b09a80',
  tile: '#3a2d1f',
  tileEdge: '#6b5233',
  tilePicked: '#f2a33c',
  tileFocus: '#7ec8e3',
  good: '#7bc96f',
  bad: '#e5534b',
  hint: '#7ec8e3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'compound-forge.best';
