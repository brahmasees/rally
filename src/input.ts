import { H, DT, PADDLE_SPEED } from './game.ts';

export type Keys = ReadonlySet<string>;

const axis = (keys: Keys, up: string, down: string) => +keys.has(down) - +keys.has(up);

// 1 player: either key set moves the left paddle. 2 players: W/S left, arrows right.
export function readPaddles(keys: Keys, twoPlayer: boolean) {
  const letters = axis(keys, 'KeyW', 'KeyS'), arrows = axis(keys, 'ArrowUp', 'ArrowDown');
  return twoPlayer ? { left: letters, right: arrows } : { left: Math.sign(letters + arrows), right: 0 };
}

export const MOUSE_BOOST = 3;
const MOVE_KEYS = ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown'];
const STEP = PADDLE_SPEED * DT; // paddle travel per tick at keyboard speed

export type Mouse = { y: number | null; lastY: number; boost: number };

// Paddle input chasing the mouse. The speed cap follows the mouse's own speed: keyboard speed
// for catching up, up to MOUSE_BOOST × on a flick, then decays back within ~0.1 s.
export function mouseAxis(m: Mouse, paddleY: number) {
  if (m.y === null) return 0;
  const flick = Math.abs(m.y - m.lastY) / STEP;
  m.lastY = m.y;
  m.boost = Math.min(MOUSE_BOOST, Math.max(1, flick, m.boost * 0.95));
  return Math.max(-m.boost, Math.min(m.boost, (m.y - paddleY) / STEP));
}

// Mouse y in game units, or null once a movement key is pressed: the device used last is in control.
export function trackMouse(stage: HTMLElement) {
  const mouse: Mouse = { y: null, lastY: 0, boost: 1 };
  addEventListener('mousemove', (e) => {
    const r = stage.getBoundingClientRect();
    const y = ((e.clientY - r.top) / r.height) * H;
    if (mouse.y === null) mouse.lastY = y;
    mouse.y = y;
  });
  addEventListener('keydown', (e) => MOVE_KEYS.includes(e.code) && (mouse.y = null));
  return mouse;
}

export function trackKeys(): Keys {
  const keys = new Set<string>();
  addEventListener('keydown', (e) => {
    keys.add(e.code);
    if (e.code.startsWith('Arrow')) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  return keys;
}
