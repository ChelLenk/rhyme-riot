// render.js — drawing the playfield and the HUD for Rhyme Riot.
//
// The playfield is one <canvas>: drifting word pills, the danger line, blast
// flashes and the level banner. The score, lives, timer and combo live in the
// DOM (in index.html) so they stay crisp and readable, and this file keeps
// them in step with the engine state.

import { DANGER_X, FIELD_WIDTH, FIELD_HEIGHT, multiplier, mostDangerous } from './engine.js';

/** Colours for the word pills, cycled so neighbouring words differ. */
const PILL_COLOURS = ['#7c5cff', '#0ea5e9', '#f59e0b', '#ec4899', '#22c55e', '#e11d48'];

/** Draw one drifting word as a pill with a soft shadow. */
function drawWord(ctx, w, index, danger) {
  const bob = Math.sin(w.wobble) * 5;
  const y = w.y + bob;
  const dangerWord = danger !== null && w === danger;
  ctx.font = '700 26px "Trebuchet MS", Verdana, sans-serif';
  const textWidth = ctx.measureText(w.word).width;
  const padX = 20;
  const pillW = textWidth + padX * 2;
  const pillH = 44;
  const x = w.x - pillW / 2;
  const top = y - pillH / 2;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = PILL_COLOURS[index % PILL_COLOURS.length];
  ctx.beginPath();
  ctx.roundRect(x, top, pillW, pillH, 22);
  ctx.fill();
  ctx.restore();

  // The word nearest the edge is the one to save first: gold ring + tag.
  if (dangerWord) {
    ctx.save();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x - 3, top - 3, pillW + 6, pillH + 6, 24);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAVE ME!', x + pillW / 2, top - 8);
    ctx.restore();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(w.word, x + pillW / 2, y + 1);
}

/** Draw a floating feedback text (blast points, "NOT A RHYME", ...). */
function drawFlash(ctx, f) {
  const alpha = Math.min(1, f.life / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = f.kind === 'good' ? '#4ade80' : '#f87171';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 6;
  ctx.fillText(f.text, f.x, f.y - (1.4 - f.life) * 26);
  ctx.restore();
}

/** The playfield: night-sky gradient, drifting words, danger line, flashes. */
export function drawField(ctx, game) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  sky.addColorStop(0, '#171233');
  sky.addColorStop(1, '#241b4d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // Faint stars, fixed by position so they don't flicker.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173 + 41) % FIELD_WIDTH;
    const sy = (i * 97 + 23) % FIELD_HEIGHT;
    ctx.fillRect(sx, sy, 2, 2);
  }

  // The danger line: anything crossing it costs a life.
  ctx.save();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(DANGER_X, 0);
  ctx.lineTo(DANGER_X, FIELD_HEIGHT);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ef4444';
  ctx.font = '800 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DANGER', DANGER_X - 4, 18);
  ctx.restore();

  const danger = mostDangerous(game);
  game.words.forEach((w, i) => drawWord(ctx, w, i, danger));
  for (const f of game.flashes) drawFlash(ctx, f);

  if (game.bannerLife > 0 && game.banner !== '') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.bannerLife);
    ctx.font = '800 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 10;
    ctx.fillText(game.banner, FIELD_WIDTH / 2, 90);
    ctx.restore();
  }
}

/** mm:ss for the round clock. */
function clock(seconds) {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Keep the DOM HUD in step with the engine. `els` holds the elements by id
 * (collected once in main.js); missing ones are skipped.
 */
export function updateHud(els, game) {
  const set = (key, value) => {
    if (els[key]) els[key].textContent = value;
  };
  set('score', String(game.score));
  set('combo', `x${multiplier(game)}`);
  set('comboCount', game.combo > 1 ? `${game.combo} in a row!` : '');
  set('lives', '♥'.repeat(Math.max(0, game.lives)) + '♡'.repeat(Math.max(0, 3 - game.lives)));
  set('timer', clock(game.timeLeft));
  set('level', `Level ${game.level}`);
  set('blasted', String(game.blasted));

  if (els.timerBar) {
    const frac = game.roundSeconds > 0 ? game.timeLeft / game.roundSeconds : 0;
    els.timerBar.style.width = `${Math.round(frac * 100)}%`;
    els.timerBar.classList.toggle('low', frac < 0.2);
  }
  if (els.feedback && game.lastGuess) {
    els.feedback.textContent = game.lastGuess.message;
    els.feedback.classList.toggle('good', game.lastGuess.ok);
    els.feedback.classList.toggle('bad', !game.lastGuess.ok);
  }
  // The hint line stays a static reminder; the feedback line above carries
  // the latest hint message, so the two never repeat each other.
  if (els.hint) {
    els.hint.textContent = 'Need a rhyme? Press H or the Hint button (-15 points).';
  }
}
