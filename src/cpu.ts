import { H, R, type Ball } from './game.ts';

// Where the ball's center will be when it reaches x, folding its path at the top and bottom walls.
export function predictY(b: Ball, x: number) {
  const span = H - 2 * R;
  const y = b.y - R + (b.vy * (x - b.x)) / b.vx;
  const p = ((y % (2 * span)) + 2 * span) % (2 * span);
  return R + (p <= span ? p : 2 * span - p);
}
