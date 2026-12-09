import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPaddles } from './input.ts';

const keys = (...k: string[]) => new Set(k);

test('1 player: letters and arrows both move the left paddle', () => {
  assert.deepEqual(readPaddles(keys('KeyW'), false), { left: -1, right: 0 });
  assert.deepEqual(readPaddles(keys('ArrowDown'), false), { left: 1, right: 0 });
  assert.deepEqual(readPaddles(keys('KeyS', 'ArrowDown'), false), { left: 1, right: 0 });
});

test('2 players: letters move left, arrows move right', () => {
  assert.deepEqual(readPaddles(keys('KeyW', 'ArrowDown'), true), { left: -1, right: 1 });
  assert.deepEqual(readPaddles(keys('ArrowUp'), true), { left: 0, right: -1 });
});

test('opposite keys cancel out', () => {
  assert.deepEqual(readPaddles(keys('KeyW', 'KeyS'), true), { left: 0, right: 0 });
});
