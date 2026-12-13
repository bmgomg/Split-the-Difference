# Pigment of Imagination

_One button. That’s all there is._ (the tagline, the theme said outright, above the button on Home; the designer's call)

An entry for Slapjam #3 (itch.io/jam/slapjam-ai-3, theme One Button; a mobile portrait browser game, 720 × 1280, touch;
judged on Fun, Visual Appeal and Theme; submissions close Nov 30, 2026, 15:00 UTC, and can't be updated after). A riff on
The Floor Is Rainbow's colors: one big round button in the middle of the page, always, the only input, ever (Space and
Enter press it too). Splash, Home, the launcher and the game on a 450 × 800 page that scales to fit, up to 1.6× (itch's
720 × 1280 frame). `npm run dev` serves it on port 2291; `npm run build:itch` zips it for itch.io.

## Rules

- The three-color variant (branch `three`; master keeps the two-color XOR game). Three parts split the button, each a
  pigment (red `r`, yellow `y`, blue `b`) or clear (`c`, drawn as a checkerboard, as in Mixed Results; `CLEAR_LOOK` in
  `const.js` switches to 'glass', the dark face showing through). They mix by proportion, after Mixed Results: never
  one of each, and no one-color mixes (all three the same, or two of one and a clear). That leaves nine mixes
  (`MIXES`), one recipe (`RECIPE`) for each hue of the RYB wheel (`COLORS` 1–12, red round to red-purple, spaced evenly to the eye, in OKLab, between each two pigments, which stay
  put; red to yellow is perceptually the shortest third, so its steps are a little smaller) but the
  pigments' own: two pigments and a clear make the color halfway, two of one and one of another the color a third of
  the way (red-orange). Red, yellow and blue are never the answer, but take turns in the center among the others; the
  launcher's and practice's rows of colors show the nine mixes only.
