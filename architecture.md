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
- The ball is a circle of radius `R`. When its edge crosses the top or bottom wall, its `vy` flips sign (reflection).
