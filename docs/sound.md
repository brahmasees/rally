# Sound

This document explains how Rally makes its sounds. The code is in `sound.ts`. The app has no audio files. The code makes each sound from a simple wave.

## From a hit to a sound

`step()` in `game.ts` does not play sounds, because it does not use the browser. It returns a `Hit` value. `main.ts` gives this value to `play()`.

```mermaid
flowchart LR
    A["step()"] -->|"'paddle'"| P["play()"]
    A -->|"'wall'"| P
    A -->|"'point'"| P
    A -->|"null"| N["no sound"]
    P --> B["beep(freq, secs)"]
    C["Button click"] --> D["playClick()"] --> B
    T["Highlight moves"] --> TT["playTick()"] --> B
    E["go('gameOver')"] --> F["playJingle(won)"] --> B
```

## The sounds

| Event | Frequency | Duration | Function |
|-------|-----------|----------|----------|
| Paddle hit | 440 Hz | 0.06 s | `play('paddle')` |
| Wall bounce | 220 Hz | 0.06 s | `play('wall')` |
| Point | 110 Hz | 0.3 s | `play('point')` |
| Button push | 880 Hz, square | 0.06 s | `playClick()` |
| Highlight moves to another button | 440 Hz, triangle | 0.025 s | `playTick()` |
| Win | C, E, G, C (rising) | 0.75 s | `playJingle(true)` |
| Loss | G, E, C, G (falling) | 1.14 s | `playJingle(false)` |

In 2-player mode, one of the players always wins. Thus the game plays the win tune.

## The Web Audio graph

The Web Audio API connects sound nodes into a graph. Each `beep()` makes a small graph:

```mermaid
flowchart LR
    O["OscillatorNode<br/>square wave<br/>frequency = freq"] --> G["GainNode<br/>volume 0.08,<br/>falls to 0.001"]
    G --> D["destination<br/>(speakers)"]
```

1. The oscillator makes a square wave. A square wave has the sound of old arcade machines. The navigation tick uses a triangle wave. A triangle wave sounds softer, so the tick is different from the push click.
2. The gain node controls the volume. The volume starts at 0.08 and falls quickly to 0.001. This makes a short "blip" with no click at the end.
3. The oscillator stops after `secs` seconds. The browser then removes the nodes.

```
volume
0.08 ┤█
     │ █
     │  ██
     │    ███
0    ┤       ████████
     └──────────────── time
     0             secs
```

## Tunes with a delay

`beep()` has a `delay` parameter. The audio clock schedules each note at an exact future time. `playJingle()` schedules the four notes one after the other:

```
time (s)   0.3   0.4   0.5   0.6          1.05
win        C5 ── E5 ── G5 ── C6 ──────────┤
```

The tune starts 0.3 s late. In that time the beep of the last point ends.

## The audio context

```ts
export function warmUp() {
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}
```

A browser does not let a page play sound before the user does an action, for example a click or a key press. The start of an `AudioContext` also takes some time. Thus `main.ts` calls `warmUp()` at the first mouse press or key press in the window. When the first sound plays, the audio is already started.

```mermaid
sequenceDiagram
    participant U as User
    participant M as main.ts
    participant A as AudioContext
    U->>M: first key press or mouse press
    M->>A: warmUp(): make and start
    U->>M: pushes a button
    M->>A: beep(): plays at once
```

## Mute

The M key calls `toggleMute()`. When `muted` is true, all the sound functions return at once.
