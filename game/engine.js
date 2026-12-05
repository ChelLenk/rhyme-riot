// engine.js — the game loop and state for Rhyme Riot.
//
// Owns everything about a round: the drifting target words, the 90-second
// clock, score, combo multiplier, lives and level. It knows nothing about
// the DOM or the canvas; render.js draws this state and input.js feeds it
// guesses. Pure logic, so it can be driven by tests as well as by the page.

import {
  cleanWord,
  isKnownWord,
  rhymesWith,
  exampleRhyme,
  randomFamilyIndex,
  randomWordFromFamily,
} from './rhymes.js';

/** How long a round lasts, in seconds. */
export const ROUND_SECONDS = 90;
/** Lives a round starts with. */
export const START_LIVES = 3;
/** Points for one blast before the combo multiplier. */
export const BASE_POINTS = 10;
/** What a hint costs, in points. */
export const HINT_COST = 15;
/** A combo step every 3 blasts in a row; the multiplier caps here. */
export const COMBO_STEP = 3;
export const MAX_MULTIPLIER = 5;
/** A level every 5 words blasted. */
export const WORDS_PER_LEVEL = 5;

/** The playfield, in canvas pixels (render.js draws at this size). */
export const FIELD_WIDTH = 1100;
export const FIELD_HEIGHT = 460;
/** Words spawn at the left and drift right; crossing this x costs a life. */
export const DANGER_X = FIELD_WIDTH - 46;
/** How far apart, in y, two drifting words stay. */
const LANE_GAP = 62;

/** A small deterministic random source, so `?seed=` replays a round. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh round state. `roundSeconds` may be shortened (see `?round=`). */
export function createGame(random, roundSeconds = ROUND_SECONDS) {
  return {
    phase: 'title', // 'title' | 'playing' | 'over'
    random,
    roundSeconds,
    timeLeft: roundSeconds,
    elapsed: 0,
    score: 0,
    lives: START_LIVES,
    level: 1,
    blasted: 0,
    combo: 0, // blasts in a row without a miss or a lost life
    bestCombo: 0,
    guesses: 0, // Enter presses that named a word
    correct: 0,
    hintsUsed: 0,
    words: [], // drifting targets: { word, family, x, y, speed, wobble, born }
    spawnIn: 0.6, // seconds until the next word spawns
    flashes: [], // floating feedback: { text, kind, x, y, life }
    banner: '', // big centre message, e.g. 'LEVEL 2!'
    bannerLife: 0,
    lastBlast: null, // { word, rhyme, points } — the latest blast, for feedback
    lastGuess: null, // { word, ok, message } — the latest guess, for feedback
    overReason: '', // 'time' | 'lives'
  };
}

/** The combo multiplier from the current streak. */
export function multiplier(game) {
  return Math.min(1 + Math.floor(game.combo / COMBO_STEP), MAX_MULTIPLIER);
}

/** How many words may drift at once at this point in the round. */
function maxWords(game) {
  return Math.min(3 + Math.floor(game.elapsed / 25), 6);
}

/** Seconds between spawns at this point in the round. */
function spawnInterval(game) {
  return Math.max(2.3 - game.elapsed * 0.014, 1.05);
}

/** Drift speed in px/s at this point in the round. */
function driftSpeed(game) {
  return (34 + game.elapsed * 0.55) * (0.9 + game.random() * 0.25);
}

/** Pick a lane (y) that is not crowded by the words already drifting. */
function pickLane(game) {
  const lanes = [];
  for (let y = 46; y <= FIELD_HEIGHT - 30; y += LANE_GAP) lanes.push(y);
  const free = lanes.filter(
    (y) => !game.words.some((w) => Math.abs(w.y - y) < LANE_GAP * 0.8),
  );
  const pool = free.length > 0 ? free : lanes;
  return pool[Math.floor(game.random() * pool.length)];
}

/** Spawn one target word at the left edge, from a fresh family. */
function spawnWord(game) {
  const usedFamilies = game.words.map((w) => w.family);
  const family = randomFamilyIndex(game.random, usedFamilies);
  const word = randomWordFromFamily(family, game.random);
  game.words.push({
    word,
    family,
    x: -90,
    y: pickLane(game),
    speed: driftSpeed(game),
    wobble: game.random() * Math.PI * 2,
    born: game.elapsed,
  });
}

/** The drifting word nearest the danger line (the one to save first). */
export function mostDangerous(game) {
  if (game.words.length === 0) return null;
  let best = game.words[0];
  for (const w of game.words) if (w.x > best.x) best = w;
  return best;
}

/** Start (or restart) a round from the title or game-over screen. */
export function startRound(game) {
  const fresh = createGame(game.random, game.roundSeconds);
  Object.assign(game, fresh, { phase: 'playing' });
}

/** Back to the title screen. */
export function toTitle(game) {
  game.phase = 'title';
  game.words = [];
  game.flashes = [];
  game.banner = '';
}

/** End the round and show the game-over screen. */
function endRound(game, reason) {
  game.phase = 'over';
  game.overReason = reason;
  game.words = [];
  game.flashes = [];
  game.banner = '';
}

