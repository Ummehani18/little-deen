// Tests for Arrange Pictures in Order: random start and drag-and-drop swaps. Run with: npm run test:logic
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { draggedCentre, dropTargetAt, isSamePermutation, swapItems } from '../../src/services/learn/drag-order.ts';
import { shuffleUntilDifferent } from '../../src/services/shuffle.ts';

const STEPS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

test('a new session starts in a random order that is never already solved', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const order = shuffleUntilDifferent(STEPS);
    assert.ok(isSamePermutation(order, STEPS), 'every picture once');
    assert.notDeepEqual(order, STEPS, 'never starts solved');
    seen.add(order.join(''));
  }
  assert.ok(seen.size > 150, `orders vary between sessions (${seen.size} different of 200)`);
});

test('dropping one picture on another swaps exactly those two', () => {
  assert.deepEqual(swapItems(STEPS, 0, 5), ['f', 'b', 'c', 'd', 'e', 'a', 'g', 'h']);
  assert.deepEqual(swapItems(STEPS, 7, 6), ['a', 'b', 'c', 'd', 'e', 'f', 'h', 'g']);
  assert.deepEqual(STEPS, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 'the original is not changed');
});

test('a drop on itself, or outside the list, changes nothing', () => {
  assert.deepEqual(swapItems(STEPS, 2, 2), STEPS);
  assert.deepEqual(swapItems(STEPS, -1, 3), STEPS);
  assert.deepEqual(swapItems(STEPS, 3, 8), STEPS);
  assert.deepEqual(swapItems(STEPS, 1.5, 3), STEPS);
});

test('any number of swaps keeps every picture exactly once', () => {
  let order = shuffleUntilDifferent(STEPS);
  for (let i = 0; i < 1000; i++) {
    order = swapItems(order, Math.floor(Math.random() * 9) - 1, Math.floor(Math.random() * 9) - 1);
    assert.ok(isSamePermutation(order, STEPS));
  }
  assert.equal(isSamePermutation(['a', 'a', 'c'], ['a', 'b', 'c']), false);
  assert.equal(isSamePermutation(['a', 'b'], ['a', 'b', 'c']), false);
});

test('the drop target is the card under the dragged card centre', () => {
  // Two columns of 150 x 160 cards with a 10 px gap, as in the activity grid.
  const rects = Array.from({ length: 8 }, (_, i) => ({ x: (i % 2) * 160, y: Math.floor(i / 2) * 170, width: 150, height: 160 }));
  // Card 0 (centre 75, 80) dragged right by 160 lands on card 1.
  assert.equal(dropTargetAt(rects, draggedCentre(rects[0], 160, 0), 0), 1);
  // Dragged down three rows and right: card 7.
  assert.equal(dropTargetAt(rects, draggedCentre(rects[0], 160, 510), 0), 7);
  // A small wobble stays over itself: no swap.
  assert.equal(dropTargetAt(rects, draggedCentre(rects[0], 20, 15), 0), null);
  // In the gap between cards, or off the grid: no swap.
  assert.equal(dropTargetAt(rects, { x: 155, y: 80 }, 0), null);
  assert.equal(dropTargetAt(rects, { x: 900, y: 900 }, 0), null);
  // Cards not measured yet are skipped.
  const partial = [rects[0], undefined, rects[2]];
  assert.equal(dropTargetAt(partial, draggedCentre(rects[0], 160, 0), 0), null);
});
