import '@fontsource/press-start-2p/latin-400.css';
import { newGame, step, DT, W, H } from './game.ts';
import { draw, snapshot, FONT } from './render.ts';
import { trackKeys, trackMouse, readPaddles, mouseAxis } from './input.ts';
import { next, type Action, type Screen } from './screens.ts';
import { newCpu, cpuInput, type Level } from './cpu.ts';
import { play, playClick, playJingle, playTick, toggleMute, warmUp } from './sound.ts';
import { focusFirst, moveFocus } from './menu.ts';

const stage = document.getElementById('stage')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// Scales the 800×600 stage to fit the window; the canvas buffer matches real screen pixels so it stays sharp.
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(-50%, -50%) scale(${k})`;
  canvas.width = Math.round(W * k * devicePixelRatio);
  canvas.height = Math.round(H * k * devicePixelRatio);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
addEventListener('resize', fit);
fit();
const keys = trackKeys();
const mouse = trackMouse(stage);

let screen: Screen = 'title';
let twoPlayer = false;
let level: Level = 'medium';
let cpu = newCpu(level);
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
    cpu = newCpu(level);
  }
  if (to === 'over') {
    document.getElementById('result')!.textContent = results[twoPlayer ? 2 : 1][state.winner === -1 ? 0 : 1];
    playJingle(twoPlayer || state.winner === -1);
  }
  screen = to;
  document.body.dataset.screen = screen;
  if (screen === 'play') (document.activeElement as HTMLElement | null)?.blur();
  else focusFirst(screen);
}

const PREV = ['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'], NEXT = ['ArrowRight', 'ArrowDown', 'KeyD', 'KeyS'];

stage.addEventListener('mouseover', (e) => {
  const button = (e.target as HTMLElement).closest('button');
  if (!button || button === document.activeElement) return;
  button.focus();
  playTick();
});
addEventListener('pointerdown', warmUp);
addEventListener('keydown', warmUp);
// Mouse: sound on press, not on release. Keyboard presses arrive as clicks with detail 0.
stage.addEventListener('pointerdown', (e) => (e.target as HTMLElement).closest('button') && playClick());
stage.addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest('button');
  if (!button) return;
  if (e.detail === 0) playClick();
  if (button.dataset.level) level = button.dataset.level as Level;
  go(button.dataset.action as Action);
});
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') go('escape');
  if (screen !== 'play' && (PREV.includes(e.code) || NEXT.includes(e.code))) {
    moveFocus(screen, PREV.includes(e.code) ? -1 : 1);
    playTick();
  }
  if (e.code === 'KeyM') toggleMute();
});

function frame(now: number) {
  acc += Math.min((now - last) / 1000, 0.25);
  last = now;
  if (screen !== 'play') acc = 0;
  while (acc >= DT) {
    prev = snapshot(state);
    const input = readPaddles(keys, twoPlayer);
    if (!twoPlayer) {
      if (mouse.y !== null) input.left = mouseAxis(mouse, state.left.y);
      input.right = cpuInput(cpu, state, 1);
    }
    play(step(state, input));
    acc -= DT;
  }
  if (state.winner && screen === 'play') go('gameOver');
  if (screen === 'title' || screen === 'levels') ctx.clearRect(0, 0, W, H);
  else draw(ctx, state, prev, acc / DT);
  requestAnimationFrame(frame);
}

focusFirst(screen);
document.fonts.load(`48px ${FONT}`).then(() => requestAnimationFrame(frame));
