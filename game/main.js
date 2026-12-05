// main.js — boots Rhyme Riot and runs the round loop.
//
// Reads `?seed=` (a fixed random seed, so a round can be replayed) and
// `?round=` (round length in seconds, for a quick game) from the URL, then
// wires the engine, the renderer and the input together and ticks the game
// with requestAnimationFrame. Also exposes a small debug handle,
// window.RHYME_RIOT, that tests use to read the round state.

import { createGame, startRound, toTitle, tick, roundStats, ROUND_SECONDS } from './engine.js';
import { mulberry32 } from './engine.js';
import { exampleRhyme } from './rhymes.js';
import { drawField, updateHud } from './render.js';
import { wireInput } from './input.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? Date.now() % 2147483647) || 1;
const roundSeconds = Math.min(Math.max(Number(params.get('round') ?? ROUND_SECONDS) || ROUND_SECONDS, 5), 600);

const game = createGame(mulberry32(seed), roundSeconds);

/** Every element the game touches, by id. */
const els = {};
for (const id of [
  'field', 'guess', 'score', 'combo', 'comboCount', 'lives', 'timer', 'timerBar',
  'level', 'blasted', 'feedback', 'hint', 'hintButton', 'start', 'playAgain',
  'quit', 'toTitle', 'howto', 'howtoClose', 'titleScreen', 'howtoPanel',
  'overScreen', 'finalScore', 'finalBlasted', 'finalCombo', 'finalAccuracy',
  'finalLevel', 'overReason',
]) {
  els[id] = document.getElementById(id);
}

const ctx = els.field.getContext('2d');

/** Which overlay is on top of the playfield: title, how-to, or game over. */
function showScreen(name) {
  const screens = { title: els.titleScreen, howto: els.howtoPanel, over: els.overScreen };
  for (const [key, el] of Object.entries(screens)) {
    if (el) el.classList.toggle('hidden', key !== name);
  }
  const playing = name === null;
  if (els.guess) els.guess.disabled = !playing;
  if (els.hintButton) els.hintButton.disabled = !playing;
  if (els.quit) els.quit.disabled = !playing;
  if (playing && els.guess) els.guess.focus();
}

/** Fill in the game-over screen from the round that just ended. */
function showGameOver() {
  const stats = roundStats(game);
  if (els.finalScore) els.finalScore.textContent = String(stats.score);
  if (els.finalBlasted) els.finalBlasted.textContent = String(stats.blasted);
  if (els.finalCombo) els.finalCombo.textContent = `x${Math.min(5, 1 + Math.floor(stats.bestCombo / 3))} (best streak ${stats.bestCombo})`;
  if (els.finalAccuracy) els.finalAccuracy.textContent = `${stats.accuracy}% (${game.correct}/${game.guesses} rhymes)`;
  if (els.finalLevel) els.finalLevel.textContent = String(stats.level);
  if (els.overReason) {
    els.overReason.textContent = stats.reason === 'lives'
      ? 'Out of lives — three words slipped past the danger line.'
      : "Time! The 90-second round is over.";
  }
  showScreen('over');
}

wireInput(els, game, {
  onStart() {
    startRound(game);
    showScreen(null);
  },
  onQuit() {
    toTitle(game);
    updateHud(els, game);
    showScreen('title');
  },
  onShowHowto() {
    showScreen('howto');
  },
  onHideHowto() {
    showScreen(game.phase === 'playing' ? null : 'title');
  },
});

/** The frame loop: tick the engine, draw, keep the HUD in step. */
let last = performance.now();
let overShown = false;
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  tick(game, dt);
  drawField(ctx, game);
  updateHud(els, game);
  if (game.phase === 'over' && !overShown) {
    overShown = true;
    showGameOver();
  }
  if (game.phase === 'playing') overShown = false;
  requestAnimationFrame(frame);
}

showScreen('title');
updateHud(els, game);
requestAnimationFrame(frame);

/**
 * A small handle for tests and screenshots: read the round, ask for a rhyme
 * of a word, or shorten the clock. Gameplay never uses it.
 */
window.RHYME_RIOT = {
  get state() {
    return {
      phase: game.phase,
      score: game.score,
      lives: game.lives,
      combo: game.combo,
      level: game.level,
      blasted: game.blasted,
      timeLeft: game.timeLeft,
      words: game.words.map((w) => w.word),
    };
  },
  rhymeFor(word) {
    return exampleRhyme(word);
  },
  setTimeLeft(seconds) {
    game.elapsed = Math.max(0, game.roundSeconds - seconds);
  },
};
