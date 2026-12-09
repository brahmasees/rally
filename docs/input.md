# Input

This document explains how keys and mouse movement become paddle movement. The code is in `input.ts`.

## The Input object

Each physics step gets one `Input` object:

```ts
type Input = { left: number; right: number };
```

Each value is a paddle speed as a multiple of the keyboard speed. A negative value moves the paddle up.

```
 -3 ────── -1 ────── 0 ────── 1 ────── 3
 mouse     key up   stop    key down   mouse
 flick up                              flick down
```

## Sources of input

```mermaid
flowchart LR
    subgraph ONE["1 player"]
        K1["W/S or arrows"] --> L1["left paddle"]
        M1["Mouse"] --> L1
        C1["cpuInput()"] --> R1["right paddle"]
    end
    subgraph TWO["2 players"]
        K2["W/S"] --> L2["left paddle"]
        A2["Arrow keys"] --> R2["right paddle"]
    end
```

The 2-player mode does not use the mouse.

## Keyboard

### Held keys

`trackKeys()` keeps a set of the keys that are down at this time.

```mermaid
sequenceDiagram
    participant U as User
    participant S as keys (Set)
    participant P as Physics step
    U->>S: keydown KeyW: add 'KeyW'
    P->>S: has 'KeyW'? yes: move up
    P->>S: has 'KeyW'? yes: move up
    U->>S: keyup KeyW: delete 'KeyW'
    P->>S: has 'KeyW'? no: stop
```

The physics reads the set in each step. Thus the paddle moves at once when a key goes down. The key repeat of macOS has no effect.

When the window loses focus, the set is cleared. Without this, a key that goes up outside the window would stay "down".

The code uses `e.code`, for example `'KeyW'`. This is the physical key, not the letter. Thus the controls stay at the same place on all keyboard layouts.

### readPaddles

```ts
const axis = (keys, up, down) => +keys.has(down) - +keys.has(up);
```

| Up key | Down key | Result |
|:---:|:---:|:---:|
| no | no | 0 |
| yes | no | -1 |
| no | yes | 1 |
| yes | yes | 0 |

In 1-player mode, the letters and the arrows both move the left paddle. `Math.sign(letters + arrows)` keeps the result between -1 and 1.

## Mouse

### Mouse position in game units

The stage can have any size on the screen. `trackMouse()` changes the screen position of the mouse into game units:

```
game y = (mouse y on screen - top of stage) / height of stage * 600
```

### The device used last controls the paddle

```mermaid
stateDiagram-v2
    [*] --> Keyboard
    Keyboard --> Mouse: mouse moves
    Mouse --> Keyboard: W, S, up or down key pushed
    Mouse --> Mouse: mouse moves
```

When a movement key goes down, `mouse.y` becomes `null`. Then the keyboard controls the paddle again.

### Normal speed, faster on a flick

The paddle moves to the mouse position. The speed limit (`boost`) follows the speed of the mouse.

```mermaid
flowchart TB
    A["Each physics step"] --> B["flick = mouse movement since the last step,<br/>in keyboard-speed units"]
    B --> C["boost = largest of:<br/>1, flick, old boost * 0.95"]
    C --> D["boost = smallest of: boost, 3"]
    D --> E["input = distance to the mouse,<br/>limited to -boost ... boost"]
```

| Mouse behavior | boost | Paddle behavior |
|----------------|:---:|-----------------|
| Still, paddle far away | 1 | Moves to the mouse at keyboard speed |
| Slow movement | 1 | Follows the mouse at the mouse speed |
| Fast flick | 1 to 3 | Follows the flick, up to 3 times keyboard speed |
| Flick stops | decreases | Goes back to 1 in approximately 0.2 s |

The browser sends mouse events at 60 Hz or 120 Hz. The physics runs at 120 Hz. Thus some steps get no mouse movement. The slow decrease (`* 0.95` in each step) keeps the boost between two events.

One keyboard-speed unit is 4 game units in one step (480 units/s * 1/120 s). A mouse movement of 30 units in one step is a flick of 7.5. The cap makes it 3.

Near the mouse, the input is the exact distance. Thus the paddle stops on the mouse position and does not move past it.

### Example: one flick

```
step   mouse y   flick   boost   paddle speed limit
1      300       0       1.0     stopped
2      330       7.5     3.0     3x (capped)
3      330       0       2.85    catching up
4      330       0       2.71    catching up
...
23     330       0       1.0     back to normal
```

## The cursor

During play, CSS hides the cursor:

```css
body[data-screen="play"] { cursor: none; }
```
