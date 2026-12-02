// The game's words: every round is a clue, the two tiles that forge the answer, and a
// rack of eight tiles. The rack always holds decoys that forge REAL compound words of
// their own (RAINBOW, MOONLIGHT, SUNFISH...), so the only way to pick the right pair is
// to read the clue — that is the twist. Every compound any rack can forge lives in
// COMPOUNDS, so a wrong forge can be answered honestly: "a real word, but not the clue's".

export const ROUNDS = [
  { clue: 'A tall flower that turns to face the sun', a: 'SUN', b: 'FLOWER',
    tiles: ['SUN', 'FLOWER', 'RAIN', 'BOW', 'MOON', 'LIGHT', 'FISH', 'STAR'] },
  { clue: 'The pale light of the night sky', a: 'MOON', b: 'LIGHT',
    tiles: ['MOON', 'LIGHT', 'SUN', 'FLOWER', 'STAR', 'FISH', 'RAIN', 'BOW'] },
  { clue: 'A colourful arc that appears after the rain', a: 'RAIN', b: 'BOW',
    tiles: ['RAIN', 'BOW', 'SUN', 'FLOWER', 'MOON', 'LIGHT', 'STAR', 'FISH'] },
  { clue: 'A five-armed creature resting on the sea floor', a: 'STAR', b: 'FISH',
    tiles: ['STAR', 'FISH', 'SUN', 'FLOWER', 'RAIN', 'BOW', 'MOON', 'LIGHT'] },
  { clue: 'An insect with painted wings, born from a caterpillar', a: 'BUTTER', b: 'FLY',
    tiles: ['BUTTER', 'FLY', 'FIRE', 'BIRD', 'HOUSE', 'LADY', 'BUG', 'CAKE'] },
  { clue: 'A little wooden house for a garden bird', a: 'BIRD', b: 'HOUSE',
    tiles: ['BIRD', 'HOUSE', 'TREE', 'BUTTER', 'FLY', 'FIRE', 'LADY', 'BUG'] },
  { clue: 'A tiny beetle that glows in the summer dark', a: 'FIRE', b: 'FLY',
    tiles: ['FIRE', 'FLY', 'MAN', 'SNOW', 'BUTTER', 'BUG', 'BIRD', 'HOUSE'] },
  { clue: 'A frosty friend you build on a winter’s day', a: 'SNOW', b: 'MAN',
    tiles: ['SNOW', 'MAN', 'FIRE', 'FLY', 'BUTTER', 'BUG', 'BIRD', 'HOUSE'] },
  { clue: 'A tiny horse that swims upright in the sea', a: 'SEA', b: 'HORSE',
    tiles: ['SEA', 'HORSE', 'JELLY', 'FISH', 'STAR', 'SUN', 'WATER', 'FALL'] },
  { clue: 'A stinging umbrella that drifts with the tide', a: 'JELLY', b: 'FISH',
    tiles: ['JELLY', 'FISH', 'SEA', 'HORSE', 'STAR', 'WATER', 'FALL', 'SUN'] },
  { clue: 'A river that leaps off a cliff', a: 'WATER', b: 'FALL',
    tiles: ['WATER', 'FALL', 'SEA', 'HORSE', 'JELLY', 'FISH', 'STAR', 'SUN'] },
  { clue: 'A tiny cake baked in a paper cup', a: 'CUP', b: 'CAKE',
    tiles: ['CUP', 'CAKE', 'KEY', 'BOARD', 'FOOT', 'BALL', 'RAIN', 'COAT'] },
  { clue: 'Where your fingers dance to type these words', a: 'KEY', b: 'BOARD',
    tiles: ['KEY', 'BOARD', 'CUP', 'CAKE', 'FOOT', 'BALL', 'RAIN', 'COAT'] },
  { clue: 'The beautiful game, played mostly with feet', a: 'FOOT', b: 'BALL',
    tiles: ['FOOT', 'BALL', 'KEY', 'BOARD', 'CUP', 'CAKE', 'RAIN', 'COAT'] },
  { clue: 'What keeps you dry when the sky opens', a: 'RAIN', b: 'COAT',
    tiles: ['RAIN', 'COAT', 'KEY', 'BOARD', 'CUP', 'CAKE', 'FOOT', 'BALL'] },
  { clue: 'A holiday for two people just married', a: 'HONEY', b: 'MOON',
    tiles: ['HONEY', 'MOON', 'BEE', 'SUN', 'LIGHT', 'STAR', 'FLOWER', 'BOW'] },
  { clue: 'A spiky fruit wearing a leafy crown', a: 'PINE', b: 'APPLE',
    tiles: ['PINE', 'APPLE', 'TREE', 'HOUSE', 'BIRD', 'SNOW', 'MAN', 'FIRE'] },
  { clue: 'A spotted red beetle that brings luck to gardens', a: 'LADY', b: 'BUG',
    tiles: ['LADY', 'BUG', 'BUTTER', 'FLY', 'FIRE', 'BIRD', 'HOUSE', 'TREE'] },
];

/** Every real compound word any rack above can forge, either order. */
export const COMPOUNDS = new Set([
  'SUNFLOWER', 'MOONLIGHT', 'RAINBOW', 'SUNFISH', 'STARFISH', 'SUNLIGHT', 'STARLIGHT',
  'SEAFISH', 'SEASTAR',
  'BUTTERFLY', 'FIREFLY', 'BIRDHOUSE', 'LADYBUG', 'BUTTERCAKE', 'TREEHOUSE',
  'FIREHOUSE', 'HOUSEFLY', 'FIREMAN', 'SNOWMAN',
  'SEAHORSE', 'JELLYFISH', 'WATERFALL',
  'CUPCAKE', 'KEYBOARD', 'FOOTBALL', 'RAINCOAT', 'FOOTBOARD', 'CUPBOARD',
  'HONEYMOON', 'HONEYBEE',
  'PINEAPPLE', 'APPLETREE', 'PINETREE', 'BIRDMAN', 'HOUSEFIRE',
]);

/** The answer compound of a round, as one word. */
export function answerOf(round) {
  return round.a + round.b;
}

/**
 * The real compound word two tiles forge, if any — either order counts, since a forge
 * does not care which tile went in first. Returns null when the pair is not a word.
 */
export function compoundOf(first, second) {
  if (COMPOUNDS.has(first + second)) return first + second;
  if (COMPOUNDS.has(second + first)) return second + first;
  return null;
}

/** True when the two tiles are exactly the round's answer pair, either order. */
export function isAnswer(round, first, second) {
  return (first === round.a && second === round.b) || (first === round.b && second === round.a);
}
