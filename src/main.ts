import '@fontsource/press-start-2p/latin-400.css';
import { newGame, step, DT } from './game.ts';
import { draw, snapshot, FONT } from './render.ts';
import { trackKeys, readPaddles } from './input.ts';
import { next, type Action, type Screen } from './screens.ts';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const keys = trackKeys();

let screen: Screen = 'title';
let twoPlayer = false;
let state = newGame();
let prev = snapshot(state);
let acc = 0, last = performance.now();

const results = { 1: ['YOU WIN', 'CPU WINS'], 2: ['PLAYER 1 WINS', 'PLAYER 2 WINS'] };

function go(action: Action) {
  const to = next(screen, action);
  if (action === 'onePlayer' || action === 'twoPlayers') twoPlayer = action === 'twoPlayers';
  if (to === 'play' && screen !== 'paused') {
    state = newGame();
    prev = snapshot(state);
  }
  if (to === 'over') document.getElementById('result')!.textContent = results[twoPlayer ? 2 : 1][state.winner === -1 ? 0 : 1];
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
    step(state, readPaddles(keys, twoPlayer));
    acc -= DT;
  }
  if (state.winner && screen === 'play') go('gameOver');
  if (screen === 'title' || screen === 'levels') ctx.clearRect(0, 0, canvas.width, canvas.height);
  else draw(ctx, state, prev, acc / DT);
  requestAnimationFrame(frame);
}

document.fonts.load(`48px ${FONT}`).then(() => requestAnimationFrame(frame));
