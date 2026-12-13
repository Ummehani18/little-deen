// Tests for counting recitations from speech recognition results, and for the scene motion.
// Run with: npm run test:logic. Fixtures only: no real Azkar or Quran text is used here.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  EVENING_SCENE,
  MORNING_SCENE,
  frameOffset,
  moverPoint,
  sceneProgress,
} from '../../src/components/azkar/scene-spec.ts';
import {
  createRecitationCounter,
  normaliseForMatch,
  transcriptMatches,
} from '../../src/services/speech/recitation-counter.ts';

// A made-up Arabic test phrase (not a Dhikr), with harakat, to test matching only.
const PHRASE = 'كَلِمَةُ اخْتِبَارٍ';
const PLAIN = 'كلمه اختبار';

function counter(options = {}) {
  let clock = 0;
  const instance = createRecitationCounter({
    expectedPhrase: PHRASE,
    target: 3,
    now: () => clock,
    ...options,
  });
  return { instance, advance: (ms) => (clock += ms) };
}

const final = (id, transcript, confidence = 0.9) => ({ id, transcript, isFinal: true, confidence });

test('normalising ignores harakat, tatweel, alef and ta marbuta forms, and punctuation', () => {
  assert.equal(normaliseForMatch(PHRASE), PLAIN);
  assert.equal(normaliseForMatch('  كلمـــة،  اختبار!  '), PLAIN);
  assert.equal(normaliseForMatch('أإآا'), 'اااا');
  assert.equal(transcriptMatches('قال كلمة اختبار الآن', PHRASE, true), true, 'whole phrase inside an utterance');
  assert.equal(transcriptMatches('كلمة', PHRASE, true), false, 'part of the phrase is not enough');
  assert.equal(transcriptMatches('قال كلمة اختبار', PHRASE, false), false, 'without confidence only an exact match counts');
  assert.equal(transcriptMatches('كلمة اختبار', PHRASE, false), true);
});

test('partial results, silence, noise and unrelated speech never count', () => {
  const { instance } = counter();
  assert.deepEqual(instance.handle({ id: 'p1', transcript: PLAIN, isFinal: false, confidence: 0.99 }), {
    kind: 'ignored',
    reason: 'partial',
  });
  assert.equal(instance.handle(final('s1', '')).reason, 'empty');
  assert.equal(instance.handle(final('s2', '   ...  ')).reason, 'empty');
  assert.equal(instance.handle(final('n1', 'مرحبا كيف الحال')).reason, 'no-match');
  assert.equal(instance.handle(final('l1', PLAIN, 0.4)).reason, 'low-confidence');
  assert.equal(instance.count, 0, 'nothing was counted');
});

test('a confident final match counts once, and the same result is never counted again', () => {
  const { instance, advance } = counter();
  const first = instance.handle(final('r1', PLAIN));
  assert.equal(first.kind, 'accepted');
  assert.equal(first.count, 1);
  assert.equal(instance.handle(final('r1', PLAIN)).reason, 'duplicate');
  advance(5000);
  assert.equal(instance.handle(final('r1', PLAIN)).reason, 'duplicate', 'still a duplicate later');
  assert.equal(instance.count, 1);
});

test('two finals for one utterance (different ids, back to back) count once', () => {
  const { instance, advance } = counter();
  assert.equal(instance.handle(final('a', PLAIN)).kind, 'accepted');
  advance(120);
  assert.equal(instance.handle(final('b', PLAIN)).reason, 'cooldown');
  advance(1000);
  assert.equal(instance.handle(final('c', PLAIN)).kind, 'accepted');
  assert.equal(instance.count, 2);
});

test('the count stops at the target, and taps are counted but not as voice', () => {
  const { instance, advance } = counter();
  instance.handle(final('v1', PLAIN));
  advance(1000);
  const tap = instance.addManual();
  assert.equal(tap.kind, 'counted');
  assert.equal(tap.method, 'manual');
  advance(1000);
  const last = instance.handle(final('v2', PLAIN));
  assert.equal(last.kind, 'accepted');
  assert.equal(last.complete, true);
  assert.equal(instance.count, 3);
  assert.equal(instance.voiceCount, 2, 'one of the three was a tap');
  advance(1000);
  assert.equal(instance.handle(final('v3', PLAIN)).reason, 'complete');
  assert.equal(instance.addManual().reason, 'complete');
  assert.equal(instance.count, 3, 'never past the target');
});

test('manual fallback: with no recogniser the child can still finish by tapping', () => {
  const { instance } = counter({ target: 2 });
  assert.equal(instance.addManual().count, 1);
  const done = instance.addManual();
  assert.equal(done.complete, true);
  assert.equal(instance.voiceCount, 0);
});

test('scene progress follows accepted repetitions only, and never passes 1', () => {
  assert.equal(sceneProgress(0, 3), 0);
  assert.equal(sceneProgress(1, 3), 1 / 3);
  assert.equal(sceneProgress(2.9, 3), 2 / 3, 'only whole repetitions');
  assert.equal(sceneProgress(3, 3), 1);
  assert.equal(sceneProgress(9, 3), 1);
  assert.equal(sceneProgress(-1, 3), 0);
  assert.equal(sceneProgress(1, 0), 0);
});

test('morning: each accepted step brings the bird closer to the tree, ending on the branch', () => {
  const perch = MORNING_SCENE.path.to;
  const distance = (p) => Math.hypot(p.x - perch.x, p.y - perch.y);
  const steps = [0, 1, 2, 3, 4, 5].map((n) => moverPoint('morning-bird', sceneProgress(n, 5)));
  for (let i = 1; i < steps.length; i++) {
    assert.ok(distance(steps[i]) < distance(steps[i - 1]), `step ${i} is closer to the tree`);
  }
  assert.deepEqual(steps[0], MORNING_SCENE.path.from);
  assert.ok(distance(steps.at(-1)) < 1e-9, 'the bird reaches the tree at the target');
  const tree = MORNING_SCENE.tree;
  assert.ok(perch.x > tree.x && perch.x < tree.x + tree.w, 'the perch is inside the tree');
});

test('evening: the bicycle only moves left to right, in equal steps, and stays on the road', () => {
  const xs = [0, 1, 2, 3, 4].map((n) => moverPoint('evening-ride', sceneProgress(n, 4)));
  for (let i = 1; i < xs.length; i++) {
    assert.ok(xs[i].x > xs[i - 1].x, 'moves right');
    assert.equal(xs[i].y, EVENING_SCENE.path.from.y, 'stays at road height');
  }
  const gaps = xs.slice(1).map((p, i) => p.x - xs[i].x);
  for (const gap of gaps) assert.ok(Math.abs(gap - gaps[0]) < 1e-9, 'equal steps, no jumps');
  assert.equal(xs.at(-1).x, EVENING_SCENE.path.to.x);
});

test('sprite sheet frames: rows and columns, wrapping, and no stretching', () => {
  assert.deepEqual(frameOffset(0, 6, 3, 100, 80), { x: 0, y: 0 });
  assert.deepEqual(frameOffset(4, 6, 3, 100, 80), { x: 100, y: 80 });
  assert.deepEqual(frameOffset(6, 6, 3, 100, 80), { x: 0, y: 0 }, 'wraps to the first frame');
  assert.deepEqual(frameOffset(7.9, 6, 3, 100, 80), { x: 100, y: 0 }, 'whole frames only');
  assert.deepEqual(frameOffset(-1, 6, 3, 100, 80), { x: 200, y: 80 });
});
