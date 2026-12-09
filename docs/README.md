# Rally technical documentation

Rally is a retro two-paddle ball game for macOS. These documents explain how the code works, from the first key press to the `.dmg` file.

## Reading order

Read the documents in this order. Each document uses terms from the documents before it.

```mermaid
flowchart LR
    A["1. TypeScript primer"] --> B["2. Architecture"]
    B --> C["3. Game loop"]
    C --> D["4. Physics"]
    D --> E["5. Input"]
    E --> F["6. CPU opponent"]
    F --> G["7. Screens and menus"]
    G --> H["8. Rendering and scaling"]
    H --> I["9. Sound"]
    I --> J["10. Testing"]
    J --> K["11. Build and release"]
```

| No. | Document | Subject |
|----|----------|---------|
| 1 | [TypeScript primer](typescript-primer.md) | The TypeScript syntax that this codebase uses, with examples from the code |
| 2 | [Architecture](architecture.md) | The files, the modules and how data moves between them |
| 3 | [Game loop](game-loop.md) | Fixed physics steps, the accumulator and interpolation |
| 4 | [Physics](physics.md) | Ball movement, walls, paddle hits, bounce angle, spin, score and serve |
| 5 | [Input](input.md) | Keyboard and mouse control of the paddles |
| 6 | [CPU opponent](cpu-opponent.md) | Ball prediction, the CPU controller and the difficulty levels |
| 7 | [Screens and menus](screens-and-menus.md) | The screen state machine, the HTML menus and keyboard navigation |
| 8 | [Rendering and scaling](rendering-and-scaling.md) | Canvas drawing and the fit to the window |
| 9 | [Sound](sound.md) | Sound effects made with the Web Audio API |
| 10 | [Testing](testing.md) | Unit tests with the Node.js test runner |
| 11 | [Build and release](build-and-release.md) | Vite, Tauri, the `.dmg` file and CI |
| | [Decisions](decisions.md) | The log of all design decisions, with the reasons |

## Quick start

```sh
npm install          # get the dependencies
npm run dev          # start the game in a browser, with live reload
npm test             # run the unit tests
npm run tauri build  # make Rally.app and the .dmg file
```
