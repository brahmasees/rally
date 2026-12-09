import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, H, R } from './game.ts';

test('ball moves by its velocity', () => {
  const s = newGame();
  const x = s.ball.x;
  step(s);
  assert.ok(s.ball.x > x);
});

test('ball reflects off the top wall', () => {
  const s = newGame();
  Object.assign(s.ball, { y: R + 1, vx: 0, vy: -360 });
  step(s);
  assert.ok(s.ball.vy > 0);
  assert.ok(s.ball.y >= R);
});

test('ball reflects off the bottom wall', () => {
  const s = newGame();
  Object.assign(s.ball, { y: H - R - 1, vx: 0, vy: 360 });
  step(s);
  assert.ok(s.ball.vy < 0);
  assert.ok(s.ball.y <= H - R);
});
