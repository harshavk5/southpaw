# Southpaw

Seventeen phone games you can play entirely with your left hand. No second hand, no tilting, no accounts, no tracking.

| Gesture | Games |
|---|---|
| Tap | Echo, Thumb Pinball, Train Switch, Tabla Tap, Idli Stack, Lamps Out, Pass the Phone |
| Hold | Lily Leap, Lazy Fishing |
| Slide or aim | Lighthouse, Kite Day |
| Swipe | Slippery, Marble Maze |
| Hop, pull | Wire Goat, Pocket Golf |
| Choose, type | 3 AM, Word Chain |

The menu is a honeycomb. Drag it, and the bubble under your thumb swells. Tap a bubble to play.

## Design rules

Keep these when adding a game:

- Everything you press sits low and to the left, or works anywhere on the screen.
- One touch at a time. No pinching, tilting or two-finger moves.
- Nothing important sits under the thumb.
- Pausing to think is never punished in the puzzle games.
- Colour is never the only clue.

## Files

`games.js` and `more.js` hold the games. `app.js` is the menu, settings, sound and touch handling. To add a game, write it in
`more.js` and add a line with a colour and an icon to `MENU` at the bottom.

## Run it

```bash
python3 -m http.server 8000 -d public
```

Open `http://localhost:8000`. On a computer, use W A S D or the arrow keys, space, and 1 to 4. Z undoes a move and Esc pauses.

## Deploy to Cloudflare

Connect this repo under *Workers & Pages*, with an empty build command, or run `npx wrangler deploy`.

## Test

```bash
node tests/levels.js   # every ice puzzle can be solved
node tests/goat.js     # every jump leaves fair room for error
node tests/more.js     # golf holes, mazes, lamps and the story
```

## Font

Baloo 2, under the SIL Open Font License. See `public/baloo2-LICENSE.txt`.