/** Add a floating feedback text at a playfield position. */
function flash(game, text, kind, x, y) {
  game.flashes.push({ text, kind, x, y, life: 1.4 });
  if (game.flashes.length > 8) game.flashes.shift();
}

/** One tick of the round clock. `dt` is seconds since the last tick. */
export function tick(game, dt) {
  if (game.phase !== 'playing') return;
  game.elapsed += dt;
  game.timeLeft = Math.max(0, game.roundSeconds - game.elapsed);
  if (game.bannerLife > 0) game.bannerLife -= dt;
  for (const f of game.flashes) f.life -= dt;
  game.flashes = game.flashes.filter((f) => f.life > 0);

  // Drift the words; one that crosses the danger line costs a life.
  for (const w of game.words) {
    w.x += w.speed * dt;
    w.wobble += dt * 2.2;
  }
  const escaped = game.words.filter((w) => w.x > DANGER_X);
  for (const w of escaped) {
    game.lives -= 1;
    game.combo = 0;
    flash(game, `${w.word.toUpperCase()} got away!  -1 life`, 'bad', DANGER_X - 150, w.y);
    game.lastGuess = { word: w.word, ok: false, message: `${w.word} reached the edge — one life lost.` };
  }
  game.words = game.words.filter((w) => w.x <= DANGER_X);
  if (game.lives <= 0) {
    endRound(game, 'lives');
    return;
  }

  // Spawn the next word on schedule.
  game.spawnIn -= dt;
  if (game.spawnIn <= 0 && game.words.length < maxWords(game)) {
    spawnWord(game);
    game.spawnIn = spawnInterval(game);
  }

  if (game.timeLeft <= 0) endRound(game, 'time');
}

/**
 * Fire a guess at the drifting words. Returns what happened, for feedback:
 * `{ ok, message, blasted, points, rhyme }`.
 */
export function fireGuess(game, raw) {
  const word = cleanWord(raw);
  if (game.phase !== 'playing') return { ok: false, message: '', blasted: null };
  if (word === '') return { ok: false, message: 'Type a rhyme, then press Enter.', blasted: null };
  game.guesses += 1;

  // A rhyme of any drifting word blasts the one nearest the danger line.
  const targets = game.words
    .filter((w) => rhymesWith(word, w.word))
    .sort((a, b) => b.x - a.x);
  if (targets.length > 0) {
    const target = targets[0];
    game.words = game.words.filter((w) => w !== target);
    game.combo += 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    game.blasted += 1;
    game.correct += 1;
    const points = BASE_POINTS * multiplier(game);
    game.score += points;
    const level = 1 + Math.floor(game.blasted / WORDS_PER_LEVEL);
    if (level > game.level) {
      game.level = level;
      game.banner = `LEVEL ${level}! Faster words!`;
      game.bannerLife = 1.6;
    }
    game.lastBlast = { word: target.word, rhyme: word, points };
    game.lastGuess = { word, ok: true, message: `${word} rhymes with ${target.word}! +${points}` };
    flash(game, `+${points}  ${word.toUpperCase()} ~ ${target.word.toUpperCase()}`, 'good', target.x, target.y);
    return { ok: true, message: game.lastGuess.message, blasted: target.word, points, rhyme: word };
  }

  // No blast: say why, so the player learns the rhyme rule.
  game.combo = 0;
  let message;
  if (!isKnownWord(word)) {
    message = `"${word}" is not in the word list — try a common word.`;
  } else if (game.words.some((w) => w.word === word)) {
    message = `"${word}" is the target itself — rhyme it, don't repeat it!`;
  } else {
    const danger = mostDangerous(game);
    message = danger
      ? `"${word}" doesn't rhyme with ${danger.word}. Try ${exampleRhyme(danger.word)}!`
      : `"${word}" doesn't rhyme with anything drifting.`;
  }
  game.lastGuess = { word, ok: false, message };
  const danger = mostDangerous(game);
  flash(game, 'NOT A RHYME', 'bad', danger ? danger.x : FIELD_WIDTH / 2, danger ? danger.y : FIELD_HEIGHT / 2);
  return { ok: false, message, blasted: null };
}

/**
 * Reveal one rhyme of the most dangerous word, for a points cost.
 * Returns the revealed rhyme, or '' when there is nothing to hint at.
 */
export function useHint(game) {
  if (game.phase !== 'playing') return '';
  const danger = mostDangerous(game);
  if (!danger) return '';
  game.score = Math.max(0, game.score - HINT_COST);
  game.hintsUsed += 1;
  const rhyme = exampleRhyme(danger.word);
  game.lastGuess = {
    word: rhyme,
    ok: true,
    message: `Hint: ${rhyme} rhymes with ${danger.word}  (-${HINT_COST} points)`,
  };
  return rhyme;
}

/** End-of-round stats for the game-over screen. */
export function roundStats(game) {
  const accuracy = game.guesses > 0 ? Math.round((game.correct / game.guesses) * 100) : 0;
  return {
    score: game.score,
    blasted: game.blasted,
    bestCombo: game.bestCombo,
    accuracy,
    guesses: game.guesses,
    level: game.level,
    hintsUsed: game.hintsUsed,
    reason: game.overReason,
  };
}
