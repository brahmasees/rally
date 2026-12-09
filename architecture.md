# Architecture

How Rally works. This file grows with each step.

## Overview

Rally is a web page (HTML + TypeScript) that runs inside a native macOS window.

- **Vite** compiles the TypeScript and serves the page during development.
- **Tauri** wraps the built page in a macOS app and makes the `.dmg`.

## Files

| File | Role |
|------|------|
| `index.html` | The page. Holds the `<canvas>` the game draws on and loads `src/main.ts`. |
| `src/main.ts` | Entry point. Runs in the browser. |
| `src/style.css` | Page styles: black background, centered canvas. |
| `package.json` | Dependencies and scripts. |
| `tsconfig.json` | TypeScript settings. `noEmit`: TypeScript only type-checks; Vite does the compiling. |

## Scripts

- `npm run dev` — start Vite's dev server; open the printed URL. Saves reload instantly.
- `npm run build` — type-check with `tsc`, then bundle into `dist/`.
- `npm test` — run `src/**/*.test.ts` with Node's built-in test runner. Node 25 runs `.ts` files directly by stripping the types, so no test library is needed.

## TypeScript in 5 lines

- TypeScript is JavaScript plus type annotations (`x: number`). The types are checked, then removed.
- `import { a } from './b.ts'` loads code from another file; `export` makes it loadable.
- `type State = { ... }` describes the shape of an object.
- `const` is a fixed binding, `let` can be reassigned.
- `!` after a value (`getContext('2d')!`) tells TypeScript "this is not null".

## CI

`.github/workflows/test.yml` runs `npm test` and `npm run build` on GitHub for every push. Results: the repo's **Actions** tab.

## Game logic: `src/game.ts`

Pure logic, no drawing and no browser APIs, so it is unit-tested with Node (`src/game.test.ts`).

- The field is `W × H` = 800 × 600 game units. The y-axis points **down** (canvas convention).
- `State` holds everything about a game in progress. `newGame()` makes one.
- `step(state)` advances the game by one fixed tick of `DT` = 1/120 s and **mutates** the state in place.
- The ball is a square, `2R` wide (`R` is its half-width). When its edge crosses the top or bottom wall, its `vy` flips sign (reflection).

### Paddles and bounces

- `Input` is `{ left, right }`, each `-1` (up), `0` (stay) or `1` (down). `step(state, input)` moves each paddle at `PADDLE_SPEED` and clamps it inside the walls. The paddle's real velocity `vy` is stored, so it is 0 when it is pressed against a wall.
- Paddle and ball are both boxes. **Hit test:** find the point of the paddle closest to the ball's center; if it is within `R` on both axes, the boxes overlap. A paddle only hits a ball moving toward it.
- **Bounce (the classic rule):** where the ball hits sets the angle. Center → straight back; edge → up to 60° (`bounceAngle`). Each hit multiplies the speed by 1.05, up to `MAX_SPEED`.
- **Spin:** 30% of the paddle's `vy` is added to the ball's `vy`. Swinging with the ball's direction speeds it up; against it slows it.

### Scoring and serve

- `score` is `[left, right]`. When the ball touches a side wall, the **other** side gets a point.
- After a point the ball waits at the center for `SERVE_DELAY` (1 s, counted by `serveIn`), then serves **toward the player who lost the point** (`serveDir`), at a random angle within ±30°.
- The first side to `WIN_SCORE` (11) sets `winner`; after that `step()` does nothing.
- `rand` is passed into `newGame()` and `step()` (default `Math.random`), so tests and RL training can use a fixed random sequence.

## Drawing and the game loop

- `src/render.ts` → `draw()` paints one frame on the canvas: black background, dashed center line, scores, paddles, and the square ball. Only black and white are used.
- `src/main.ts` runs the loop with `requestAnimationFrame` (the browser calls `frame()` once per screen refresh, 60 or 120 times a second).
  - **Fixed step:** real elapsed time goes into an accumulator `acc`. While `acc ≥ DT`, run one `step()`. So physics always ticks at 120 Hz, whatever the screen rate.
  - **Interpolation:** before each `step()`, `snapshot()` saves positions to `prev`. `draw()` blends `prev` and the current positions by `t = acc / DT` (how far we are into the next tick). Movement looks smooth even when screen refreshes and physics ticks do not line up.
  - Elapsed time is capped at 0.25 s, so a hidden tab does not run thousands of steps when it returns.
- **Font:** `@fontsource/press-start-2p` is an npm package with the font file. Vite bundles it into the app, so it works offline. The loop starts after `document.fonts.load()`, so the first frame already uses the font.

