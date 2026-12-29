# Tall Chet

A mobile-first browser game about a man who is far too tall for the world. Plain HTML, CSS and JavaScript with Canvas.

**Status: stage 2. The bar opening and Level 1 are playable. Levels 2 to 5, sound and final polish are not built yet.**

Run `npm ci` once, then `npm run dev`, and open the address it prints. Run the checks with `npm test`.

- `public/`: everything on the website. There is no build step.
- `config.js`: every tuning value (speed, gaps, back meter, growth, bonuses).
- `sim.js`: the rules, with no drawing. `level.js`: builds a random level and proves it is beatable before it is used.
- `chet.js`: his rig. `bar.js`: the opening. `house.js`: Level 1's look. `main.js`: input, camera, screens.
- `replay.js`: re-runs a finished game from its button presses. `leaderboard.js`: the browser's side of the leaderboard.
- `test/`: the rules, the rig, and an automated player that must clear 300 random layouts with 0, 1 and 2 lumps.

New pickups go in `ITEMS` in `sim.js`. New moves such as leaning add a field to the `input` passed to `step()`.

## Friends leaderboard

`server/index.js` is a small Cloudflare Worker with one SQLite-backed Durable Object. `GET /api/scores` lists the top 50 and `POST /api/scores` saves a run. The browser sends the level seed and button presses, and the server replays them with the same `sim.js` to work out the height itself. Each name keeps its best height and belongs to the browser that first used it. One browser can use several names, for passing the phone around.

It stores the name, best height, time saved and a hash of a random device key. There are no accounts, and anyone with the link can see the names. Clearing browser data gives up the ability to update an old name.

## Publishing on Cloudflare

Connect this repository to a Worker named `tallchetgame`. Production branch `main`, build command `npm test`, deploy command `npx wrangler deploy`, no secrets. Every push to `main` then updates the site.

## Agreed direction

- Chet starts at 6'5" and grows every second, doubling about every 40 seconds, for about 300 feet after five levels.
- The high score is his height. Coins and close shaves add a percentage of his height. Extra height from bonks makes that level harder but never counts toward the score.
- The camera zooms out as he grows, and obstacles scale with him. An automated check must prove every obstacle is beatable at every height, including lumps and the back meter.
- The opening shows Chet leaving a bar with a beer in his hand, then the game starts.
- Order: design approval, then Level 1 for a feel test, then everything else. No power-ups, leaning or limbo yet.
