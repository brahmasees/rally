import type { Hit } from './game.ts';

const tones = { paddle: [440, 0.06], wall: [220, 0.06], point: [110, 0.3] };
let audio: AudioContext | undefined;
let muted = false;

export const toggleMute = () => (muted = !muted);

// Short square-wave beep; the AudioContext starts on first use, after a click has unlocked audio.
export function play(hit: Hit) {
  if (!hit || muted) return;
  audio ??= new AudioContext();
  const [freq, secs] = tones[hit], t = audio.currentTime;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + secs);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + secs);
}
