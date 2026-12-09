export type Keys = ReadonlySet<string>;

const axis = (keys: Keys, up: string, down: string) => +keys.has(down) - +keys.has(up);

// 1 player: either key set moves the left paddle. 2 players: W/S left, arrows right.
export function readPaddles(keys: Keys, twoPlayer: boolean) {
  const letters = axis(keys, 'KeyW', 'KeyS'), arrows = axis(keys, 'ArrowUp', 'ArrowDown');
  return twoPlayer ? { left: letters, right: arrows } : { left: Math.sign(letters + arrows), right: 0 };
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
