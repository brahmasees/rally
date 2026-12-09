import '@fontsource/press-start-2p/latin-400.css';
import { newGame, step, DT } from './game.ts';
import { draw, snapshot, FONT } from './render.ts';
import { trackKeys, readPaddles } from './input.ts';
import { next, type Action, type Screen } from './screens.ts';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const keys = trackKeys();

let screen: Screen = 'title';
let state = newGame();
let prev = snapshot(state);
let acc = 0, last = performance.now();

function go(action: Action) {
  const to = next(screen, action);
  if (to === 'play' && screen !== 'paused') {
    state = newGame();
    prev = snapshot(state);
  }
  if (to === 'over') document.getElementById('result')!.textContent = state.winner === -1 ? 'YOU WIN' : 'CPU WINS';
  screen = to;
  document.body.dataset.screen = screen;
}

document.getElementById('stage')!.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest('button');
  if (button) go(button.dataset.action as Action);
});
addEventListener('keydown', (e) => e.code === 'Escape' && go('escape'));

function frame(now: number) {
  acc += Math.min((now - last) / 1000, 0.25);
  last = now;
  if (screen !== 'play') acc = 0;
  while (acc >= DT) {
    prev = snapshot(state);
    step(state, readPaddles(keys, false));
    acc -= DT;
  }
  if (state.winner && screen === 'play') go('gameOver');
  if (screen === 'title' || screen === 'levels') ctx.clearRect(0, 0, canvas.width, canvas.height);
  else draw(ctx, state, prev, acc / DT);
  requestAnimationFrame(frame);
}

document.fonts.load(`48px ${FONT}`).then(() => requestAnimationFrame(frame));
