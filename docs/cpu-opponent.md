# CPU opponent

This document explains the computer player in `cpu.ts`. The CPU uses rules, not a neural network. A learned opponent will come later (step 8 of the plan).

## Overview

In each physics step, `cpuInput()` gives an input for the right paddle, as a key press does. The input can have any value between `-speed` and `speed` of the level.

```mermaid
flowchart TB
    A["cpuInput(cpu, state, side)"] --> B{"Did the ball change direction<br/>(toward or away from the CPU)?"}
    B -->|yes| C["Start the reaction delay.<br/>Choose a new aim offset."]
    B -->|no| D{"Reaction delay finished?"}
    C --> D
    D -->|no| E["Keep the old target"]
    D -->|yes| F{"Ball comes toward the CPU?"}
    F -->|no| G["target = center of the field"]
    F -->|yes| H["target = predicted arrival y + offset<br/>(Easy: ball y + offset)"]
    E --> I["Move toward the target.<br/>Speed limit of the level.<br/>Do not move past the target."]
    G --> I
    H --> I
```

## Ball prediction

`predictY(ball, x)` calculates the y position of the ball when it gets to column `x`.

### Step 1: a straight line

```
time to x     = (x - ball x) / vx
straight y    = ball y + vy * time to x
```

### Step 2: fold at the walls

The center of the ball moves between `R` and `H - R`. A wall bounce is a mirror. Thus the path repeats each 2 heights. The code folds the straight line back into the field:

```
                         straight line (no walls)
                        ╱
                       ╱
  ════════════════════╳═══════════  top wall: mirror
                     ╱ ╲
                    ╱   ╲  real path
                   ╱     ╲
  ball ■ ─ ─ ─ ─ ─╱       ■ arrival
```

```
span = H - 2R                         height of the band
p    = (straight y - R) mod (2 * span)
if p <= span:  arrival = R + p        (even number of bounces)
else:          arrival = R + 2*span - p   (odd number of bounces)
```

This calculation is exact for any number of bounces. It does not need a loop.

## The difficulty levels

| Level | Speed | Reaction delay | Aim error at serve speed | Predicts | Off-center aim |
|-------|:---:|:---:|:---:|:---:|:---:|
| Easy | 50% | 0.30 s | ±50 | no | none |
| Medium | 65% | 0.15 s | ±34 | yes | none |
| Hard | 90% | 0.05 s | ±18 | yes | ±22 |

- **Speed**: maximum paddle speed, as a part of the keyboard speed.
- **Reaction delay**: time before the CPU responds to a change of direction.
- **Aim error**: a random offset of the target. It gets larger when the ball is faster (see below).
- **Predicts**: Easy follows the present y of the ball. Medium and Hard go to the predicted arrival point.
- **Off-center aim**: Hard hits the ball away from the paddle center on purpose. This gives angled returns (see [Physics](physics.md)).

### The aim error and the ball speed

```
offset = random(-1 ... 1) * error * (ball speed / 360)
       + random(-1 ... 1) * aim
```

The paddle is 80 high, so its half height is 40. With the ball half width of 8, an offset of more than approximately 48 is a miss. At the serve speed, Medium has a maximum error of 34. Thus it does not miss slow balls. At 900 units/s, the error is 2.5 times larger. Then a miss is possible.

```mermaid
xychart-beta
    title "Maximum aim error of each level"
    x-axis "Ball speed (units/s)" [360, 540, 720, 900]
    y-axis "Maximum error (units)" 0 --> 130
    line "Easy" [50, 75, 100, 125]
    line "Medium" [34, 51, 68, 85]
    line "Hard (error + aim)" [40, 49, 58, 67]
```

A miss occurs when the error is more than 48 (paddle half height plus ball half width).

## How the values were found

The first values made Medium and Hard perfect. A game between them did not end. A simulation found the final values. It played 30 games for each pair of levels:

| Match | Points won by the first CPU | Result |
|-------|:---:|--------|
| Easy vs Easy | 50% | Even |
| Medium vs Easy | 95% | Medium is clearly better |
| Hard vs Medium | 87% | Hard is clearly better |
| Medium vs Medium | 45% | Even |
| Hard vs Hard | 57% | Even, and each game ends |

## The Cpu object

The CPU must keep some data between steps:

```ts
type Cpu = { level; coming; wait; offset; target };
```

| Property | Meaning |
|----------|---------|
| `level` | `'easy'`, `'medium'` or `'hard'` |
| `coming` | The ball moved toward the CPU in the last step |
| `wait` | Time that is left in the reaction delay |
| `offset` | The aim offset for this approach of the ball |
| `target` | The y position that the paddle moves to |

`main.ts` makes a new `Cpu` with `newCpu(level)` at the start of each game.
