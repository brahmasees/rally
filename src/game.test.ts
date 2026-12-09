import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, bounceAngle, paddleX, W, H, R, DT, PADDLE_H, PADDLE_W, BALL_SPEED, MAX_ANGLE, SPEEDUP, SERVE_ANGLE, SERVE_DELAY, WIN_SCORE } from './game.ts';

const idle = { left: 0, right: 0 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

// Places the ball just in front of the right paddle, moving into it.
function playing() {
  const s = newGame();
  s.serveIn = 0;
  return s;
}

function atRightPaddle(dy = 0) {
  const s = playing();
  Object.assign(s.ball, { x: paddleX(1) - R + 1, y: H / 2 + dy, vx: BALL_SPEED, vy: 0 });
  return s;
}

test('ball moves by its velocity', () => {
  const s = playing();
  s.ball.vx = BALL_SPEED;
  const x = s.ball.x;
  step(s, idle);
  assert.ok(s.ball.x > x);
});

test('ball reflects off the top wall', () => {
  const s = playing();
  Object.assign(s.ball, { y: R + 1, vx: 0, vy: -360 });
  step(s, idle);
  assert.ok(s.ball.vy > 0);
  assert.ok(s.ball.y >= R);
});

test('ball reflects off the bottom wall', () => {
  const s = playing();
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
  const s = playing();
  Object.assign(s.ball, { x: paddleX(-1) + PADDLE_W + R - 1, y: H / 2, vx: -BALL_SPEED, vy: 0 });
  step(s, idle);
  assert.ok(s.ball.vx > 0);
});

test('ball waits at the center, then serves toward serveDir within ±30°', () => {
  const s = newGame(() => 0.9);
  assert.equal(s.serveDir, 1);
  step(s, idle);
  assert.equal(s.ball.vx, 0);
  for (let i = 0; i < SERVE_DELAY / DT; i++) step(s, idle, () => 1);
  assert.ok(s.ball.vx > 0);
  near(Math.atan2(s.ball.vy, s.ball.vx), SERVE_ANGLE);
});

test('ball reaching the right wall scores for the left and serves toward the right', () => {
  const s = playing();
  Object.assign(s.ball, { x: W - R - 1, y: 20, vx: BALL_SPEED, vy: 0 });
  step(s, idle);
  assert.deepEqual(s.score, [1, 0]);
  assert.equal(s.serveDir, 1);
  assert.equal(s.serveIn, SERVE_DELAY);
  assert.equal(s.ball.x, W / 2);
});

test('ball reaching the left wall scores for the right', () => {
  const s = playing();
  Object.assign(s.ball, { x: R + 1, y: 20, vx: -BALL_SPEED, vy: 0 });
  step(s, idle);
  assert.deepEqual(s.score, [0, 1]);
  assert.equal(s.serveDir, -1);
});

test('first to 11 wins and the game stops', () => {
  const s = playing();
  s.score = [WIN_SCORE - 1, 3];
  Object.assign(s.ball, { x: W - R - 1, y: 20, vx: BALL_SPEED, vy: 0 });
  step(s, idle);
  assert.equal(s.winner, -1);
  const before = structuredClone(s);
  step(s, { left: 1, right: 1 });
  assert.deepEqual(s, before);
});

test('step reports what the ball hit', () => {
  const wall = playing();
  Object.assign(wall.ball, { y: R + 1, vx: 0, vy: -360 });
  assert.equal(step(wall, idle), 'wall');
  assert.equal(step(atRightPaddle(), idle), 'paddle');
  const out = playing();
  Object.assign(out.ball, { x: R + 1, y: 20, vx: -BALL_SPEED, vy: 0 });
  assert.equal(step(out, idle), 'point');
  assert.equal(step(playing(), idle), null);
});

test('square ball corner clipping the paddle corner counts as a hit', () => {
  const s = playing();
  const top = H / 2 - PADDLE_H / 2;
  Object.assign(s.ball, { x: paddleX(1) - R * 0.9 - BALL_SPEED * DT, y: top - R * 0.9, vx: BALL_SPEED, vy: 0 });
  step(s, idle);
  assert.ok(s.ball.vx < 0);
});

test('a faster paddle adds more spin', () => {
  const slow = atRightPaddle(), fast = atRightPaddle();
  step(slow, { left: 0, right: 1 });
  step(fast, { left: 0, right: 3 });
  assert.ok(fast.ball.vy > slow.ball.vy);
});
