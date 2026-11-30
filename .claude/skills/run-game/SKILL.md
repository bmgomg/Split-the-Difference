---
name: run-game
description: Launch Pigment of Imagination and drive it in headless Chrome (splash, Home, the launcher, a win, a wrong press, a pause, a loss, then itch's 720 × 1280 frame by touch), reporting the game's state and saving screenshots. Use to run or screenshot the game, or to confirm a change works in the real app.
---

# Run the game

1. See whether a dev server is already up (a second fails with "Port 2291 is already in use"); the first load after a
   start compiles for a while:

   ```sh
   curl -s -o /dev/null -m 60 -w '%{http_code}\n' http://localhost:2291/
   ```

   If that doesn't print 200, start one in the background: `npm run dev`.

2. Drive it, saving screenshots to a folder outside the repo (the scratchpad, if there is one):

   ```sh
   node .claude/skills/run-game/drive.mjs <output folder>
   ```

   On a 450 × 800 desktop page, by Space (the button's key): Home, its words in turn → Next → the launcher → Challenge → ready (the
   stars' rules), Start → the intro, a pass → a win (pressed as the answer shows, through `window.G`) → a wrong press → a pause (a blur
   event) → Home → a reload → Next → Challenge, the game page offering the saved game (Resume · Home · New game) → Resume → the last chance → the loss, its reveal, the game over
   → Home → Next → Practice → Start, past `MEMORY_FROM` (the dots still on, the halves not hidden) → a pause, New game → Start → its loss, the stats
   unchanged (`9a` … `9d`). Then a 720 × 1280 phone, by touch: Home → Next → Challenge → Start. It prints the state at each step and any page errors, and saves `1-home.png` … `11-phone-playing.png`.
   The button's words are read from its `data-label`.

3. **Look at the screenshots.** The numbers can't show whether something looks right.

Needs Node 22 or later and Chrome at its usual Windows path, or set `CHROME` to another.
