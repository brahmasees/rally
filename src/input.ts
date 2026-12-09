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

// Paddle input that chases the mouse, up to MOUSE_BOOST × keyboard speed; stops exactly on it.
export const mouseAxis = (mouseY: number, paddleY: number) =>
  Math.max(-MOUSE_BOOST, Math.min(MOUSE_BOOST, (mouseY - paddleY) / (PADDLE_SPEED * DT)));

// Mouse y in game units, or null once a movement key is pressed: the device used last is in control.
export function trackMouse(stage: HTMLElement) {
  const mouse = { y: null as number | null };
  addEventListener('mousemove', (e) => {
    const r = stage.getBoundingClientRect();
    mouse.y = ((e.clientY - r.top) / r.height) * H;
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
