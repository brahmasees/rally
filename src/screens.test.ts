import { test } from 'node:test';
import assert from 'node:assert/strict';
import { next, type Action, type Screen } from './screens.ts';

const run = (from: Screen, ...actions: Action[]) => actions.reduce(next, from);

test('1 player: title → levels → play', () => {
  assert.equal(run('title', 'onePlayer', 'pickLevel'), 'play');
});

test('2 players: title → play', () => {
  assert.equal(run('title', 'twoPlayers'), 'play');
});

test('escape goes back from the level menu', () => {
  assert.equal(run('levels', 'escape'), 'title');
});

test('escape toggles pause', () => {
  assert.equal(run('play', 'escape'), 'paused');
  assert.equal(run('play', 'escape', 'escape'), 'play');
  assert.equal(run('paused', 'resume'), 'play');
});

test('paused → menu returns home', () => {
  assert.equal(run('play', 'escape', 'menu'), 'title');
});

test('game over → play again or menu', () => {
  assert.equal(run('play', 'gameOver', 'again'), 'play');
  assert.equal(run('play', 'gameOver', 'menu'), 'title');
});

test('actions that do not apply change nothing', () => {
  assert.equal(run('title', 'escape', 'resume', 'gameOver'), 'title');
  assert.equal(run('over', 'escape'), 'over');
});
