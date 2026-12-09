export type Screen = 'title' | 'levels' | 'play' | 'paused' | 'over';
export type Action = 'onePlayer' | 'twoPlayers' | 'pickLevel' | 'escape' | 'resume' | 'menu' | 'again' | 'gameOver';

const moves: Record<Screen, Partial<Record<Action, Screen>>> = {
  title: { onePlayer: 'levels', twoPlayers: 'play' },
  levels: { pickLevel: 'play', escape: 'title' },
  play: { escape: 'paused', gameOver: 'over' },
  paused: { escape: 'play', resume: 'play', menu: 'title' },
  over: { again: 'play', menu: 'title' },
};

// Unknown actions leave the screen as it is.
export const next = (screen: Screen, action: Action): Screen => moves[screen][action] ?? screen;
