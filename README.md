# Southpaw

Six phone games you can play entirely with your left hand. No second hand, no tilting, no accounts, no tracking.

| Game | Gesture |
|---|---|
| Lighthouse | Slide to aim the beam at boats before they reach the rocks |
| Lily Leap | Hold to stretch the jump, let go to leap |
| Slippery | Swipe to solve ice puzzles, with no timer |
| Kite Day | Aim a camera at the kites and let go to take the photo |
| Wire Goat | Tap to hop, hold for a bigger hop, stay down under the lanterns |
| Echo | Tap the tune back, at your own pace |

## Hundred

`public/hundred/` is a second app: a hundred small tools for money, home, DevOps, photography, running and fun. It opens
at `/hundred/` and keeps everything in the browser.

- A web page can't send reminders while it's closed. Use *Add all dates to my calendar* for real alerts.
- Clearing site data erases your entries, and nothing syncs between devices. Use *Save a backup*.
- `core.js` is the shared kit, `life.js` daily life and money, `ops.js` DevOps, `media.js` photos, sound and GPS, and
  `play.js` games, stories and fun.

## Design rules for the left-hand games

Keep these when adding a game:

- Everything you press sits near the bottom-left corner, within the *Thumb reach* setting.
- One touch at a time. No pinching, tilting or two-finger moves.
- Nothing important sits under the thumb.
- Holding too long or pausing to think is never punished.
- Colour is never the only clue.

## Run it

```bash
python3 -m http.server 8000 -d public
```

Open `http://localhost:8000`. On a computer, use W A S D, space, and 1 to 4. Z undoes a move and Esc pauses.

## Deploy to Cloudflare

Either connect this repo to a Pages project, with no build command and `public` as the output folder, or run:

```bash
npx wrangler deploy
```

## Test

```bash
node tests/levels.js   # every ice puzzle can be solved
node tests/goat.js     # every jump leaves fair room for error
node tests/hundred.js  # sums, puzzles and file readers in Hundred
```

## Fonts

Baloo 2, under the SIL Open Font License. See `public/baloo2-LICENSE.txt`.
Hundred uses Anek Latin, under the same licence. See `public/hundred/anek-LICENSE.txt`.
