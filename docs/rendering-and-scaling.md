# Rendering and scaling

This document explains how Rally draws the game, and how it fits the game to the window. The code is in `render.ts` and in `fit()` in `main.ts`.

## The canvas

A `<canvas>` element is an area of pixels. TypeScript draws on it with a 2D context (`ctx`). The canvas keeps no objects. Each frame paints the full picture again.

```mermaid
flowchart LR
    A["draw()"] --> B["1. Fill black"]
    B --> C["2. Center line:<br/>25 short rectangles"]
    C --> D["3. Scores:<br/>text, 48 px font"]
    D --> E["4. Two paddles:<br/>rectangles"]
    E --> F["5. Ball:<br/>a square"]
```

| Call | Effect |
|------|--------|
| `ctx.fillStyle = '#fff'` | Sets the paint color to white |
| `ctx.fillRect(x, y, w, h)` | Paints a filled rectangle |
| `ctx.font = '48px "Press Start 2P"'` | Sets the text font |
| `ctx.fillText('3', x, y)` | Paints text |
| `ctx.clearRect(0, 0, W, H)` | Makes the area empty |

Only two colors occur: black `#000` and white `#fff`.

## Positions with interpolation

`draw()` gets the current state, the previous snapshot and the value `t`. It puts each moving object between the two positions. See [Game loop](game-loop.md).

```ts
ctx.fillRect(lerp(prev.bx, now.bx, t) - R, lerp(prev.by, now.by, t) - R, 2 * R, 2 * R);
```

The state holds the ball center. A rectangle starts at its top-left corner. Thus the code subtracts `R` from x and from y.

## What each screen draws

| Screen | Canvas |
|--------|--------|
| `title`, `levels` | Empty (black) |
| `play` | The game, a new frame for each refresh |
| `paused`, `over` | The last game frame, below a dark layer |

## The font

The font "Press Start 2P" comes from the npm package `@fontsource/press-start-2p`. Vite copies the font file into the app. Thus the app does not need the internet.

The canvas cannot use a font before the font file loads. `main.ts` starts the loop only after the font loads:

```ts
document.fonts.load(`48px ${FONT}`).then(() => requestAnimationFrame(frame));
```

## Fit to the window

The game uses a fixed area of 800 x 600 units. The window can have any size. `fit()` runs at the start and after each change of the window size.

```mermaid
flowchart TB
    A["Window resize"] --> B["k = smallest of:<br/>window width / 800,<br/>window height / 600"]
    B --> C["CSS: scale the stage by k,<br/>put its center at the window center"]
    B --> D["Canvas buffer size =<br/>800 * k * devicePixelRatio by<br/>600 * k * devicePixelRatio"]
    D --> E["ctx.setTransform:<br/>1 game unit = buffer width / 800 pixels"]
```

### Scale and black bars

The smaller ratio sets `k`. Thus the stage always fits, and it keeps the 4:3 shape. The extra space is black.

```
Window 1400 x 700:  k = min(1.75, 1.17) = 1.17
┌──────────────────────────────────────────┐
│ black  ┌──────────────────────┐  black   │
│  bar   │  stage 933 x 700     │   bar    │
│        │  (800 x 600 * 1.17)  │          │
│        └──────────────────────┘          │
└──────────────────────────────────────────┘
```

The CSS scale applies to the canvas and to the menus together. Thus the menus stay at the correct positions above the game.

### Sharp pictures on Retina displays

A Retina display has 2 device pixels for each CSS pixel (`devicePixelRatio = 2`). A canvas with a buffer of 800 x 600 pixels would look blurred when it is scaled up.

```
Without the fix:   buffer 800 x 600   ──scale x2.3──▶  blurred
With the fix:      buffer 1866 x 1400 ──scale x1───▶   sharp
```

`fit()` makes the buffer equal to the real number of device pixels. Then `ctx.setTransform()` scales the drawing calls. The drawing code still uses game units (800 x 600). It does not know about the buffer size.

## The coordinate chain

```mermaid
flowchart LR
    A["Game units<br/>800 x 600"] -->|"ctx.setTransform"| B["Canvas buffer<br/>device pixels"]
    B -->|"CSS width 800px"| C["Stage<br/>800 x 600 CSS px"]
    C -->|"CSS scale(k)"| D["Window<br/>any size"]
```

The mouse uses the same chain in the opposite direction. See [Input](input.md).
