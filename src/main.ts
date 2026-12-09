import '@fontsource/press-start-2p/latin-400.css';
import { newGame, step, DT } from './game.ts';
import { draw, snapshot, FONT } from './render.ts';
import { trackKeys, readPaddles } from './input.ts';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const keys = trackKeys();
const state = newGame();
let prev = snapshot(state);
let acc = 0, last = performance.now();

function frame(now: number) {
  acc += Math.min((now - last) / 1000, 0.25);
  last = now;
  while (acc >= DT) {
    prev = snapshot(state);
    step(state, readPaddles(keys, false));
    acc -= DT;
  }
  draw(ctx, state, prev, acc / DT);
  requestAnimationFrame(frame);
}

document.fonts.load(`48px ${FONT}`).then(() => requestAnimationFrame(frame));
