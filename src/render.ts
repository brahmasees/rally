import { W, H, R, PADDLE_W, PADDLE_H, paddleX, type State } from './game.ts';

export type Snapshot = { bx: number; by: number; ly: number; ry: number };
export const FONT = '"Press Start 2P", monospace';

export const snapshot = (s: State): Snapshot => ({ bx: s.ball.x, by: s.ball.y, ly: s.left.y, ry: s.right.y });

// Skips the blend when the ball jumps (serve reset), so it does not streak across the screen.
const lerp = (a: number, b: number, t: number) => (Math.abs(b - a) > 50 ? b : a + (b - a) * t);

export function draw(ctx: CanvasRenderingContext2D, s: State, prev: Snapshot, t: number) {
  const now = snapshot(s);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';

  for (let y = 6; y < H; y += 24) ctx.fillRect(W / 2 - 2, y, 4, 12);

  ctx.font = `48px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(String(s.score[0]), W / 4, 32);
  ctx.fillText(String(s.score[1]), (3 * W) / 4, 32);

  ctx.fillRect(paddleX(-1), lerp(prev.ly, now.ly, t) - PADDLE_H / 2, PADDLE_W, PADDLE_H);
  ctx.fillRect(paddleX(1), lerp(prev.ry, now.ry, t) - PADDLE_H / 2, PADDLE_W, PADDLE_H);

  ctx.beginPath();
  ctx.arc(lerp(prev.bx, now.bx, t), lerp(prev.by, now.by, t), R, 0, Math.PI * 2);
  ctx.fill();
}
