import type { Hit } from './game.ts';

const tones = { paddle: [440, 0.06], wall: [220, 0.06], point: [110, 0.3] };
const victory = [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.45]]; // rising C-E-G-C
const defeat = [[392, 0.18], [330, 0.18], [262, 0.18], [196, 0.6]]; // falling G-E-C-G
let audio: AudioContext | undefined;
let muted = false;

export const toggleMute = () => (muted = !muted);

// Starts audio on the first user press, so the first sound has no start-up delay.
export function warmUp() {
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}

// Short beep at `delay` s from now; square wave unless told otherwise.
function beep(freq: number, secs: number, delay = 0, wave: OscillatorType = 'square') {
  const ctx = warmUp(), t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + secs);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + secs);
}

export function play(hit: Hit) {
  if (hit && !muted) beep(...(tones[hit] as [number, number]));
}

export function playClick() {
  if (!muted) beep(880, 0.06);
}

// Softer, lower tick for moving the menu highlight, so it differs from the press click.
export function playTick() {
  if (!muted) beep(440, 0.025, 0, 'triangle');
}

export function playJingle(won: boolean) {
  if (muted) return;
  let at = 0.3; // after the final point beep
  for (const [freq, secs] of won ? victory : defeat) {
    beep(freq, secs, at);
    at += secs;
  }
}
