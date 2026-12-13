// Tests for the pure progress logic. Run with: npm run test:logic
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, monthGrid, toDateKey } from '../../src/services/progress/date-keys.ts';
import { getLevelProgress, LEVELS } from '../../src/services/progress/levels.ts';
import {
  createEmptyProgress,
  getDaySummary,
  getStreak,
  getTotalDates,
  parseProgress,
  recordAyahPracticed,
  recordDhikrSession,
  recordLearnCompletion,
} from '../../src/services/progress/progress-model.ts';
import { computeStreak } from '../../src/services/progress/streak.ts';
import {
  addUsageSession,
  formatDuration,
  totalUsageSeconds,
  usageSecondsByDay,
} from '../../src/services/progress/usage-model.ts';

const at = (iso) => new Date(iso);

test('date keys use the local calendar day and survive month ends', () => {
  assert.equal(toDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('month grid starts on Monday and covers the whole month', () => {
  const weeks = monthGrid(2026, 11); // December 2026 starts on a Tuesday
  assert.equal(weeks[0][0].key, '2026-11-30');
  assert.equal(weeks[0][0].inMonth, false);
  const inMonth = weeks.flat().filter((cell) => cell.inMonth);
  assert.equal(inMonth.length, 31);
});

test('levels: thresholds, progress and remaining Dates', () => {
  assert.equal(LEVELS.length, 5);
  assert.equal(getLevelProgress(0).current.name, 'Little Seed');
  const mid = getLevelProgress(30);
  assert.equal(mid.current.name, 'Growing Learner');
  assert.equal(mid.next.name, 'Knowledge Explorer');
  assert.equal(mid.remaining, 20);
  assert.equal(getLevelProgress(19).current.level, 1);
  assert.equal(getLevelProgress(20).current.level, 2);
  const top = getLevelProgress(9999);
  assert.equal(top.current.name, 'Little Scholar');
  assert.equal(top.next, null);
  assert.equal(top.remaining, 0);
  assert.equal(top.fraction, 1);
});

test('streak counts consecutive days and stays alive through yesterday', () => {
  const days = ['2026-12-05', '2026-12-06', '2026-12-07'];
  assert.deepEqual(computeStreak(days, '2026-12-07'), { current: 3, longest: 3 });
  assert.equal(computeStreak(days, '2026-12-08').current, 3); // today not started yet
  assert.equal(computeStreak(days, '2026-12-09').current, 0); // a day was missed
  assert.equal(computeStreak([...days, '2026-12-01', '2026-12-02'], '2026-12-09').longest, 3);
  assert.deepEqual(computeStreak([], '2026-12-09'), { current: 0, longest: 0 });
});

test('learn activity pays Dates once and replays pay nothing', () => {
  let snapshot = createEmptyProgress('child-1');
  const completion = { activity: 'match', title: 'Match the Object', correct: 6, total: 6 };
  let result = recordLearnCompletion(snapshot, completion, at('2026-12-07T10:00:00'));
  assert.equal(result.awarded, 10);
  snapshot = result.snapshot;
  // A double tap right away changes nothing.
  result = recordLearnCompletion(snapshot, completion, at('2026-12-07T10:00:01'));
  assert.equal(result.awarded, 0);
  assert.equal(result.snapshot.activities.length, 1);
  // A real replay later is logged but earns nothing.
  result = recordLearnCompletion(snapshot, completion, at('2026-12-08T10:00:00'));
  assert.equal(result.awarded, 0);
  assert.equal(result.snapshot.activities.length, 2);
  assert.equal(getTotalDates(result.snapshot), 10);
});

test('dhikr: incomplete sessions earn nothing, completed ones earn once per day', () => {
  let snapshot = createEmptyProgress('child-1');
  const base = { dhikrKey: 'morning:one', title: 'Test dhikr', target: 3 };
  let result = recordDhikrSession(snapshot, { ...base, repetitions: 0, completed: false }, at('2026-12-07T08:00:00'));
  assert.equal(result.snapshot.dhikrSessions.length, 0);
  result = recordDhikrSession(snapshot, { ...base, repetitions: 2, completed: false }, at('2026-12-07T08:00:00'));
  assert.equal(result.awarded, 0);
  assert.equal(result.snapshot.dhikrSessions.length, 1);
  result = recordDhikrSession(result.snapshot, { ...base, repetitions: 3, completed: true }, at('2026-12-07T09:00:00'));
  assert.equal(result.awarded, 5);
  result = recordDhikrSession(result.snapshot, { ...base, repetitions: 3, completed: true }, at('2026-12-07T18:00:00'));
  assert.equal(result.awarded, 0); // same dhikr, same day
  result = recordDhikrSession(result.snapshot, { ...base, repetitions: 3, completed: true }, at('2026-12-08T08:00:00'));
  assert.equal(result.awarded, 5); // a new day
  assert.equal(getTotalDates(result.snapshot), 10);
});

test('surah: ayahs are saved, completion pays once, revision never pays again', () => {
  let snapshot = createEmptyProgress('child-1');
  const input = (ayah) => ({ surah: 108, ayah, ayahCount: 3, title: 'Al-Kawthar' });
  let result = recordAyahPracticed(snapshot, input(1), at('2026-12-07T10:00:00'));
  assert.equal(result.completedNow, false);
  result = recordAyahPracticed(result.snapshot, input(1), at('2026-12-07T10:01:00')); // repeat
  assert.deepEqual(result.snapshot.surahs['108'].practised, [1]);
  assert.equal(result.snapshot.ayahPractice.length, 1);
  result = recordAyahPracticed(result.snapshot, input(2), at('2026-12-07T10:02:00'));
  assert.equal(result.awarded, 0);
  result = recordAyahPracticed(result.snapshot, input(3), at('2026-12-07T10:03:00'));
  assert.equal(result.completedNow, true);
  assert.equal(result.awarded, 15);
  assert.equal(result.snapshot.surahs['108'].completed, true);
  // Revision
  result = recordAyahPracticed(result.snapshot, input(1), at('2026-12-09T10:00:00'));
  assert.equal(result.completedNow, false);
  assert.equal(result.awarded, 0);
  assert.equal(getTotalDates(result.snapshot), 15);
  assert.equal(result.snapshot.surahs['108'].completed, true);
  // Out of range ayahs are rejected.
  const bad = recordAyahPracticed(result.snapshot, input(4), at('2026-12-09T10:00:00'));
  assert.equal(bad.snapshot, result.snapshot);
});

test('day summary and streak read from the same history', () => {
  let snapshot = createEmptyProgress('child-1');
  snapshot = recordLearnCompletion(snapshot, { activity: 'wudu', title: 'Wudu', correct: 8, total: 8 }, at('2026-12-06T10:00:00')).snapshot;
  snapshot = recordAyahPracticed(snapshot, { surah: 112, ayah: 1, ayahCount: 4, title: 'Al-Ikhlaas' }, at('2026-12-07T10:00:00')).snapshot;
  const summary = getDaySummary(snapshot, '2026-12-06');
  assert.equal(summary.hasActivity, true);
  assert.equal(summary.learnActivities.length, 1);
  assert.equal(summary.datesEarned, 10);
  const empty = getDaySummary(snapshot, '2026-12-01');
  assert.equal(empty.hasActivity, false);
  assert.equal(empty.datesEarned, 0);
  assert.equal(getStreak(snapshot, '2026-12-07').current, 2);
});

test('saved progress is validated and bad entries are dropped', () => {
  let snapshot = createEmptyProgress('child-1');
  snapshot = recordLearnCompletion(snapshot, { activity: 'match', title: 'Match', correct: 6, total: 6 }, at('2026-12-07T10:00:00')).snapshot;
  const roundTrip = parseProgress(JSON.parse(JSON.stringify(snapshot)), 'child-1');
  assert.deepEqual(roundTrip, snapshot);
  assert.equal(parseProgress(JSON.parse(JSON.stringify(snapshot)), 'someone-else'), null);
  assert.equal(parseProgress({ schemaVersion: 99 }, 'child-1'), null);
  const damaged = JSON.parse(JSON.stringify(snapshot));
  damaged.activities.push({ id: 5 });
  damaged.awards.broken = { dates: 'lots' };
  const cleaned = parseProgress(damaged, 'child-1');
  assert.equal(cleaned.activities.length, 1);
  assert.equal(getTotalDates(cleaned), 10);
});

test('usage: merges quick returns, splits across midnight, formats durations', () => {
  let sessions = [];
  sessions = addUsageSession(sessions, at('2026-12-07T10:00:00'), at('2026-12-07T10:05:00'));
  sessions = addUsageSession(sessions, at('2026-12-07T10:05:30'), at('2026-12-07T10:08:00'));
  assert.equal(sessions.length, 1); // returned within a minute
  sessions = addUsageSession(sessions, at('2026-12-07T23:50:00'), at('2026-12-08T00:10:00'));
  assert.equal(sessions.length, 2);
  const byDay = usageSecondsByDay(sessions);
  assert.equal(byDay['2026-12-07'], 8 * 60 + 10 * 60);
  assert.equal(byDay['2026-12-08'], 10 * 60);
  assert.equal(totalUsageSeconds(sessions), 28 * 60);
  // Ignores empty or backwards sessions.
  assert.equal(addUsageSession(sessions, at('2026-12-09T10:00:00'), at('2026-12-09T09:00:00')).length, 2);
  assert.equal(formatDuration(0), '0 min');
  assert.equal(formatDuration(30), 'under a minute');
  assert.equal(formatDuration(5 * 60), '5 min');
  assert.equal(formatDuration(65 * 60), '1 h 05 min');
});