## Keyboard: `src/input.ts`

- `trackKeys()` keeps a set of keys **currently held**, updated on `keydown`/`keyup` (cleared when the window loses focus, so no key sticks). Paddles read this set every tick, so they move the instant a key goes down; the OS key-repeat delay plays no part.
- `readPaddles(keys, twoPlayer)` turns held keys into an `Input`:
  - 1 player: W/S **or** ↑/↓ move the left paddle.
  - 2 players: W/S move the left paddle, ↑/↓ the right.
- Keys are read by `e.code` (physical key), so it works on any keyboard layout.

## Screens: `src/screens.ts`

The app is always on one screen: `title`, `levels` (pick Easy/Medium/Hard), `play`, `paused` or `over`. A table `moves` lists, for each screen, which action leads to which screen; `next(screen, action)` looks it up. An action that does not apply (e.g. Esc on the title) leaves the screen unchanged.

```
title ──onePlayer──▶ levels ──pickLevel──▶ play ◀──escape/resume── paused
  │                    │                    │ escape ──────────────▶  │
  └──twoPlayers──▶ play│◀──escape── (back)  └─gameOver─▶ over         │
title ◀──menu── paused, over          over ──again──▶ play            │
```

## Menus: `index.html` + `src/style.css`

- The menus are normal HTML `<button>`s inside `#stage`, layered on top of the canvas (`.overlay` is `position: absolute` over it).
- **Which elements show:** `main.ts` writes the current screen to `<body data-screen="...">`. An element with `data-for="title levels"` is visible only on those screens; CSS fades it in/out (`opacity` + `visibility`, 0.3 s). `visibility: hidden` also stops Tab from reaching hidden buttons.
- **Symmetry:** each row is a flexbox centered on the stage, and every button has the same fixed width, so buttons sit at equal distances from the vertical center line.
- **Hover:** at rest a button is a white border with white text; on hover or keyboard focus its fill fades to white and its text to black (`transition: 0.2s`).
- **Clicks:** one listener on `#stage` reads the clicked button's `data-action` (e.g. `onePlayer`) and calls `go(action)`.

## `src/main.ts` — tying it together

- `go(action)` asks `next()` for the new screen. Entering `play` from anywhere but `paused` starts a new game. It then sets `body[data-screen]`.
- Esc calls `go('escape')`.
- The loop only runs physics on the `play` screen. On `title`/`levels` the canvas is cleared; on other screens the last game frame stays visible behind the overlay.
- When `state.winner` is set, `go('gameOver')`.

### Pause and game over

- `paused` and `over` each have an overlay `<section class="dim">`: a 75% black layer over the frozen game, a heading and two buttons (`RESUME`/`MENU`, `PLAY AGAIN`/`MENU`).
- **Leaving a game mid-way:** Esc → pause overlay → `MENU` returns to the title. Esc again (or `RESUME`) continues. Cmd+Q quits the app.
- On entering `over`, `go()` writes the result text (`YOU WIN` / `CPU WINS`) into `#result`.
- **2 players:** `go()` sets `twoPlayer` when `1 PLAYER` or `2 PLAYERS` is clicked. `readPaddles(keys, twoPlayer)` then splits the keys (W/S left, ↑/↓ right), and the result reads `PLAYER 1 WINS` / `PLAYER 2 WINS`.

## CPU opponent: `src/cpu.ts`

### Predicting the ball

`predictY(ball, x)` gives the ball's y when it reaches column `x`. Straight line first: `y + vy · (time to reach x)`. Wall bounces are then handled by "folding": the ball's center moves in the band `[R, H−R]`; a bounce is a mirror, so the position repeats every 2 band-widths. Take the straight-line y modulo 2 widths; if it lands in the second half, mirror it back.

### The CPU player

`cpuInput(cpu, state, side)` is called every tick and returns the paddle's input, like a key press but possibly fractional (e.g. `0.65` = down at 65% speed). `step()` multiplies it by `PADDLE_SPEED`.

