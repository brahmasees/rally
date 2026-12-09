export const W = 800, H = 600, R = 8, DT = 1 / 120;
export const PADDLE_W = 12, PADDLE_H = 80, MARGIN = 24;
export const PADDLE_SPEED = 480, BALL_SPEED = 360, MAX_SPEED = 900;
export const MAX_ANGLE = Math.PI / 3, SPIN = 0.3, SPEEDUP = 1.05;
export const SERVE_ANGLE = Math.PI / 6, SERVE_DELAY = 1, WIN_SCORE = 11;

export type Ball = { x: number; y: number; vx: number; vy: number };
export type Paddle = { y: number; vy: number };
export type Side = 1 | -1; // -1 left, 1 right
export type State = {
  ball: Ball; left: Paddle; right: Paddle;
  score: [number, number]; serveIn: number; serveDir: Side; winner: Side | null;
};
export type Hit = 'paddle' | 'wall' | 'point' | null;
export type Input = { left: number; right: number }; // -1 up, 0 stay, 1 down

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function newGame(rand = Math.random): State {
  return {
    ball: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    left: { y: H / 2, vy: 0 },
    right: { y: H / 2, vy: 0 },
    score: [0, 0], serveIn: SERVE_DELAY, serveDir: rand() < 0.5 ? -1 : 1, winner: null,
  };
}

export const paddleX = (side: Side) => (side < 0 ? MARGIN : W - MARGIN - PADDLE_W);

function movePaddle(p: Paddle, dir: number) {
  const y = clamp(p.y + dir * PADDLE_SPEED * DT, PADDLE_H / 2, H - PADDLE_H / 2);
  p.vy = (y - p.y) / DT;
  p.y = y;
}

export function bounceAngle(ballY: number, paddleY: number) {
  return clamp((ballY - paddleY) / (PADDLE_H / 2), -1, 1) * MAX_ANGLE;
}

function hitPaddle(b: Ball, p: Paddle, side: Side) {
  if (Math.sign(b.vx) !== side) return false;
  const x = paddleX(side), top = p.y - PADDLE_H / 2;
  const dx = b.x - clamp(b.x, x, x + PADDLE_W), dy = b.y - clamp(b.y, top, top + PADDLE_H);
  if (Math.abs(dx) > R || Math.abs(dy) > R) return false;
  const speed = Math.min(Math.hypot(b.vx, b.vy) * SPEEDUP, MAX_SPEED);
  const a = bounceAngle(b.y, p.y);
  b.vx = -side * speed * Math.cos(a);
  b.vy = speed * Math.sin(a) + p.vy * SPIN;
  b.x = side < 0 ? x + PADDLE_W + R : x - R;
  return true;
}

function serve(s: State, rand: () => number) {
  const a = (rand() * 2 - 1) * SERVE_ANGLE;
  Object.assign(s.ball, { x: W / 2, y: H / 2, vx: s.serveDir * BALL_SPEED * Math.cos(a), vy: BALL_SPEED * Math.sin(a) });
}

function point(s: State, scorer: Side) {
  if (++s.score[scorer < 0 ? 0 : 1] >= WIN_SCORE) s.winner = scorer;
  Object.assign(s.ball, { x: W / 2, y: H / 2, vx: 0, vy: 0 });
  s.serveIn = SERVE_DELAY;
  s.serveDir = scorer === 1 ? -1 : 1;
}

// Advances one tick and reports what the ball hit, for sound.
export function step(s: State, input: Input, rand = Math.random): Hit {
  if (s.winner) return null;
  movePaddle(s.left, input.left);
  movePaddle(s.right, input.right);
  if (s.serveIn > 0) {
    if ((s.serveIn -= DT) <= 0) serve(s, rand);
    return null;
  }
  const b = s.ball;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  let hit: Hit = null;
  if (b.y - R < 0) { b.y = R; b.vy = Math.abs(b.vy); hit = 'wall'; }
  if (b.y + R > H) { b.y = H - R; b.vy = -Math.abs(b.vy); hit = 'wall'; }
  if (hitPaddle(b, s.left, -1) || hitPaddle(b, s.right, 1)) hit = 'paddle';
  if (b.x - R <= 0) point(s, 1);
  else if (b.x + R >= W) point(s, -1);
  else return hit;
  return 'point';
}
