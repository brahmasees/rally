import { test } from 'node:test';
import assert from 'node:assert/strict';
import { predictY } from './cpu.ts';
import { newGame, step, paddleX, H, R } from './game.ts';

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
