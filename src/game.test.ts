import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, bounceAngle, paddleX, H, R, PADDLE_H, PADDLE_W, BALL_SPEED, MAX_ANGLE, SPEEDUP } from './game.ts';

const idle = { left: 0, right: 0 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

// Places the ball just in front of the right paddle, moving into it.
function atRightPaddle(dy = 0) {
  const s = newGame();
  Object.assign(s.ball, { x: paddleX(1) - R + 1, y: H / 2 + dy, vx: BALL_SPEED, vy: 0 });
  return s;
}

test('ball moves by its velocity', () => {
  const s = newGame();
  const x = s.ball.x;
  step(s, idle);
  assert.ok(s.ball.x > x);
});

test('ball reflects off the top wall', () => {
  const s = newGame();
  Object.assign(s.ball, { y: R + 1, vx: 0, vy: -360 });
  step(s, idle);
  assert.ok(s.ball.vy > 0);
  assert.ok(s.ball.y >= R);
});

test('ball reflects off the bottom wall', () => {
  const s = newGame();
  Object.assign(s.ball, { y: H - R - 1, vx: 0, vy: 360 });
  step(s, idle);
  assert.ok(s.ball.vy < 0);
  assert.ok(s.ball.y <= H - R);
});

test('paddle moves and stays inside the walls', () => {
  const s = newGame();
  step(s, { left: -1, right: 1 });
  assert.ok(s.left.y < H / 2 && s.left.vy < 0);
  assert.ok(s.right.y > H / 2 && s.right.vy > 0);
  for (let i = 0; i < 1000; i++) step(s, { left: -1, right: 1 });
  near(s.left.y, PADDLE_H / 2);
  near(s.right.y, H - PADDLE_H / 2);
  assert.equal(s.left.vy, 0);
});

test('bounce angle is 0 at the center and ±60° at the edges', () => {
  near(bounceAngle(300, 300), 0);
  near(bounceAngle(300 + PADDLE_H / 2, 300), MAX_ANGLE);
  near(bounceAngle(300 - PADDLE_H, 300), -MAX_ANGLE);
});

test('center hit returns the ball straight back, faster', () => {
  const s = atRightPaddle();
  step(s, idle);
  assert.ok(s.ball.vx < 0);
  near(Math.abs(s.ball.vy), 0);
  near(-s.ball.vx, BALL_SPEED * SPEEDUP);
});

test('edge hit sends the ball out at an angle', () => {
  const s = atRightPaddle(PADDLE_H / 2 - 2);
  step(s, idle);
  assert.ok(s.ball.vx < 0 && s.ball.vy > 0);
});

test('moving paddle adds its velocity to the ball', () => {
  const still = atRightPaddle(), moving = atRightPaddle();
  step(still, idle);
  step(moving, { left: 0, right: 1 });
  assert.ok(moving.ball.vy > still.ball.vy);
});

test('ball moving away from a paddle is not hit', () => {
  const s = atRightPaddle();
  s.ball.vx = -BALL_SPEED;
  step(s, idle);
  assert.ok(s.ball.vx < 0);
  near(-s.ball.vx, BALL_SPEED);
});

test('ball behind the paddle front still bounces off the left paddle', () => {
  const s = newGame();
  Object.assign(s.ball, { x: paddleX(-1) + PADDLE_W + R - 1, y: H / 2, vx: -BALL_SPEED, vy: 0 });
  step(s, idle);
  assert.ok(s.ball.vx > 0);
});