1. **Notice:** when the ball turns toward the CPU (or away), it waits `delay` seconds (reaction time) and picks an `offset` = random aim error, scaled up with ball speed (fast balls are misjudged more), plus, on Hard, a deliberate off-center aim that sends the ball back at an angle.
2. **Target:** ball coming → `predictY()` of where it will arrive (Easy just follows the ball's current y) + `offset`. Ball leaving → the center.
3. **Move:** toward the target, never faster than the level's `speed`, and never past the target (no jitter).

The `Cpu` object stores this between ticks. `main.ts` makes a new one per game, with the level picked on the menu.

| Level  | Speed | Delay  | Aim error (at serve speed) | Predicts | Off-center aim |
|--------|-------|--------|-----------|----------|------|
| Easy   | 50%   | 0.30 s | ±50 px    | no       | — |
| Medium | 65%   | 0.15 s | ±34 px    | yes      | — |
| Hard   | 90%   | 0.05 s | ±18 px    | yes      | ±22 px |

The paddle is 80 px tall, so an error beyond about ±48 px misses.

## Sound: `src/sound.ts`

- `step()` returns a `Hit` — `'paddle'`, `'wall'`, `'point'` or `null` — saying what happened this tick. `main.ts` passes it to `play()`.
- `play()` makes a short square-wave beep with the Web Audio API (an oscillator through a fading volume node), so there are no audio files. Paddle: 440 Hz, wall: 220 Hz, point: 110 Hz and longer.
- Browsers only allow audio after a user action, so the `AudioContext` is created on the first beep, which always comes after a menu click.
- `M` toggles mute.

## Window scaling

- All game logic and layout use a fixed 800 × 600 stage. `fit()` in `main.ts` runs on load and on every window resize:
  - It scales the whole `#stage` (canvas + menus) by `k = min(window width / 800, window height / 600)` with a CSS `transform`, centered. The 4:3 shape is kept; the leftover space is black bars.
  - It sets the canvas's **pixel buffer** to the real screen pixels (`800 · k · devicePixelRatio` wide) and `ctx.setTransform()` maps game units onto it. Drawing code still uses 800 × 600 units, but Retina screens get full sharpness instead of an upscaled blur.

## Desktop app: `src-tauri/`

- Tauri turns the built page (`dist/`) into a macOS app. The app is a small Rust program that opens a native window and shows the page in macOS's own WebKit web view. The browser engine is not bundled, so the app is about 10 MB.
- `src-tauri/` was generated by `tauri init`. Only `tauri.conf.json` is edited by hand:
  - `productName` / window `title`: "Rally"; `identifier`: `dev.rally.game`.
  - Window: starts at 800 × 600, resizable, minimum 400 × 300, black background (no white flash at launch).
  - `csp`: the page may only load files from the app itself; no network.
  - `beforeDevCommand` / `beforeBuildCommand` run Vite first.
- Commands:
  - `npm run tauri dev` — the game in a native window with live reload.
  - `npm run tauri build` — the release app and installers in `src-tauri/target/release/bundle/`. The first build compiles Rust and takes a few minutes.
- The Rust files (`src/main.rs`, `src/lib.rs`, `Cargo.toml`) are Tauri's generated starter code and are not changed.
- **Icon:** `assets/icon.svg` is the source: "RALLY" in the menu font, white on a black rounded square. The letters are the font's 8×8 pixel glyphs drawn as white squares (×16), so the SVG needs no font file. `npx tauri icon assets/icon.svg` generates `src-tauri/icons/` (including `icon.icns` for macOS). Only the sizes `tauri.conf.json` lists are kept.
- **Packaging:** `bundle.targets` is `app` + `dmg`. `npm run tauri build` writes `src-tauri/target/release/bundle/dmg/Rally_<version>_aarch64.dmg` (about 3 MB). The `.dmg` holds `Rally.app` and an `Applications` shortcut to drag it onto.
- **Signing:** `signingIdentity: "-"` is an ad-hoc signature, which Apple Silicon needs for the app to run at all. It is not notarized, so on another Mac the first launch needs right-click → Open.
- **End of game:** `playJingle(won)` plays four notes in sequence (each beep is scheduled ahead with a delay): a rising C-E-G-C on a win, a slow falling G-E-C-G on a loss. It starts 0.3 s late, after the final point's beep. In 2-player mode there is always a winner at the keyboard, so it plays the victory jingle.

## Mouse control (1 player only)

- `trackMouse(stage)` converts the mouse's screen position to game units (using the stage's on-screen rectangle, so it works at any window size). Pressing a movement key sets it back to `null`, so **the device used last is in control**.
- Each tick in 1-player mode, if the mouse is active, `mouseAxis(mouseY, paddleY)` makes the left paddle chase the mouse: input up to `MOUSE_BOOST` = 3, i.e. 3× keyboard speed, and it stops exactly on the mouse.
- Faster paddle → more spin (`vy += paddleVy × 0.3`), so quick flicks give sharp, fast returns.
- In 2-player mode the mouse is ignored. The cursor is hidden on the play screen.
