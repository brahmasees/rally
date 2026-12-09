# Architecture

This document shows the parts of Rally and how they connect.

## The three layers

Rally is a web page. A native macOS window shows the page.

```mermaid
flowchart TB
    subgraph APP["Rally.app (Tauri)"]
        subgraph WV["macOS WebKit view"]
            subgraph PAGE["Web page (index.html)"]
                CANVAS["canvas<br/>the game field"]
                HTML["HTML buttons<br/>the menus"]
            end
        end
        RUST["Small Rust program<br/>opens the window"]
    end
    RUST --> WV
```

| Layer | Technology | Job |
|-------|------------|-----|
| Page | HTML, CSS, TypeScript | Holds all the game code |
| Web view | WebKit (part of macOS) | Runs the page |
| App | Tauri (Rust) | Makes the window, the `.app` and the `.dmg` |

## Modules

Each box is one file in `src/`. An arrow means "imports from".

```mermaid
flowchart TB
    MAIN["main.ts<br/>starts everything, game loop"]
    GAME["game.ts<br/>physics and rules"]
    CPU["cpu.ts<br/>CPU opponent"]
    INPUT["input.ts<br/>keyboard and mouse"]
    SCREENS["screens.ts<br/>screen state machine"]
    MENU["menu.ts<br/>keyboard focus in menus"]
    RENDER["render.ts<br/>canvas drawing"]
    SOUND["sound.ts<br/>sound effects"]

    MAIN --> GAME
    MAIN --> CPU
    MAIN --> INPUT
    MAIN --> SCREENS
    MAIN --> MENU
    MAIN --> RENDER
    MAIN --> SOUND
    CPU --> GAME
    INPUT --> GAME
    RENDER --> GAME
    SOUND --> GAME
    MENU --> SCREENS
```

`game.ts` is at the center. It does not import from other modules, and it does not use the browser. Thus the tests and the RL training can run it without a browser.

## Files

| File | Contents | Uses the browser |
|------|----------|:---:|
| `index.html` | The page: the canvas and the menu buttons | yes |
| `src/style.css` | Colors, font, button style, fade of the menus | yes |
| `src/main.ts` | Starts the game, runs the game loop, connects the modules | yes |
| `src/game.ts` | The state of a game and the `step()` function | no |
| `src/cpu.ts` | The CPU opponent | no |
| `src/screens.ts` | The table of screen changes | no |
| `src/input.ts` | Keyboard and mouse to paddle input | partly |
| `src/menu.ts` | Keyboard focus in the menus | yes |
| `src/render.ts` | Draws one frame on the canvas | yes |
| `src/sound.ts` | Plays the sounds | yes |
| `src/*.test.ts` | Unit tests | no |
| `src-tauri/` | The Tauri app settings, icons and Rust starter code | no |
| `assets/icon.svg` | The source image of the app icon | no |

## Data flow in one frame

The browser calls `frame()` in `main.ts` one time for each screen refresh.

```mermaid
flowchart LR
    K["Held keys"] --> RI["readPaddles()"]
    MS["Mouse position"] --> MA["mouseAxis()"]
    RI --> IN["Input<br/>left, right"]
    MA --> IN
    ST1["State"] --> CI["cpuInput()"]
    CI --> IN
    IN --> STEP["step()"]
    ST1 --> STEP
    STEP --> ST2["New State"]
    STEP --> HIT["Hit<br/>paddle, wall, point"]
    HIT --> PLAY["play()<br/>sound"]
    ST2 --> DRAW["draw()<br/>canvas"]
```

1. The input functions change keys and mouse movement into an `Input`.
2. `step()` uses the `Input` to change the `State`.
3. `step()` also returns a `Hit`. `play()` changes the `Hit` into a sound.
4. `draw()` shows the `State` on the canvas.

## The state of a game

All the data of one game is in one `State` object.

```mermaid
classDiagram
    class State {
        ball: Ball
        left: Paddle
        right: Paddle
        score: [left, right]
        serveIn: seconds to the serve
        serveDir: -1 or 1
        winner: -1, 1 or null
    }
    class Ball {
        x, y: position
        vx, vy: velocity
    }
    class Paddle {
        y: center position
        vy: velocity
    }
    State --> Ball
    State --> Paddle
```

## Coordinates

The game uses a fixed field of 800 x 600 units. The window size does not change these units.

```
(0,0) ───────────────── x ─────────────────▶ (800,0)
  │   ┌─┐                  ┊                  ┌─┐
  │   │ │ left paddle      ┊     right paddle │ │
  y   │ │ x = 24           ┊         x = 764  │ │
  │   └─┘                  ┊                  └─┘
  ▼                        ┊  ■ ball
(0,600)                center line                (800,600)
```

The y-axis points down. This is the convention of the canvas. Thus "up" is a negative y velocity.
