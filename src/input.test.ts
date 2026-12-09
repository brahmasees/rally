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

const mouseAt = (y: number) => ({ y, lastY: y, boost: 1 });

test('mouse: a still mouse far away is chased at keyboard speed', () => {
  assert.equal(mouseAxis(mouseAt(600), 100), 1);
  assert.equal(mouseAxis(mouseAt(0), 500), -1);
});

test('mouse: a flick raises the speed, capped at MOUSE_BOOST', () => {
  const m = mouseAt(300);
  m.y = 300 + 2 * PADDLE_SPEED * DT;
  assert.equal(mouseAxis(m, 300), 2);
  m.y = 500;
  assert.equal(mouseAxis(m, 300), MOUSE_BOOST);
});

test('mouse: boost decays back to keyboard speed when the mouse stops', () => {
  const m = mouseAt(300);
  m.y = 500;
  mouseAxis(m, 100);
  for (let i = 0; i < 60; i++) mouseAxis(m, 100);
  assert.equal(m.boost, 1);
});

test('mouse: paddle stops exactly on a nearby mouse', () => {
  const y = 300 + PADDLE_SPEED * DT * 0.5;
  assert.equal(300 + mouseAxis(mouseAt(y), 300) * PADDLE_SPEED * DT, y);
});

test('mouse: inactive mouse gives no input', () => {
  assert.equal(mouseAxis({ y: null, lastY: 0, boost: 1 }, 300), 0);
});
