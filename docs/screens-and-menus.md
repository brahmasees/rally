# Screens and menus

This document explains how the app goes from one screen to another, and how the menus work. The code is in `screens.ts`, `menu.ts`, `main.ts`, `index.html` and `style.css`.

## The screens

The app always shows one of five screens.

| Screen | Shows |
|--------|-------|
| `title` | RALLY, 1 PLAYER, 2 PLAYERS |
| `levels` | RALLY, EASY, MEDIUM, HARD, ESC BACK |
| `play` | The game |
| `paused` | The stopped game, PAUSED, RESUME, MENU |
| `over` | The stopped game, the result, PLAY AGAIN, MENU |

## The state machine

An action moves the app from one screen to another. A button or the Esc key makes the action.

```mermaid
stateDiagram-v2
    [*] --> title
    title --> levels: onePlayer
    title --> play: twoPlayers
    levels --> play: pickLevel
    levels --> title: escape
    play --> paused: escape
    play --> over: gameOver
    paused --> play: escape or resume
    paused --> title: menu
    over --> play: again
    over --> title: menu
```

`screens.ts` keeps this diagram as a table:

```ts
const moves = {
  title:  { onePlayer: 'levels', twoPlayers: 'play' },
  levels: { pickLevel: 'play', escape: 'title' },
  play:   { escape: 'paused', gameOver: 'over' },
  paused: { escape: 'play', resume: 'play', menu: 'title' },
  over:   { again: 'play', menu: 'title' },
};
```

`next(screen, action)` finds the new screen in the table. If the table has no entry, the screen does not change. For example, Esc on the title screen does nothing.

## The go() function

`go(action)` in `main.ts` does the screen change and the work that goes with it.

```mermaid
flowchart TB
    A["go(action)"] --> B["to = next(screen, action)"]
    B --> C{"action is onePlayer<br/>or twoPlayers?"}
    C -->|yes| D["Set twoPlayer"]
    C -->|no| E{"to = play, and the<br/>old screen is not paused?"}
    D --> E
    E -->|yes| F["New game, new CPU"]
    E -->|no| G{"to = over?"}
    F --> G
    G -->|yes| H["Write the result text.<br/>Play the win or loss tune."]
    G -->|no| I["screen = to<br/>body data-screen = to"]
    H --> I
    I --> J{"screen = play?"}
    J -->|yes| K["Remove the focus from all buttons"]
    J -->|no| L["Focus the first button"]
```

A change from `paused` to `play` does not start a new game. This is how RESUME continues the same game.

## Menus in HTML

The menus are HTML buttons in a layer above the canvas. The canvas shows only the game.

```
#stage (800 x 600)
├── canvas#game              the game field
├── section [title levels]   RALLY and the menu buttons
│   └── div.swap
│       ├── div.row [title]       1 PLAYER, 2 PLAYERS
│       └── div.col [levels]      EASY, MEDIUM, HARD, ESC BACK
├── section.dim [paused]     PAUSED, RESUME, MENU
└── section.dim [over]       result, PLAY AGAIN, MENU
```

The text in brackets is the `data-for` attribute. It lists the screens on which the element shows.

### Show and hide with CSS

`go()` writes the screen name into the `body` element:

```html
<body data-screen="levels">
```

CSS then shows the elements that have this screen in their `data-for` list:

```css
[data-for] { opacity: 0; visibility: hidden; }
body[data-screen="levels"] [data-for~="levels"] { opacity: 1; visibility: visible; }
```

The selector `~=` means "the list contains this word".

```mermaid
flowchart LR
    A["go('pickLevel')"] --> B["body data-screen = 'play'"]
    B --> C["CSS: elements with 'levels'<br/>fade out (0.3 s)"]
    B --> D["CSS: no element has 'play'.<br/>Only the canvas shows."]
```

### The fade

| Property | When shown | When hidden |
|----------|------------|-------------|
| `opacity` | Fades in, 0.3 s | Fades out, 0.3 s |
| `visibility` | Changes at once | Changes after 0.3 s |

`visibility: hidden` stops a click or a Tab on a hidden button. When an element shows, `visibility` must change at once. If it does not, the first button cannot get the focus.

### The 1 PLAYER and level rows in the same place

The `.swap` element is a grid with one cell. The title row and the level column both go into this cell. Thus one row fades out and the other fades in at the same position.

### Symmetry

Each row is a flexbox with `justify-content: center`. All buttons have the same width (220 units). Thus the buttons have equal distances from the vertical center line.

```
        |<-- 220 -->|  40  |<-- 220 -->|
        [ 1 PLAYER  ]      [ 2 PLAYERS ]
                       ▲
                  center line
```

## Keyboard navigation

The selected button is the button with the browser focus. CSS gives the focused button a white fill and black text.

| Key | Effect |
|-----|--------|
| Left arrow, up arrow, A, W | Select the previous button |
| Right arrow, down arrow, D, S | Select the next button |
| Enter or Space | Push the selected button |
| Esc | Go back or pause |

```mermaid
flowchart LR
    A["Screen opens"] --> B["focusFirst():<br/>select the left button"]
    B --> C{"Key or mouse?"}
    C -->|"arrow, A, D, W, S"| D["moveFocus():<br/>next or previous button,<br/>wraps at the end.<br/>playTick()"]
    C -->|"mouse over a different button"| E["focus that button.<br/>playTick()"]
    C -->|"Enter or Space"| F["browser clicks the button"]
    D --> C
    E --> C
    F --> G["click listener:<br/>playClick(), go(action)"]
```

### One highlight only

The CSS has no `:hover` style. When the mouse goes over a button, `main.ts` gives that button the focus. Thus the mouse and the keyboard move the same highlight, and only one button is white.

### The navigation tick

When the highlight moves to a different button, `playTick()` plays a soft, low tick. The arrow keys, A, D, W, S and the mouse all cause the tick. The tick does not play when a screen opens and selects its first button, and it does not play when the mouse goes over the button that is already selected.

### Which buttons belong to a screen

`menu.ts` finds the buttons of a screen. For each button, it finds the nearest parent with `data-for`. If that list contains the screen, the button belongs to the screen. The buttons stay in page order, so "next" means "to the right".

## Pause and exit from a game

```mermaid
sequenceDiagram
    participant U as User
    participant A as App
    U->>A: Esc during play
    A->>A: screen = paused, physics stops
    alt RESUME or Esc
        U->>A: continue
        A->>A: screen = play, same game
    else MENU
        U->>A: go to the title
        A->>A: screen = title
    end
```

Cmd+Q closes the app on all screens. macOS supplies this.

## The click sound

The click sound must start when the button goes down. The mouse `click` event occurs only when the mouse button comes up. Thus the code uses two listeners:

```mermaid
flowchart TB
    A["Mouse button goes down on a button"] --> B["pointerdown listener:<br/>playClick()"]
    C["Mouse button comes up"] --> D["click event, detail = 1"]
    E["Enter or Space"] --> F["click event, detail = 0"]
    D --> G{"detail = 0?"}
    F --> G
    G -->|"yes (keyboard)"| H["playClick()"]
    G -->|"no (mouse, sound already played)"| I["no sound"]
    H --> J["go(action)"]
    I --> J
```

The `detail` property of a click event counts the mouse clicks. A click from the keyboard has `detail = 0`. Thus each push makes one sound, on all screens.