- Two kinds of game, picked on the launcher: Challenge, the game below, and Practice (`S.practice`), training rounds
  only (the hint's rule throughout, the parts never hidden, the pace no faster than the last training round's), and totally
  chill (the designer's call): no stars, no rounds counted, no streak, no score, never over. The passes go round until
  the mix is pressed ("Nice!"); a wrong press costs nothing, the pass going on. Left out of the stats (games, best). Its
  page: "Practice" in the HUD's place, and in the stars' place, the nine mixes round the wheel, with their recipes
  as dots, as on the launcher; ready, "No rush: the colors go round until you press their mix." (new players start here, knowing nothing of stars) in place of the stars' rules.
- Each kind keeps its own game: the challenge saved, practice held for the session only (nothing in it is worth a
  reload; the designer's call). Picking a kind on the launcher opens the game page on its kept game, paused (Resume),
  or on a new one, ready (Start): no Resume on the launcher (the designer's call). So Practice says Start the first time
  in a session, and Resume after, even with a challenge played in between.
- A new game (Challenge, Practice, New game or Play again, which play the same kind) waits, ready, the button saying Start (then Home, in turn), the stars' rules below it (moved
  there from Home, to be read at the moment they matter; the designer's call); Start begins the first round, and the
  music. Resume needs no Start.
- A round: three parts split the button, wedges round it, the first at the top; their mix is the answer, never the last
  round's. Five hues in a row round the wheel (`choices`), the answer at a random place among them, not always the
  middle, or a pass seen whole would give it away, take turns in the center, the same five all round (or passes
  compared would give it away), a pass showing each once, in a new order each pass. The round opens with the parts alone for a moment
  (`INTRO`), and the answer is never the first color of a round, nor does a pass start with the color just shown.
- Pressing while the answer shows wins the round: 3 stars in the first pass, 2 in the second, 1 in the third, none in
  the fourth. Losing the fourth pass ends the game. Score: the stars, all told (the design's "average stars × rounds",
  which comes to the same); the average is shown at the end.
- A pass is lost, and its star, when the pass ends, not when the answer goes by, so the moment can't give the answer
  away; the star at stake drains over the pass. A wrong press costs a star too, and starts a new pass.
- A press up to `GRACE` (0.2 s) after the answer went by still counts.
- Each color shows for `START_SHOW` (2.4 s) at first, 5% less each round, down to `MIN_SHOW` (0.9 s).
- For the first `TRAINING_ROUNDS` (5; `training()` in `game.js`), the line below the button, "Press when the center is
  the mix of the parts", adds "Two parts pull it their way", bright, as on the launcher (the rule that matters most).
  No recipe dots on the center: you'd match the dots, not learn how the colors look (the designer's call).
- Hidden parts (`MEMORY_FROM`, round 11; 0 turns it off): from then on, the parts fade to gray once the colors take
  turns, to be remembered; they show again on a win, at the reveal, and while a resumed game counts in. Those rounds
  open longer (`MEMORY_INTRO`, 1.6 s). The first says "Remember the parts".
- A perfect streak (`STREAK_FROM`, 3; 0 turns it off): 3-star rounds in a row; from the third on, each earns a bonus
  star ("Perfect! +1★"), and the line below the button shows the streak ("Perfect streak ×3") from 2 on. The average at the end counts the
  rounds' own stars only.
- Leaving the window or hiding the tab pauses (the button says Resume, then Home); the pass carries on from the color that was
  showing. Holding the button `HOLD_MS` (0.6 s) in a round pauses too, the rainbow ring filling round the rim (shown
  once the hold outlasts a tap). The press that starts it counts as it lands (a win, or a wrong press and its star), so a
  hold can't dodge a wrong press: between rounds (the win's moment, the next round's opening look) it costs nothing.
  While a round is on, a note at the foot of the game page says so: "Hold the button to pause" (the way to the button's menu). The game is kept on each round, on a pause and as the page goes; after a reload, picking Challenge brings it back.

## The button

`One Button.svelte`, always in the middle (`BUTTON`, 290 px), above the pages, which push each other round it. It's the
game itself while a round is on, answering a press (its tap, sinking in) only while the colors take turns, not in the
opening look, the win or the reveal, when a press couldn't count (`inert`); otherwise it says what a press does, and when there's more than one thing, it says each
in turn, the main things for `ROTATE_MS` (3 s), the asides (Home, the sound switches) for `ASIDE_MS` (2 s), a switch
just flipped for a whole 3 s (the designer's call),, a rainbow ring round its rim running out, dots under the words for which of them it is;
a press within `ROTATE_GRACE_MS` of a change means the words before. What it says, by page (`labels()` in
`shared.svelte.js`):

- Home: Next · Mute sounds · Mute music (each Unmute once pressed, saved; a switch flipped keeps its place in the turn
  and is said for a whole turn, to flip back).
- The launcher: Challenge · Practice · Home. A line of words too wide for the face (Challenge) shrinks to fit (`fit`).
- The game: ready, Start · Home · Reset stats (only once there are stats, and not in practice, last, a 2 s aside, and asking first: a press
  turns it to Sure? for a whole turn, a second press resets; the designer's call); paused, Resume (its
  round and score under it) · Home · New game (Home right after Resume, so a press meant for Resume landing late
  goes Home, the game still saved, not to a new game; Home → Next → its kind → Resume brings it back), but in practice
  just Resume · Home, and below the button its ready line, not "Paused" (nothing to count, nothing to start over; the
  designer's call); over (a challenge only), Play again · Home (the designer's calls).

Its face rolls round once as the pages push, the way they go, and spins its parts in each round; a wrong press shakes
it and crosses the center; a win swells it, with a ring off the center. The center's color lights the page round it.

## Files

- `src/game.js`: the rules, a plain module (no DOM, no Svelte): `S`, `newGame`, `update(dt)`, `press()`, `pause`,
  `resume`, `snapshot`, `restore`, the events through `setHooks`. Tested in `src/game.test.js` (`npm test`).
- `src/shared.svelte.js`: the store `ss`, `sync()` copying what the page shows from `S` every frame, the pages, the
  button's labels and acts, stats (games, best), saving. In dev, `window.G` and `window.ss`.
- `src/routes/+page.svelte`: the frame loop, scaling, pausing on leaving; `Home.svelte`, `Launcher.svelte` (the nine
  mixes with their recipes, three mixes, the music's credit), `Play.svelte` (round, score, best, the stars, a word on each
  event, the end), `Stars.svelte`, `Swatch.svelte`, `Roller.svelte` and
  `Roller Digit.svelte` (Floor's rolling digits, for the round, the score and the best), `Splash.svelte` (the studio's mark; nothing to press).
- `src/sfx.js`: the effects, synthesized with Web Audio. Each color has a note (C major pentatonic, rising round the
  wheel), so the center's turns are a tune and a round's parts a chord (a clear, a breath of noise). `src/sound.svelte.js`: the music (Rankrupt's
  track, a plain `<audio>`, starting with the first game, or when unmuted on Home) and the two switches.
- `scripts/icon.html` and `sh scripts/render-icons.sh`: the icons and favicon: the button, red | blue, purple in the
  center. `scripts/build-itch.js`: the itch.io build.
- `.claude/skills/run-game`: drives the game in headless Chrome and saves screenshots.
- `itch/`: the itch.io art, after Stage Four's. Pages drawn from `art.js` (the button as an SVG string, after
  `One Button.svelte`, and the loop the GIFs play: two rounds, each won on its first pass, starting, as the stills show, at the mix in
  the center before the press, since a GIF's first frame is what shows while it's still; the designer's call) and `common.css` (the game's
  fonts and title): `cover.html` (#cover 630 × 500, #embed 640 × 360, the Embed BG (itch draws it at its own size, centered, cropped, never scaled) behind itch's Run game button, as the
  game runs full screen, so its middle stays clear; #social 1200 × 630; #wide 840 × 360; `-preview` adds a stand-in Run
  game button, `@<secs>` shows a moment), `logo.html` (1000 × 300, on transparency), `rules.html` (how to play, 450 ×
  540 at 2×), `tile.html` (a seamless 960 × 960 background; set the page's background color to #121116). `sh
itch/render.sh` renders the stills; `node itch/cover-gif.mjs [layout]` the GIFs (cover, embed, wide; Chrome, as headless Edge stalled; ffmpeg; each
  well under itch's ~3 MB); `node itch/screenshots.mjs`, with the dev server running, the screenshots, 720 × 1280,
  played for real by Space, the stats seeded.

## Look

Dark (`--bg` #141318, ink #ece9e3), the colors the only bright things; Floor's fonts: Unbounded (`UB`, title, the
button's words, big moments), Quicksand (`QS`, rules, hints), Roboto Condensed (`RC`, labels, numbers; its Medium, `Roboto Condensed Medium.ttf`, only for the launcher's "shared pigments
cancel out", bright, to stand out: the rule that matters most, the designer's call). Stars gold
(`--gold`). The button: a dark bezel, a glossy face, a slow blurred rainbow halo behind it while it's words.

The music, `src/lib/sounds/music.mp3`, is "Evening Dogs" by SuloSounds, very likely from their free "100 songs" pack
(sulosounds.itch.io/100-songs, CC0: no credit required, but asked for kindly), so credited at the foot of the launcher,
"Music by SuloSounds", in plain words (nothing but the button can be pressed). The effects' notes were tuned for Floor's track, around D minor, and haven't been checked against this one.

## Not settled

- The itch.io art (`itch/`, `scripts/icon.html`) and `itch/screenshots.mjs` still draw the two-color game.

- No license file or NOTICE yet; the fonts are OFL.
