import { addDays, type DateKey } from './date-keys.ts';

export type StreakInfo = {
  /** Consecutive active days up to today. A streak stays alive through yesterday. */
  current: number;
  /** The longest run of consecutive active days ever recorded. */
  longest: number;
};

/**
 * Counts consecutive days with learning activity. If today has no activity yet, the streak
 * that ended yesterday is still shown, so a child is never told they lost it before the day
 * is over. A streak only counts days spent in the app. It is not a religious obligation.
 */
export function computeStreak(activeDays: Iterable<DateKey>, today: DateKey): StreakInfo {
  const days = new Set(activeDays);

  let current = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  let longest = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue; // not the start of a run
    let length = 0;
    let walk = day;
    while (days.has(walk)) {
      length++;
      walk = addDays(walk, 1);
    }
    if (length > longest) longest = length;
  }

  return { current, longest: Math.max(longest, current) };
}
