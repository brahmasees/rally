import type { Screen } from './screens.ts';

// Buttons whose nearest data-for group is shown on this screen, in page order.
const buttons = (screen: Screen) =>
  [...document.querySelectorAll<HTMLButtonElement>('[data-for] button')].filter((b) =>
    b.closest<HTMLElement>('[data-for]')!.dataset.for!.split(' ').includes(screen),
  );

export function focusFirst(screen: Screen) {
  buttons(screen)[0]?.focus();
}

export function moveFocus(screen: Screen, dir: 1 | -1) {
  const list = buttons(screen);
  const i = list.indexOf(document.activeElement as HTMLButtonElement);
  list[i < 0 ? 0 : (i + dir + list.length) % list.length]?.focus();
}
