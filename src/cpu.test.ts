import { test } from 'node:test';
import assert from 'node:assert/strict';
import { predictY, cpuInput, newCpu, LEVELS } from './cpu.ts';
import { newGame, step, paddleX, H, R, DT, PADDLE_W, BALL_SPEED } from './game.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const ball = (x: number, y: number, vx: number, vy: number) => ({ x, y, vx, vy });

test('straight path', () => {
  near(predictY(ball(400, 300, 100, 0), 700), 300);
  near(predictY(ball(400, 300, 100, 50), 600), 400);
});

test('one fold off the bottom wall', () => {
  // Rises 400 px from y=400: hits the floor (H-R=592) after 192, comes back 208 → 384.
  near(predictY(ball(0, 400, 100, 100), 400), 2 * (H - R) - 800);
});

test('one fold off the top wall, moving left', () => {
  near(predictY(ball(500, 100, -100, -100), 300), 2 * R + 100);
});

test('matches the simulated ball', () => {
  const s = newGame();
  s.serveIn = 0;
  Object.assign(s.ball, { x: 420, y: 150, vx: 300, vy: -650 });
  const x = paddleX(1) - R - 1;
  const expected = predictY(s.ball, x);
  while (s.ball.x < x) step(s, { left: 0, right: 0 });
  near(s.ball.y, expected, 6);
});

const half = () => 0.5; // random value that makes every offset 0
const idle = { left: 0, right: 0 };

function rally(dy: number) {
  const s = newGame();
  s.serveIn = 0;
  Object.assign(s.ball, { x: 300, y: 300, vx: BALL_SPEED, vy: dy });
  return s;
}

test('CPU never moves faster than its level allows', () => {
  for (const level of ['easy', 'medium', 'hard'] as const) {
    const s = rally(400), c = newCpu(level);
    for (let i = 0; i < 200; i++) assert.ok(Math.abs(cpuInput(c, s, 1)) <= LEVELS[level].speed);
  }
});

test('CPU waits its reaction delay before moving', () => {
  const s = rally(500), c = newCpu('easy');
  s.ball.y = 100;
  for (let t = 0; t < LEVELS.easy.delay - DT; t += DT) assert.equal(cpuInput(c, s, 1, half), 0);
  for (let i = 0; i < 3; i++) cpuInput(c, s, 1, half);
  assert.ok(cpuInput(c, s, 1, half) < 0);
});

test('hard CPU reaches the predicted spot', () => {
  const s = rally(-500), c = newCpu('hard');
  const target = predictY(s.ball, paddleX(1) - R);
  while (s.ball.x < paddleX(1) - R - 2) step(s, { left: 0, right: cpuInput(c, s, 1, half) });
  near(s.right.y, target, 6);
});

test('easy CPU follows the ball, not the prediction', () => {
  const s = rally(-500), c = newCpu('easy');
  for (let i = 0; i < 60; i++) cpuInput(c, s, 1, half);
  near(c.target, s.ball.y);
});

test('CPU returns to center when the ball moves away', () => {
  const s = rally(0), c = newCpu('medium');
  s.ball.vx = -BALL_SPEED;
  s.right.y = 100;
  for (let i = 0; i < 240; i++) step(s, { left: 0, right: cpuInput(c, s, 1, half) });
  near(s.right.y, H / 2, 1);
});

test('hard CPU on both sides finishes a game', () => {
  const s = newGame(), a = newCpu('hard'), b = newCpu('hard');
  for (let i = 0; i < 120 * 60 * 60 && !s.winner; i++) step(s, { left: cpuInput(a, s, -1), right: cpuInput(b, s, 1) });
  assert.ok(s.winner);
});
