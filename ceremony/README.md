# Xmas BBs — awards ceremony

An animated awards ceremony for the Christmas Scorecard. It reads the same live votes as the scorecard. Until every juror has finished, it shows **"The ceremony is locked"** with each juror's status. The moment the last vote is in, it opens by itself, and anyone who opens the page sees the show:

1. **Opening.** Curtain, drum roll, and the numbers of the contest.
2. **Best BBs** and **Best BTs.** A slot-machine reel spins through the 25 days of each calendar and stops on 3rd, 2nd, then 1st place. Each winning day flies onto an F1-style podium. The champion gets the trophy (The Golden Bells / The Golden Peach), fireworks, a champagne spray off the gold step, and bells and peaches flying across the stage.
3. **The Golden Eye.** The jurors' podium: the reel spins through the jurors' names, and each winner drops onto their step as a cartoon figure in a Santa hat, holding a bell and a peach.
4. **Special awards.** The Oracle, Most enthusiastic, Most grumpy, The Lone Wolf, and BB against BT.
5. **Finale.** Big fireworks.
6. **Final results.** Both calendars' full rankings, the jury standings, everyone's personal 10s and the special awards scroll by like end-of-movie credits.

**Music.** The opening song plays from the start through the BB and BT trophies, then fades into the closing song from the jurors' awards to the end of the credits. The drum rolls and cymbals are synthesized on top, and the song dips while the drums roll.

The songs are `music/opening.mp3` and `music/closing.mp3`, set in `src/music.js`. To change a song, replace the file (keep it under about 4 MB so it loads quickly on phones). A song can also come from YouTube instead (set its `youtube` id and leave `file` empty), but YouTube may play an ad first. If a song can't play at all, the show uses its own synthesized fanfare and Jingle Bells instead.

The boobies and booties are drawn as golden bells (the scorecard's own 🔔🔔) and peaches, so the page is safe to open anywhere.

## Where it lives

In the scorecard repo this is the `ceremony/` folder, and `ceremony/index.html` is the page. There's no build step: the page loads its scripts from `src/`. If the scorecard is served with GitHub Pages, the ceremony is at `…/ceremony/`, and the scorecard header links to it.

## Try it

- `index.html#demo` plays the ceremony with made-up votes (13 jurors, 25 days, same format as the real ones).
- `index.html#incomplete` shows the locked screen with made-up missing votes.
- If the live votes can't be reached, the demo is shown instead, with a note saying so.
- Controls (bottom right): previous / pause / next chapter, sound, and a chapter menu. Keyboard: space, ← →, M.
- Music and sound are off until someone presses **Start the ceremony** or the sound button, because browsers block autoplaying audio. If nobody presses start, the show begins by itself after 12 seconds, silently; the sound button brings in the right song for that moment.
- Works on phones (portrait layout) and desktops (landscape layout).

## Rules the code applies (please check)

| Rule | Where |
|---|---|
| A juror is **done** when all 25 days have a score on both calendars, every score is 0–10 (decimals allowed), and they gave **exactly one 10 on each calendar** (two 10s on one calendar keeps it locked) | `checkCompletion` in `src/results.js`; settings in `src/demo-data.js` → `rules` |
| The ceremony stays locked until **all 13** jurors are done | `src/main.js` |
| Days are ranked by **average score**, as in the scorecard. Ties: more 10s, then more scores of 9 or above, then the earlier day | `compareRows` |
| **Golden Eye** (jurors' podium) = how closely a juror's 50 scores track everyone else's average (correlation, shown as "% match") | `computeResults` |
| **Most enthusiastic** / **Most grumpy**: highest / lowest average score given, as in the scorecard's live standings | `specialAwards` |
| **The Oracle**: gave a 10 to a calendar's winner · **The Lone Wolf**: the 10 that finished lowest · **BB against BT**: average of every BB score against every BT score | `specialAwards`, `duelAward` |


## Connection to the scorecard

`src/scorecard.js` reads `votes.json` from the scorecard's Firebase database: `votes/<initials>/scores/d1…d25` for BB and `votes/<initials>/bt/d1…d25` for BT. The voter initials, the jurors' names and the 25 days are in `src/demo-data.js`. If the scorecard's settings change (database address, voters, days), change them there too. The ceremony only reads, it never writes.

## Files

```
index.html         the page (loads everything from src/)
src/results.js     completion gate + all rankings and awards (no DOM; also runs in Node)
src/scorecard.js   reads the live votes from the scorecard's database
src/demo-data.js   scorecard settings (voters, days, rules, categories) + made-up demo votes
src/ceremony.js    the show: scenes, reels, podiums, credits, locked screen, controls
src/fx.js          canvas effects: snow, fireworks, flying bells and peaches, confetti, champagne
src/audio.js       synthesized sound effects (and fallback music)
src/music.js       the two songs (files in music/), volume, music credit
music/             opening.mp3 and closing.mp3
src/art.js         SVG artwork: bells, peach, trophy, crown, juror figure, icons
src/styles.css     theatre styling
src/main.js        boot: loads the votes, shows the locked screen or the show, re-checks every 30 s
tools/build.js     optional: makes dist/single-file.html, the whole page in one file
test/              unit tests for the results engine and the database reader
```

## Develop

```sh
npm test         # tests (Node 18+)
npm run build    # optional single-file copy in dist/
```

No dependencies. Plain JavaScript, no framework, same as the scorecard.
