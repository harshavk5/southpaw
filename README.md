# Southpaw

A hundred and five phone games you can play entirely with your left hand. No second hand, no tilting, no accounts, no ads, no tracking.
Made for anyone who grew up with cassettes, carrom and one TV channel. Lose a life and the game will have something to say about it.

| Group | Games | What's in it |
|---|---|---|
| Marathon | 6 | Gully Survivor, Chai Empire, Bhoot Bungalow, Borewell, Ladoo Drop, On-Call Deck. Hours long, and saved as you play |
| Classics | 17 | Lighthouse, Wire Goat, Thumb Pinball, Pocket Golf and friends |
| Street | 19 | Goti, Lagori, Gilli Danda, Gully Cricket, Kabaddi, Carrom, Pen Fight and more |
| Arcade | 21 | Antenna Duty, Pencil Rewind, Samosa Snake, Mosquito Bat, Well of Death and more |
| School | 25 | Trump Cards, Dots and Boxes, T9 Texter, Snakes and Ladders, Suitcase Lock and more |
| Coders | 17 | Shell games: What Prints?, Chmod Chowk, Exit Code, Pipeworks, Bug Squash and more |

The menu is a honeycomb. Drag it, and the bubble under your thumb swells. Tap a bubble to play, tap the group button to show one
group at a time, or let *Surprise me* choose. Roasts can be turned off in Settings.

## Design rules

- Everything you press sits low and to the left, or works anywhere on the screen.
- One touch at a time. No pinching, tilting or two-finger moves.
- Colour is never the only clue.
- Roasts tease the player's ego, never their body, family background or ability.
- No tricks to keep people playing: no ads, streak threats, fake timers or notifications. After about 45 minutes the game suggests a break.

## Files

All in `public/`:

| File | Holds |
|---|---|
| `games.js`, `more.js` | The 17 classics |
| `street.js`, `arcade.js`, `school.js`, `shell.js` | 82 quick games, by group |
| `long.js` | The 6 marathon games |
| `kit.js` | Shared pieces, and the roasts (`ROASTS` and `ROASTS_SH`) |
| `menu.js` | Icons, colours and groups |
| `app.js` | Menu, settings, sound and touch |

To add a game, write it in its group's file and give it an icon in `menu.js`.

## Run it

```bash
python3 -m http.server 8000 -d public
```

Open `http://localhost:8000`. On a computer, use W A S D or the arrow keys, space, and 1 to 4. Esc pauses. A few games need a mouse or touch.

## Deploy to Cloudflare

Connect this repo under *Workers & Pages*, with an empty build command, or run `npx wrangler login` and then `npx wrangler deploy`.

## Test

```bash
node tests/hundred.js  # bots play the 82 quick games: each can be scored in, none crash
node tests/long.js     # long sessions of the marathon games: balance, saving, reopening (about 3 minutes)
node tests/shell.js    # shell answers are compared with real bash (needs Linux)
node tests/levels.js   # every ice puzzle can be solved
node tests/goat.js     # every jump leaves fair room for error
node tests/more.js     # golf holes, mazes, lamps and the story
```

## Font

Baloo 2, under the SIL Open Font License. See `public/baloo2-LICENSE.txt`.
