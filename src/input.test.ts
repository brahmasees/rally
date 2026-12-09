import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readPaddles, mouseAxis, MOUSE_BOOST } from './input.ts';
import { DT, PADDLE_SPEED } from './game.ts';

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

test('mouse: paddle chases the mouse up to MOUSE_BOOST × keyboard speed', () => {
  assert.equal(mouseAxis(600, 100), MOUSE_BOOST);
  assert.equal(mouseAxis(0, 500), -MOUSE_BOOST);
});

test('mouse: paddle stops exactly on a nearby mouse', () => {
  const y = 300 + PADDLE_SPEED * DT * 0.5;
  assert.equal(300 + mouseAxis(y, 300) * PADDLE_SPEED * DT, y);
});
