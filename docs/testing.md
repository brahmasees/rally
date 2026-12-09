# Testing

This document explains the unit tests of Rally and how to run them.

## Run the tests

```sh
npm test
```

This command runs `node --test 'src/**/*.test.ts'`. Node.js finds all test files and runs them. Node.js 25 removes the TypeScript types itself, so no test library is necessary.

## What the tests cover

```mermaid
flowchart LR
    subgraph TESTS["Test files"]
        GT["game.test.ts"]
        CT["cpu.test.ts"]
        IT["input.test.ts"]
        ST["screens.test.ts"]
    end
    subgraph CODE["Code under test"]
        G["game.ts<br/>physics and rules"]
        C["cpu.ts<br/>prediction and CPU"]
        I["input.ts<br/>keys and mouse"]
        S["screens.ts<br/>screen changes"]
    end
    GT --> G
    CT --> C
    CT --> G
    IT --> I
    ST --> S
```

| File | Examples of what it checks |
|------|----------------------------|
| `game.test.ts` | Wall bounce, bounce angle at the center and at the edges, spin, speed increase, corner hits, score, serve direction, win at 11, the `Hit` value |
| `cpu.test.ts` | `predictY()` with and without wall bounces, the speed limit of each level, the reaction delay, Hard gets to the predicted point, a Hard against Hard game ends |
| `input.test.ts` | Key mapping in 1-player and 2-player mode, mouse speed limits, mouse flick and decrease |
| `screens.test.ts` | All screen changes, and actions that must not change the screen |

## Why only some files have tests

The tests run in Node.js. Node.js has no browser. Thus the tests can only examine code that does not use the browser.

```mermaid
flowchart TB
    A["Code"] --> B{"Uses the browser?"}
    B -->|no| C["Unit test in Node.js<br/>game, cpu, screens, input logic"]
    B -->|yes| D["Check in a browser<br/>render, sound, menu, main"]
```

This is why `game.ts` must not use the browser. The physics is the most important code, and it can have complete tests.

## The form of a test

```ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, H, R } from './game.ts';

test('ball reflects off the top wall', () => {
  const s = playing();                                    // 1. Prepare a state
  Object.assign(s.ball, { y: R + 1, vx: 0, vy: -360 });   //    near the top wall
  step(s, idle);                                          // 2. Do one step
  assert.ok(s.ball.vy > 0);                               // 3. Examine the result
});
```

Each test has the same three parts:

```mermaid
flowchart LR
    A["1. Prepare<br/>make a state"] --> B["2. Act<br/>call the function"] --> C["3. Assert<br/>examine the result"]
```

| Assert function | Passes when |
|-----------------|-------------|
| `assert.ok(x)` | `x` is true |
| `assert.equal(a, b)` | `a` is equal to `b` |
| `assert.deepEqual(a, b)` | `a` and `b` have equal contents, for example two arrays |

## Fixed random numbers

Some functions use random numbers. A test gives a fixed function in place of `Math.random`:

```ts
const half = () => 0.5;            // makes each random offset 0
cpuInput(c, s, 1, half);
```

Thus the test gives the same result each time.

## Numbers with decimals

Calculations with decimals are not always exact. For example, `0.1 + 0.2` is `0.30000000000000004`. The tests use a `near()` function. It passes when two numbers are almost equal.

## Tests in CI

GitHub runs the tests after each push. See [Build and release](build-and-release.md).
