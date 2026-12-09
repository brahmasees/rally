import { H, R, DT, PADDLE_W, PADDLE_SPEED, BALL_SPEED, paddleX, type Ball, type Side, type State } from './game.ts';

// Where the ball's center will be when it reaches x, folding its path at the top and bottom walls.
export function predictY(b: Ball, x: number) {
  const span = H - 2 * R;
  const y = b.y - R + (b.vy * (x - b.x)) / b.vx;
  const p = ((y % (2 * span)) + 2 * span) % (2 * span);
  return R + (p <= span ? p : 2 * span - p);
}

export type Level = 'easy' | 'medium' | 'hard';

// speed: share of PADDLE_SPEED; delay: s before reacting; error: ±px aim noise at serve speed,
// growing with ball speed; aim: ±px deliberate off-center hit, for angled returns.
export const LEVELS: Record<Level, { speed: number; delay: number; error: number; aim: number; predict: boolean }> = {
  easy: { speed: 0.5, delay: 0.3, error: 50, aim: 0, predict: false },
  medium: { speed: 0.65, delay: 0.15, error: 34, aim: 0, predict: true },
  hard: { speed: 0.9, delay: 0.05, error: 18, aim: 22, predict: true },
};

export type Cpu = { level: Level; coming: boolean; wait: number; offset: number; target: number };

export const newCpu = (level: Level): Cpu => ({ level, coming: false, wait: 0, offset: 0, target: H / 2 });

const frontX = (side: Side) => (side < 0 ? paddleX(-1) + PADDLE_W + R : paddleX(1) - R);

// Paddle input for one tick: aims for the ball when it comes, returns to center when it leaves.
export function cpuInput(c: Cpu, s: State, side: Side, rand = Math.random) {
  const L = LEVELS[c.level], b = s.ball, p = side < 0 ? s.left : s.right;
  const coming = Math.sign(b.vx) === side;
  if (coming !== c.coming) {
    c.coming = coming;
    c.wait = L.delay;
    c.offset = (rand() * 2 - 1) * L.error * (Math.hypot(b.vx, b.vy) / BALL_SPEED) + (rand() * 2 - 1) * L.aim;
  }
  if (c.wait > 0) c.wait -= DT;
  else c.target = !coming ? H / 2 : (L.predict ? predictY(b, frontX(side)) : b.y) + c.offset;
  return Math.max(-L.speed, Math.min(L.speed, (c.target - p.y) / (PADDLE_SPEED * DT)));
}
