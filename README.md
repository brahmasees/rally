<div align="center">

<h1>R A L L Y</h1>

<p><b>A retro two-paddle ball game for macOS,<br>with a CPU opponent at three levels and local two-player.</b></p>

<p>
  <a href="https://github.com/brahmasees/rally/actions/workflows/test.yml"><img src="https://github.com/brahmasees/rally/actions/workflows/test.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/macOS-Apple%20Silicon-000?logo=apple&logoColor=white" alt="macOS">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Tauri-24C8D8?logo=tauri&logoColor=white" alt="Tauri">
  <img src="https://img.shields.io/badge/license-MIT-lightgrey" alt="MIT license">
</p>

<a href="https://github.com/brahmasees/rally/releases/latest"><img src="https://img.shields.io/badge/Download%20for%20Mac-.dmg-000?style=for-the-badge&logo=apple&logoColor=white" alt="Download for Mac"></a>

<br><br>

<img src="media/demo.gif" width="440" alt="A rally against the Hard CPU">

<p>
  <a href="#how-to-play">How to play</a> ·
  <a href="#the-cpu-opponent">The CPU</a> ·
  <a href="#physics">Physics</a> ·
  <a href="#build-the-macos-app">Build</a> ·
  <a href="docs/README.md">Docs</a>
</p>

</div>

<br>

## Download

Get the `.dmg` from the [latest release](https://github.com/brahmasees/rally/releases/latest) (macOS, Apple Silicon). The app is not signed, so on first launch right-click it and choose **Open**.

## How to play

First to 11 points wins. Pick **1 PLAYER** to play the CPU (Easy, Medium or Hard), or **2 PLAYERS** to share the keyboard.

| Key            | 1 player                        | 2 players          |
| -------------- | ------------------------------- | ------------------ |
| W / S          | Move your paddle                | Move left paddle   |
| ↑ / ↓          | Move your paddle                | Move right paddle  |
| Mouse          | Move your paddle (flick for up to 3× speed) | Off      |
| Esc            | Pause, then resume or go to menu | Same              |
| M              | Mute                            | Same               |

Menus work with the mouse or the keyboard: arrows or WASD move the highlight, Enter or Space presses it.

## Run it

```sh
npm install
npm run dev
```

## The CPU opponent

The CPU (`src/cpu.ts`) predicts where the ball will cross its side by folding the ball's path at the top and bottom walls, then moves toward that point. Easy skips the prediction and just follows the ball. Each level changes how well it plays:

| Level  | Speed | Reaction delay | Aim error | Predicts | Aims off-center |
| ------ | ----- | -------------- | --------- | -------- | --------------- |
| Easy   | 50%   | 0.30 s         | ±50 px    | no       | no              |
| Medium | 65%   | 0.15 s         | ±34 px    | yes      | no              |
| Hard   | 90%   | 0.05 s         | ±18 px    | yes      | yes             |

The aim error grows with ball speed, so long rallies get harder for the CPU too. The values were tuned by playing the levels against each other in simulation: Medium wins 95% of points against Easy, and Hard wins 87% against Medium.

## Physics

The rules follow the classic arcade game:

- The ball reflects off the top and bottom walls. It scores when it passes a side.
- Where the ball hits the paddle sets the bounce angle, up to 60° at the edge.
- A moving paddle adds spin: 30% of its speed goes into the ball.
- Each hit speeds the ball up by 5%, up to a cap.
- After a point, the ball serves toward the player who lost it.

Physics runs at a fixed 120 steps per second and the renderer blends between steps, so motion is smooth on 60 Hz and 120 Hz screens alike.

## How the code is laid out

```
src/game.ts      rules and physics: pure functions, no screen or input
src/cpu.ts       ball prediction and the three CPU levels
src/input.ts     held keys and mouse to paddle direction
src/screens.ts   menu state machine (title, levels, play, paused, over)
src/menu.ts      keyboard focus for the HTML buttons
src/render.ts    draws a frame on the canvas
src/sound.ts     square-wave beeps and jingles from Web Audio, no audio files
src/main.ts      wires the loop, input, CPU, sound and screens together
src-tauri/       the macOS app shell
docs/            technical docs with diagrams, for readers new to TypeScript
```

The game core never touches the screen, keyboard or sound; everything else reads its state and calls `step(state, input)`.

```sh
npm test         # unit tests
npm run build    # type check and build
```

## Build the macOS app

Requires [Rust](https://rustup.rs).

```sh
CI=true npm run tauri build
```

The `.dmg` lands in `src-tauri/target/release/bundle/dmg/`. `CI=true` skips the step that styles the DMG window, which can stall. The app is not signed, so on first launch right-click it and choose **Open**.

## Documentation

[docs/](docs/README.md) explains the whole codebase with flowcharts: the game loop, physics, input, the CPU, menus, rendering, sound, testing and the build, plus a log of every design decision.

## License

MIT. Font: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) by CodeMan38, SIL Open Font License.
