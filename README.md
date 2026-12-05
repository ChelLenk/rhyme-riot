[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ChelLenk/rhyme-riot/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/ChelLenk/rhyme-riot/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Rhyme Riot


A fast arcade word game for the make.fun bounty **"Build a Word Game People Want to Play"**
($100, deadline 2026-12-06T20:00:00Z). Original game, original words, original art —
everything is drawn with canvas, DOM and CSS; no network, no libraries, no sounds.


## The game


Target words drift in from the left across the playfield, heading for the red
**DANGER** line on the right. To blast one, type **any word that rhymes with it**
and press **Enter** — CAT falls to HAT, BAT, MAT or CHAT. The word itself doesn't
count; you have to rhyme it.


- **A word that crosses the DANGER line costs 1 life.** You have 3 lives.
- **Blasts in a row build a combo** — every 3 in a row raises the score
  multiplier, up to x5. A wrong guess or a lost life resets it.
- **90 seconds a round.** Words get faster and more crowded as the round goes
  on; every 5 words blasted is a new level.
- **Stuck?** The Hint button (or `H`) reveals one rhyme for the word nearest
  the edge — for 15 points.


## The twist


Most word games ask you to spell a word or find one hidden in a grid. Rhyme
Riot asks you to **rhyme under pressure** — your vocabulary is the ammo, and
any rhyme in the family counts, so there is always more than one right answer.
The dictionary is a hand-curated set of 42 rhyme families (6–10 common English
words each, in `game/rhymes.js`); targets are drawn from it, and any other word
from the same family blasts the target.


## Controls


- **Keyboard:** type a rhyme, `Enter` to fire it, `H` for a hint.
- **Mouse:** click Start, How to play, Hint, Play again, Quit, Title screen.
- A wrong guess shakes the input and says why ("not in the word list", "doesn't
  rhyme with CAT", "that's the target itself"); a correct rhyme flashes the
  pair and the points on the playfield.


## How to run


Serve `game/` with any static server and open `index.html`:


```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080/index.html
```


No build step, no install, no network requests. Works in desktop Chrome.


Two harmless URL helpers, for testing and screenshots: `?seed=7` replays a
round with a fixed word order, and `?round=30` shortens the round to 30
seconds. Neither changes the rules.


## Files


- `game/index.html` — the page: HUD, playfield, title / how-to / game-over screens.
- `game/rhymes.js` — the rhyme dictionary (42 families) and rhyme lookups.
- `game/engine.js` — the game loop and state: spawning, timer, score, combo, lives, levels.
- `game/render.js` — canvas drawing and HUD updates.
- `game/input.js` — keyboard and mouse wiring.
- `game/main.js` — boots the game and runs the frame loop.
- `game/style.css` — the night-arcade look.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json`.
- `screenshots/` — 4 real renders of the game in Chromium: title screen,
  a round in progress, a blast, and the end of a round.
- `vendor/makefun-game.ts` — make.fun's dossier library, copied unchanged
  from the bounty kit's starter.

## License
MIT — see `LICENSE`.
