// Tests for remembering each child's place in a Surah. Run with: npm run test:logic
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  createEmptyProgress,
  getActiveDays,
  getTotalDates,
  parseProgress,
  recordAyahPracticed,
  recordReadingPosition,
} from '../../src/services/progress/progress-model.ts';

const now = new Date('2026-12-13T10:00:00Z');
const roundTrip = (snapshot) => parseProgress(JSON.parse(JSON.stringify(snapshot)), snapshot.childId);

test('moving between ayahs is remembered and survives saving and loading', () => {
  const { snapshot } = recordReadingPosition(createEmptyProgress('child-a'), { surah: 78, ayah: 12, ayahCount: 40 }, now);
  assert.equal(snapshot.surahs['78'].readingAyah, 12);
  assert.deepEqual(snapshot.surahs['78'].practised, []);
  assert.equal(roundTrip(snapshot).surahs['78'].readingAyah, 12);
});

test('reading never earns Dates, practice records or active days', () => {
  let snapshot = createEmptyProgress('child-a');
  for (const ayah of [1, 2, 3, 2, 5]) {
    snapshot = recordReadingPosition(snapshot, { surah: 112, ayah, ayahCount: 4 }, now).snapshot;
  }
  assert.equal(getTotalDates(snapshot), 0);
  assert.deepEqual(snapshot.awards, {});
  assert.deepEqual(snapshot.activities, []);
  assert.deepEqual(snapshot.ayahPractice, []);
  assert.equal(getActiveDays(snapshot).size, 0);
  assert.equal(snapshot.surahs['112'].completed, false);
});

test('an unchanged or invalid position returns the same snapshot, so nothing is saved', () => {
  const start = recordReadingPosition(createEmptyProgress('child-a'), { surah: 112, ayah: 2, ayahCount: 4 }, now).snapshot;
  assert.equal(recordReadingPosition(start, { surah: 112, ayah: 2, ayahCount: 4 }, now).snapshot, start);
  assert.equal(recordReadingPosition(start, { surah: 112, ayah: 9, ayahCount: 4 }, now).snapshot, start);
  assert.equal(recordReadingPosition(start, { surah: 112, ayah: 0, ayahCount: 4 }, now).snapshot, start);
});

test('practice keeps the position; finishing the Surah clears it so revision starts at ayah 1', () => {
  let snapshot = createEmptyProgress('child-a');
  snapshot = recordReadingPosition(snapshot, { surah: 108, ayah: 2, ayahCount: 3 }, now).snapshot;
  snapshot = recordAyahPracticed(snapshot, { surah: 108, ayah: 1, ayahCount: 3, title: 'Surah 108' }, now).snapshot;
  assert.equal(snapshot.surahs['108'].readingAyah, 2);
  snapshot = recordAyahPracticed(snapshot, { surah: 108, ayah: 2, ayahCount: 3, title: 'Surah 108' }, now).snapshot;
  const done = recordAyahPracticed(snapshot, { surah: 108, ayah: 3, ayahCount: 3, title: 'Surah 108' }, now);
  assert.equal(done.completedNow, true);
  assert.equal(done.snapshot.surahs['108'].completed, true);
  assert.equal(done.snapshot.surahs['108'].readingAyah, undefined);
  // The existing Surah reward is unchanged: paid once on completion.
  assert.equal(getTotalDates(done.snapshot), done.awarded);
});

test('each child has their own position, and one child\'s data never loads as another\'s', () => {
  const a = recordReadingPosition(createEmptyProgress('child-a'), { surah: 78, ayah: 30, ayahCount: 40 }, now).snapshot;
  const b = recordReadingPosition(createEmptyProgress('child-b'), { surah: 78, ayah: 4, ayahCount: 40 }, now).snapshot;
  assert.equal(roundTrip(a).surahs['78'].readingAyah, 30);
  assert.equal(roundTrip(b).surahs['78'].readingAyah, 4);
  assert.equal(parseProgress(JSON.parse(JSON.stringify(a)), 'child-b'), null);
  assert.equal(createEmptyProgress('child-b').surahs['78'], undefined);
});

test('older saved data without a position still loads, and a bad position is dropped', () => {
  const saved = recordAyahPracticed(createEmptyProgress('child-a'), { surah: 114, ayah: 1, ayahCount: 6, title: 'Surah 114' }, now).snapshot;
  const legacy = JSON.parse(JSON.stringify(saved));
  assert.equal(parseProgress(legacy, 'child-a').surahs['114'].readingAyah, undefined);
  legacy.surahs['114'].readingAyah = 'three';
  const parsed = parseProgress(legacy, 'child-a');
  assert.deepEqual(parsed.surahs['114'].practised, [1]);
  assert.equal(parsed.surahs['114'].readingAyah, undefined);
});
