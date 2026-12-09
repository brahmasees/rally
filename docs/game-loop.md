# Game loop

This document explains how `main.ts` moves the game forward in time. The code is in the `frame()` function.

## Two clocks

Two clocks control the game. They do not run at the same rate.

| Clock | Rate | Controlled by | Job |
|-------|------|---------------|-----|
| Screen refresh | 60 Hz or 120 Hz | The display | Show a new picture |
| Physics step | 120 Hz, always | `DT = 1/120` in `game.ts` | Move the ball and the paddles |

The physics rate must not change. If it changes, the game is faster on a fast display, and the tests and the RL training get different results.

## requestAnimationFrame

`requestAnimationFrame(frame)` tells the browser: "Call `frame()` before the next screen refresh." At the end, `frame()` makes the same request again. This makes a loop that runs one time for each refresh.

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as frame()
    B->>F: refresh 1 (time = now)
    F->>F: physics steps, then draw
    F->>B: requestAnimationFrame(frame)
    B->>F: refresh 2
    F->>F: physics steps, then draw
    F->>B: requestAnimationFrame(frame)
```

## The accumulator

The accumulator `acc` holds the time that the physics must still process.

```mermaid
flowchart TB
    A["frame(now)"] --> B["acc += time since the last frame<br/>(maximum 0.25 s)"]
    B --> C{"screen is 'play'?"}
    C -->|no| D["acc = 0"]
    C -->|yes| E{"acc >= DT?"}
    D --> E
    E -->|yes| F["prev = snapshot(state)<br/>step(state, input)<br/>acc -= DT"]
    F --> E
    E -->|no| G["draw(state, prev, acc / DT)"]
    G --> H["requestAnimationFrame(frame)"]
```

Example on a 60 Hz display. One frame is 16.7 ms. One step is 8.3 ms.

```
time (ms)  0        8.3      16.7     25       33.3
steps      |--------|--------|--------|--------|
frames     |-----------------|-----------------|
           frame 1           frame 2           frame 3
           2 steps           2 steps
```

Example on a display with an irregular frame time:

```
frame time   acc before   steps   acc after
14 ms        14 ms        1       5.7 ms
19 ms        24.7 ms      2       8.0 ms
16 ms        24.0 ms      2       7.4 ms
```

The step count changes from frame to frame. The physics time stays exact.

### The 0.25 s limit

When the window is hidden, the browser stops the calls to `frame()`. When the window shows again, the time gap can be many seconds. Without a limit, the loop would do thousands of steps at one time. The limit of 0.25 s prevents this.

### Pause

On all screens except `play`, the loop sets `acc` to 0. Thus no steps occur, and the game stops.

## Interpolation

The last step does not occur at the time of the refresh. Usually, part of a step is still in `acc`. If the loop shows only the last state, the ball sometimes moves 2 steps between pictures and sometimes 1 step. The eye sees this as stutter.

Interpolation shows the ball between the last two states.

```
prev state          current state
    ■ ─ ─ ─ ─ ─ ─ ─ ─ ─ ▶ ■
              ■
          drawn here
       t = acc / DT = 0.4
```

1. Before each step, `snapshot()` keeps the positions in `prev`.
2. After the steps, `t = acc / DT` is the part of the next step that is complete. `t` is between 0 and 1.
3. `draw()` puts each object at `prev + (current - prev) * t`.

The function `lerp()` in `render.ts` does this calculation. ("Lerp" means "linear interpolation".)

### The jump at a serve

After a point, the ball moves to the center in one step. Interpolation would draw the ball at points on the line between the wall and the center. `lerp()` does not interpolate a jump of more than 50 units. It shows the new position directly.

## The full frame

```mermaid
sequenceDiagram
    participant M as frame()
    participant I as input.ts / cpu.ts
    participant G as game.ts
    participant S as sound.ts
    participant R as render.ts
    loop while acc >= DT
        M->>G: snapshot(state) into prev
        M->>I: readPaddles(), mouseAxis(), cpuInput()
        I-->>M: Input
        M->>G: step(state, input)
        G-->>M: Hit
        M->>S: play(hit)
    end
    M->>M: if state.winner, go('gameOver')
    M->>R: draw(ctx, state, prev, acc / DT)
```
