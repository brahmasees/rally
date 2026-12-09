import type { Hit } from './game.ts';

const tones = { paddle: [440, 0.06], wall: [220, 0.06], point: [110, 0.3] };
const victory = [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.45]]; // rising C-E-G-C
const defeat = [[392, 0.18], [330, 0.18], [262, 0.18], [196, 0.6]]; // falling G-E-C-G
let audio: AudioContext | undefined;
let muted = false;

export const toggleMute = () => (muted = !muted);

// Short square-wave beep at `delay` s from now; the AudioContext starts on first use, after a click has unlocked audio.
function beep(freq: number, secs: number, delay = 0) {
  audio ??= new AudioContext();
  const t = audio.currentTime + delay;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + secs);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + secs);
}

export function play(hit: Hit) {
  if (hit && !muted) beep(...(tones[hit] as [number, number]));
}

export function playClick() {
  if (!muted) beep(1200, 0.03);
}

export function playJingle(won: boolean) {
  if (muted) return;
  let at = 0.3; // after the final point beep
  for (const [freq, secs] of won ? victory : defeat) {
    beep(freq, secs, at);
    at += secs;
  }
}
