export const W = 800, H = 600, R = 8, DT = 1 / 120;
export const PADDLE_W = 12, PADDLE_H = 80, MARGIN = 24;
export const PADDLE_SPEED = 480, BALL_SPEED = 360, MAX_SPEED = 900;
export const MAX_ANGLE = Math.PI / 3, SPIN = 0.3, SPEEDUP = 1.05;

export type Ball = { x: number; y: number; vx: number; vy: number };
export type Paddle = { y: number; vy: number };
export type State = { ball: Ball; left: Paddle; right: Paddle };
export type Input = { left: number; right: number }; // -1 up, 0 stay, 1 down

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function newGame(): State {
  return {
    ball: { x: W / 2, y: H / 2, vx: BALL_SPEED, vy: 0 },
    left: { y: H / 2, vy: 0 },
    right: { y: H / 2, vy: 0 },
  };
}

export const paddleX = (side: 1 | -1) => (side < 0 ? MARGIN : W - MARGIN - PADDLE_W);

function movePaddle(p: Paddle, dir: number) {
  const y = clamp(p.y + dir * PADDLE_SPEED * DT, PADDLE_H / 2, H - PADDLE_H / 2);
  p.vy = (y - p.y) / DT;
  p.y = y;
}

export function bounceAngle(ballY: number, paddleY: number) {
  return clamp((ballY - paddleY) / (PADDLE_H / 2), -1, 1) * MAX_ANGLE;
}

function hitPaddle(b: Ball, p: Paddle, side: 1 | -1) {
  if (Math.sign(b.vx) !== side) return;
  const x = paddleX(side), top = p.y - PADDLE_H / 2;
  const dx = b.x - clamp(b.x, x, x + PADDLE_W), dy = b.y - clamp(b.y, top, top + PADDLE_H);
  if (dx * dx + dy * dy > R * R) return;
  const speed = Math.min(Math.hypot(b.vx, b.vy) * SPEEDUP, MAX_SPEED);
  const a = bounceAngle(b.y, p.y);
  b.vx = -side * speed * Math.cos(a);
  b.vy = speed * Math.sin(a) + p.vy * SPIN;
  b.x = side < 0 ? x + PADDLE_W + R : x - R;
}

export function step(s: State, input: Input) {
  movePaddle(s.left, input.left);
  movePaddle(s.right, input.right);
  const b = s.ball;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  if (b.y - R < 0) { b.y = R; b.vy = Math.abs(b.vy); }
  if (b.y + R > H) { b.y = H - R; b.vy = -Math.abs(b.vy); }
  hitPaddle(b, s.left, -1);
  hitPaddle(b, s.right, 1);
}
