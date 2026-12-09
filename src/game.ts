export const W = 800, H = 600, R = 8, DT = 1 / 120;
export const BALL_SPEED = 360;

export type Ball = { x: number; y: number; vx: number; vy: number };
export type State = { ball: Ball };

export function newGame(): State {
  return { ball: { x: W / 2, y: H / 2, vx: BALL_SPEED, vy: 0 } };
}

export function step(s: State) {
  const b = s.ball;
  b.x += b.vx * DT;
  b.y += b.vy * DT;
  if (b.y - R < 0) { b.y = R; b.vy = Math.abs(b.vy); }
  if (b.y + R > H) { b.y = H - R; b.vy = -Math.abs(b.vy); }
}
