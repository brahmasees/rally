# Physics

This document explains the rules of movement in `game.ts`. The function `step()` applies all these rules in one physics step of 1/120 s.

## Constants

| Name | Value | Meaning |
|------|-------|---------|
| `W`, `H` | 800, 600 | Size of the field |
| `R` | 8 | Half the width of the square ball |
| `DT` | 1/120 s | Duration of one step |
| `PADDLE_W`, `PADDLE_H` | 12, 80 | Size of a paddle |
| `MARGIN` | 24 | Distance from the side wall to a paddle |
| `PADDLE_SPEED` | 480 units/s | Paddle speed with the keyboard |
| `BALL_SPEED` | 360 units/s | Ball speed at the serve |
| `MAX_SPEED` | 900 units/s | Maximum ball speed after a paddle hit |
| `MAX_ANGLE` | 60° | Maximum exit angle from a paddle |
| `SPIN` | 0.3 | Part of the paddle velocity that goes to the ball |
| `SPEEDUP` | 1.05 | Speed increase for each paddle hit |
| `SERVE_ANGLE` | 30° | Maximum angle of a serve |
| `SERVE_DELAY` | 1 s | Wait before a serve |
| `WIN_SCORE` | 11 | Points to win |

## One step

```mermaid
flowchart TB
    A["step(state, input)"] --> B{"winner?"}
    B -->|yes| Z["return null<br/>(game stopped)"]
    B -->|no| C["Move both paddles"]
    C --> D{"serveIn > 0?"}
    D -->|yes| E["serveIn -= DT<br/>if serveIn <= 0: serve()"] --> Y["return null"]
    D -->|no| F["Move the ball:<br/>x += vx * DT, y += vy * DT"]
    F --> G["Wall bounce?<br/>hit = 'wall'"]
    G --> H["Paddle hit?<br/>hit = 'paddle'"]
    H --> I{"Ball at a side wall?"}
    I -->|yes| J["point()<br/>return 'point'"]
    I -->|no| K["return hit"]
```

## Paddle movement

The input for a paddle is a number. `-1` is up at full speed, `0` is stop, `1` is down at full speed. Values between these numbers give a lower speed. The mouse and the CPU use such values. The mouse can also give values to `3`.

```
new y = old y + input * PADDLE_SPEED * DT
```

The paddle cannot go through a wall. The code limits `y` to the range from `PADDLE_H / 2` to `H - PADDLE_H / 2`. Then it keeps the real velocity:

```
vy = (new y - old y) / DT
```

Thus a paddle that pushes against a wall has `vy = 0`. This is important for the spin rule below.

## Wall bounce

When the ball touches the top wall or the bottom wall, its vertical velocity changes sign.

```
        top wall
  ──────────────────────
          ■
         ╱ ╲
        ╱   ╲     vy changes sign
       ╱     ╲    vx does not change
      ■       ■
```

The code also puts the ball back inside the field, so that the ball cannot stay in the wall.

## Paddle hit

### The hit test

The ball and the paddle are both rectangles. The test finds the point of the paddle that is nearest to the ball center. If this point is less than `R` from the center on both axes, the two rectangles touch.

```
    paddle         nearest point of the paddle
    ┌──┐          /
    │  │●────────■  ball center
    │  │  dx
    └──┘
    hit if |dx| <= R and |dy| <= R
```

A paddle hits only a ball that moves toward it. A ball that moves away cannot hit the paddle a second time.

### The bounce angle

The point of contact sets the exit angle. This is the rule of the classic arcade game. It lets the player aim.

```
            ┌──┐  ◀── edge:   exit angle 60° up
            │  │
            │  │  ◀── between: angle in proportion
  ball ──▶  │  │  ◀── center: exit angle 0° (straight)
            │  │
            │  │
            └──┘  ◀── edge:   exit angle 60° down
```

```
offset = (ball y - paddle y) / (PADDLE_H / 2)     limited to -1 ... 1
angle  = offset * 60°
```

### Speed and spin

```mermaid
flowchart LR
    A["Ball hits paddle"] --> B["speed = old speed * 1.05<br/>(maximum 900)"]
    B --> C["angle = offset * 60°"]
    C --> D["vx = speed * cos(angle), away from the paddle<br/>vy = speed * sin(angle)"]
    D --> E["vy += paddle vy * 0.3<br/>(spin)"]
    E --> F["Put the ball in front of the paddle"]
```

The spin rule adds 30% of the paddle velocity to the ball.

| Paddle movement at the hit | Effect on the ball |
|----------------------------|--------------------|
| Stopped | Only the bounce angle applies |
| Same direction as the ball | The ball gets faster and steeper |
| Opposite direction | The ball gets slower and flatter |

A fast paddle gives more spin. A mouse flick can move the paddle at 3 times the keyboard speed. See [Input](input.md).

## Score and serve

```mermaid
sequenceDiagram
    participant B as Ball
    participant G as step()
    B->>G: touches the right wall
    G->>G: score[left] += 1
    alt score = 11
        G->>G: winner = left
    end
    G->>B: move to center, stop
    G->>G: serveIn = 1 s, serveDir = right
    Note over G: 1 s of steps later
    G->>B: serve(): speed 360,<br/>random angle -30° to +30°,<br/>toward the right
```

- When the ball touches the left wall, the right side gets the point. When it touches the right wall, the left side gets the point.
- The serve goes toward the player who lost the point.
- The first serve of a game goes to a random side.
- When `winner` is set, `step()` does nothing.

## Why the ball cannot pass through a paddle

The horizontal speed `vx` is never more than 900 units/s, because spin changes only `vy`. Thus the ball moves a maximum of 7.5 units along x in one step. The paddle is 12 units wide, and the hit test adds `R` = 8 on each side. Thus the ball always touches the paddle in at least one step. The code does not need sub-steps.

## Random numbers

`newGame()` and `step()` get the random function `rand` as a parameter. The default is `Math.random`. The tests give a fixed function, for example `() => 0.5`. Then each test run gives the same serve angle.
