# TypeScript primer

This document explains the TypeScript syntax that Rally uses. Each example comes from the Rally code.

## What TypeScript is

TypeScript is JavaScript with type annotations. A type annotation tells which kind of value a name holds. The TypeScript compiler (`tsc`) examines the types and finds errors before the program runs. Then the types are removed, and the result is plain JavaScript.

```mermaid
flowchart LR
    A["game.ts<br/>(TypeScript)"] --> B["tsc<br/>examines the types"]
    B -->|"type error"| X["Error message.<br/>Nothing runs."]
    B -->|"no error"| C["Vite<br/>removes the types"]
    C --> D["JavaScript"]
    D --> E["Browser or Node.js<br/>runs the code"]
```

Node.js 25 can also remove the types itself. Thus `npm test` runs the `.ts` test files directly.

## Values and names

| Syntax | Meaning | Example in Rally |
|--------|---------|------------------|
| `const x = 1` | A name that you cannot assign again | `const W = 800` in `game.ts` |
| `let x = 1` | A name that you can assign again | `let screen: Screen = 'title'` in `main.ts` |
| `x: number` | An annotation: `x` holds a number | `function beep(freq: number, secs: number)` |
| `'text'` | A string | `'paddle'` |
| `[a, b]` | An array | `score: [0, 0]` |
| `{ a: 1, b: 2 }` | An object with two properties | `{ left: 0, right: 0 }` |
| `null` | No value | `winner: null` |

## Types

A `type` declaration gives a name to the shape of a value.

```ts
export type Ball = { x: number; y: number; vx: number; vy: number };
```

This line says: a `Ball` is an object with four number properties. If code writes `ball.z`, `tsc` shows an error, because `Ball` has no `z`.

### Union types

The `|` character means "or". A union type permits only the values in the list.

```ts
export type Side = 1 | -1;
export type Hit = 'paddle' | 'wall' | 'point' | null;
```

A `Side` can only be `1` or `-1`. If code gives `2` to a `Side`, `tsc` shows an error. Rally uses this for screens, actions, levels and sounds.

### Record types

`Record<K, V>` is an object. Its keys have the type `K` and its values have the type `V`.

```ts
const moves: Record<Screen, Partial<Record<Action, Screen>>> = { ... };
```

This table has one entry for each `Screen`. Each entry maps some actions to a screen. `Partial` means that an entry does not need all the actions.

## Functions

Rally uses two forms of function.

```ts
// Form 1: a function declaration
export function bounceAngle(ballY: number, paddleY: number) {
  return clamp((ballY - paddleY) / (PADDLE_H / 2), -1, 1) * MAX_ANGLE;
}

// Form 2: an arrow function, kept in a const
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
```

The two forms do the same thing here. Rally uses arrow functions for short functions of one line.

A parameter can have a default value:

```ts
export function step(s: State, input: Input, rand = Math.random): Hit { ... }
```

If the caller does not give `rand`, the function uses `Math.random`. The `: Hit` after the parameter list is the type of the return value.

## Modules: import and export

Each `.ts` file is a module. A module shares a name with the keyword `export`. Another module gets that name with `import`.

```mermaid
flowchart LR
    G["game.ts<br/>export function step"] -->|"import { step }"| M["main.ts"]
    G -->|"import type { Hit }"| S["sound.ts"]
```

```ts
import { newGame, step, DT, W, H } from './game.ts';
import type { Hit } from './game.ts';
```

`import type` gets only a type. The compiler removes it, so it adds no code.

## Operators that Rally uses

| Operator | Meaning | Example |
|----------|---------|---------|
| `a ?? b` | If `a` is `null` or `undefined`, use `b` | `moves[screen][action] ?? screen` |
| `a ??= b` | If `a` is `null` or `undefined`, set `a` to `b` | `audio ??= new AudioContext()` |
| `a?.b()` | If `a` is `null` or `undefined`, do nothing. If not, call `b` | `buttons(screen)[0]?.focus()` |
| `x!` | Tells `tsc` that `x` is not `null` | `document.getElementById('stage')!` |
| `x as T` | Tells `tsc` to use type `T` for `x` | `button.dataset.level as Level` |
| `c ? a : b` | If `c` is true, the result is `a`. If not, the result is `b` | `side < 0 ? s.left : s.right` |
| `...list` | Spreads the items of a list | `[...document.querySelectorAll(...)]` |
| `` `a ${x}` `` | A template string: puts the value of `x` into the text | `` `48px ${FONT}` `` |
| `+true` | Changes `true` to `1` and `false` to `0` | `+keys.has(down) - +keys.has(up)` |

## Changes to objects

`Object.assign(target, values)` copies the properties of `values` into `target`.

```ts
Object.assign(s.ball, { x: W / 2, y: H / 2, vx: 0, vy: 0 });
```

This line moves the ball to the center and stops it in one statement.

## Events in the browser

Browser code responds to events. A listener is a function that the browser calls when an event occurs.

```ts
addEventListener('keydown', (e) => keys.add(e.code));
```

```mermaid
sequenceDiagram
    participant U as User
    participant B as Browser
    participant L as Listener in input.ts
    U->>B: pushes the W key
    B->>L: calls the listener with e.code = 'KeyW'
    L->>L: keys.add('KeyW')
```

## The compiler settings

`tsconfig.json` holds the compiler settings. These settings are important:

| Setting | Effect |
|---------|--------|
| `"strict": true` | `tsc` does all the type checks. For example, it does not let a value be `null` by accident. |
| `"noEmit": true` | `tsc` only examines the types. Vite makes the JavaScript. |
| `"allowImportingTsExtensions": true` | Imports can end in `.ts`. Node.js needs this to run the tests. |
| `"erasableSyntaxOnly": true` | The code uses only syntax that a tool can remove. Node.js can then run `.ts` files directly. |
| `"types": ["node", "vite/client"]` | Adds the types of Node.js and of Vite. With the Vite types, `tsc` accepts `import 'file.css'`. |
