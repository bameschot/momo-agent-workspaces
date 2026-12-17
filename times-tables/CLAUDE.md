# Times Tables — Coding Agent Instructions

A **single-file, self-contained** times-tables practice app for children (about 7 to 11), played mostly on Android phones: `times-tables.html` holds all HTML, CSS and JS. The other files exist only for installing it: `manifest.json`, `sw.js` (network-first with `cache: 'no-cache'`, so a new version shows on the next start) and the icons `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` (glyph inside the 80% safe zone). The service worker is registered by a small inline script in `<head>`, apart from the app script, so an app error can never stop installing.

## Rules
- No dependencies, CDNs or build step. Vanilla ES2020+, DOM + CSS + the Web Animations API (`anim()`); sounds are made with Web Audio (`tone()`, `noise()`, `SFX`), pictures are CSS, inline SVG and emoji. No image or sound files.
- Phone first: portrait, from 360 × 640 up. Every scene positions things in % (or recomputes on resize with `onSize()`), since the scene changes height when the hint shows or the keypad comes and goes. Never use the phone keyboard for answers: typing goes through the on-screen keypad (`keypad()`, plus the keyboard on a computer).
- Every text a child or parent sees is in both languages: `STR.en` / `STR.nl` (`t(key, vars)`), games' `name` / `how` objects (`tr()`). The language is `D.lang` (first start: `nl` when the browser is Dutch).
- Nothing may ever make an answer wrong except the answer: speed settings only change how much balloons and moles move.

## Data
`localStorage['times-tables:v1']` (`load()` / `save()`): `{lang, sound, speed: 'calm'|'slow'|'fast', upTo: 10|12, current, players: [{id, name, av, sel, orderFirst, stars: {table: 0-3}, sums: {'AxB': {r, w}}}]}`. `sums` counts first answers per sum (`r` right first time, `w` wrong); the grown-ups corner shows the most-missed sums per table, and the mixed round picks those more often.

## Flow
Screens are `<section class="screen">`, switched by `show()`; `nav()` adds a history entry so Android's back button goes back a screen, and during practice (intro, game) back asks whether to stop (`askQuit()`). Players → tables (pick one or more, "Start in order") → per table an intro card (the table written out) and an in-order round of `1 × b … upTo × b` in that table's game → the mixed round on treasure island (all chosen tables shuffled; at most max(30, 3 × tables) sums, every table its share, weighted towards sums missed before) → results. The grown-ups corner opens after holding its button for 2 s.

A wrong answer: the target greys out, `showHint()` shows counting in steps of the table (after a second miss also the answer), and the child tries the same sum again. In the mixed round a missed sum also comes back 3 questions later (at most twice); the count `S.total` grows with it.

Stars per table (`applyStars()`, best kept): 1 for an in-order round, 2 for 80% right first time in order or 70% mixed, 3 for 90% right first time in the mixed round with at least 3 of its sums. 3 stars wins the table's sticker (sticker book).

## Games
`GAMES[1…12]` and `GAMES.mix` (treasure island). Each has `emoji`, `name`, `how`, `mode` (`'type'` keypad, `'choose'` tap a target, `'mix'` taking turns) and `setup(S)`, `ask(S, q)`, `right(S, q, el)`, `wrong(S, q, el, v)`, `finish(S)` (see the comment above `GAMES`). Choice targets are made with `tgt(value, html, x%, y%)` (class `.tg`, value in `data-v`); a click on one calls `answer()`. `options(q, k, filter)` gives the answer plus k − 1 likely mistakes (neighbours in the table first). The engine locks input (`S.busy`) while a game animates; a game must `await` its animations and must not keep timers outside `every()`, which stops with the round.

| Table | Game | Mode |
|---|---|---|
| 1 | Rocket launch (fuel gauge, lift-off) | type |
| 2 | Sock pairs (washing line) | choose 4 |
| 3 | Frog hops (+3 along lily pads, sorted) | choose 4 |
| 4 | Balloon pop (bob/drift by speed) | choose 4 |
| 5 | The clock (minute hand, choices at their minute) | choose 4, multiples of 5 |
| 6 | Beehive (one cell per sum) | type |
| 7 | Rainbow (7 colours by progress) | type |
| 8 | Octopus | choose 8 |
| 9 | Bowling | choose 4 |
| 10 | Penalty shoot-out | choose 4 |
| 11 | Whack-a-mole (moles move by speed) | choose 4 of 6 holes |
| 12 | Egg carton (one cup per sum) | choose 4 |
| mixed | Treasure island (boat along a path) | type / choose 4 in turns |

## Testing
Serve the repo (`python3 -m http.server`) and play it with Playwright on a phone (`devices['Pixel 7']`, and 360 × 640): read the sum from `#qSum`, answer through the keypad or `.tg[data-v]` / `.ch[data-v]`, click `#goBtn` on intro cards, and play every game, with wrong answers, in both languages and with `upTo` 12. There is no test suite.
