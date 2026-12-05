// input.js — keyboard and mouse for Rhyme Riot.
//
// Typing goes to the #guess input; Enter fires the guess at the engine.
// Buttons (Start, Hint, Play again, Back to title, Quit) are plain clicks.
// H is a shortcut for a hint. Nothing here touches the canvas directly:
// it calls back into main.js, which owns the engine and the overlays.

import { fireGuess, useHint } from './engine.js';

/**
 * Wire up the controls. `hooks` is what the page does on each action:
 *   onStart()  — the player pressed Start / Play again
 *   onQuit()   — the player pressed Quit (back to title)
 *   onShowHowto() / onHideHowto() — the how-to panel
 *   onGuess(result) — after a guess was fired, for the shake + focus
 */
export function wireInput(els, game, hooks) {
  const guess = els.guess;
  const shake = () => {
    if (!guess) return;
    guess.classList.remove('shake');
    // Restart the shake animation: reflow, then add the class back.
    void guess.offsetWidth;
    guess.classList.add('shake');
    // Drop the class when the animation ends so the red border goes away.
    window.setTimeout(() => guess.classList.remove('shake'), 350);
  };

  /** Fire whatever is typed, then clear the box and keep the focus. */
  const fire = () => {
    if (game.phase !== 'playing') return;
    const result = fireGuess(game, guess.value);
    guess.value = '';
    guess.focus();
    if (!result.ok) shake();
    if (hooks.onGuess) hooks.onGuess(result);
  };

  if (guess) {
    guess.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        fire();
      }
    });
  }

  // H anywhere on the page buys a hint (while playing) — but not while the
  // player is typing H as part of a rhyme in the guess box.
  document.addEventListener('keydown', (event) => {
    if (event.target === guess) return;
    if ((event.key === 'h' || event.key === 'H') && game.phase === 'playing') {
      const hint = useHint(game);
      if (hint !== '' && guess) {
        guess.value = hint;
        guess.focus();
        guess.select();
      }
    }
  });

  const click = (el, fn) => {
    if (el) el.addEventListener('click', fn);
  };
  click(els.start, () => hooks.onStart());
  click(els.playAgain, () => hooks.onStart());
  click(els.quit, () => hooks.onQuit());
  click(els.toTitle, () => hooks.onQuit());
  click(els.howto, () => hooks.onShowHowto());
  click(els.howtoClose, () => hooks.onHideHowto());
  click(els.hintButton, () => {
    if (game.phase !== 'playing') return;
    const hint = useHint(game);
    if (hint !== '' && guess) {
      guess.value = hint;
      guess.focus();
      guess.select();
    }
  });

  // Clicking the playfield puts the focus back in the typing box.
  if (els.field) {
    els.field.addEventListener('click', () => {
      if (game.phase === 'playing' && guess) guess.focus();
    });
  }

  return { fire, shake };
}
