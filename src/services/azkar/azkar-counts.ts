/**
 * Each child's Daily Azkar counts: how many times each dua was counted on each day, and which dua
 * the child was on in each category. Pure functions, no imports, so they can be tested in Node.
 *
 * Counts belong to a day. A new day starts every dua at zero; earlier days are kept for
 * KEEP_DAYS days and are never changed. Nothing here awards Dates.
 */
export const AZKAR_COUNTS_SCHEMA = 1;
const KEEP_DAYS = 14;
/** A guard against corrupted data, far above any real count. */
const MAX_COUNT = 100_000;

export type AzkarCounts = {
  schemaVersion: typeof AZKAR_COUNTS_SCHEMA;
  childId: string;
  /** Date key (YYYY-MM-DD) → dua id → count. */
  days: Record<string, Record<string, number>>;
  /** Category id → the dua the child was last on. */
  position: Record<string, string>;
};

export function createEmptyCounts(childId: string): AzkarCounts {
  return { schemaVersion: AZKAR_COUNTS_SCHEMA, childId, days: {}, position: {} };
}

export function countFor(counts: AzkarCounts, today: string, duaId: string): number {
  return counts.days[today]?.[duaId] ?? 0;
}

function keepRecentDays(days: AzkarCounts['days']): AzkarCounts['days'] {
  const keys = Object.keys(days).sort();
  if (keys.length <= KEEP_DAYS) return days;
  return Object.fromEntries(keys.slice(-KEEP_DAYS).map((key) => [key, days[key]!]));
}

function withCount(counts: AzkarCounts, today: string, duaId: string, value: number): AzkarCounts {
  const day = { ...(counts.days[today] ?? {}) };
  if (value > 0) day[duaId] = value;
  else delete day[duaId];
  return { ...counts, days: keepRecentDays({ ...counts.days, [today]: day }) };
}

/** One more count for this dua today. */
export function incrementCount(counts: AzkarCounts, today: string, duaId: string): AzkarCounts {
  return withCount(counts, today, duaId, Math.min(MAX_COUNT, countFor(counts, today, duaId) + 1));
}

/** Back to zero for this dua today only. Other duas and other days are not touched. */
export function resetCount(counts: AzkarCounts, today: string, duaId: string): AzkarCounts {
  return countFor(counts, today, duaId) === 0 ? counts : withCount(counts, today, duaId, 0);
}

export function setPosition(counts: AzkarCounts, categoryId: string, duaId: string): AzkarCounts {
  return counts.position[categoryId] === duaId ? counts : { ...counts, position: { ...counts.position, [categoryId]: duaId } };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isDateKey = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/**
 * Saved data back into counts. Bad entries are dropped instead of failing. Returns null when the
 * data is not this child's counts at all, so one child's counts can never load for another.
 */
export function parseCounts(raw: unknown, childId: string): AzkarCounts | null {
  if (!isRecord(raw) || raw.schemaVersion !== AZKAR_COUNTS_SCHEMA || raw.childId !== childId) return null;
  const counts = createEmptyCounts(childId);
  if (isRecord(raw.days)) {
    for (const [day, entries] of Object.entries(raw.days)) {
      if (!isDateKey(day) || !isRecord(entries)) continue;
      const clean: Record<string, number> = {};
      for (const [duaId, value] of Object.entries(entries)) {
        if (Number.isInteger(value) && (value as number) > 0 && (value as number) <= MAX_COUNT) clean[duaId] = value as number;
      }
      counts.days[day] = clean;
    }
    counts.days = keepRecentDays(counts.days);
  }
  if (isRecord(raw.position)) {
    for (const [category, duaId] of Object.entries(raw.position)) {
      if (typeof duaId === 'string' && duaId.length > 0) counts.position[category] = duaId;
    }
  }
  return counts;
}
