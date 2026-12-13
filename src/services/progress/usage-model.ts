import { addDays, fromDateKey, toDateKey, type DateKey } from './date-keys.ts';

/**
 * Time spent inside Little Deen. A session runs from the moment the app is in the foreground
 * with a child selected until it goes to the background, the child changes, or the app closes.
 * This is application time only. It says nothing about the rest of the device.
 */
export type UsageSession = {
  /** ISO timestamps. */
  start: string;
  end: string;
};

/** Sessions closer together than this are merged, so a quick app switch is one visit. */
const MERGE_GAP_MS = 60_000;
const MAX_SESSIONS = 400;

function time(value: string): number {
  return new Date(value).getTime();
}

/** Adds a session and merges it with the last one if they overlap or nearly touch. */
export function addUsageSession(
  sessions: readonly UsageSession[],
  start: Date,
  end: Date,
): UsageSession[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return [...sessions];
  }

  const next = [...sessions];
  const last = next[next.length - 1];
  if (last && startMs - time(last.end) <= MERGE_GAP_MS && startMs >= time(last.start)) {
    next[next.length - 1] = {
      start: last.start,
      end: new Date(Math.max(endMs, time(last.end))).toISOString(),
    };
  } else {
    next.push({ start: start.toISOString(), end: end.toISOString() });
  }
  return next.slice(-MAX_SESSIONS);
}

export function totalUsageSeconds(sessions: readonly UsageSession[]): number {
  let total = 0;
  for (const session of sessions) {
    total += Math.max(0, (time(session.end) - time(session.start)) / 1000);
  }
  return Math.round(total);
}

/** Seconds per local calendar day. A session that crosses midnight is split between days. */
export function usageSecondsByDay(sessions: readonly UsageSession[]): Record<DateKey, number> {
  const byDay: Record<DateKey, number> = {};
  for (const session of sessions) {
    let cursor = new Date(session.start);
    const end = new Date(session.end);
    while (cursor < end) {
      const key = toDateKey(cursor);
      const midnight = fromDateKey(addDays(key, 1));
      const sliceEnd = midnight < end ? midnight : end;
      byDay[key] = (byDay[key] ?? 0) + (sliceEnd.getTime() - cursor.getTime()) / 1000;
      cursor = sliceEnd;
    }
  }
  for (const key of Object.keys(byDay)) byDay[key] = Math.round(byDay[key]!);
  return byDay;
}

/** "5 min", "1 h 05 min" or "under a minute". */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return seconds <= 0 ? '0 min' : 'under a minute';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${String(minutes % 60).padStart(2, '0')} min`;
}
