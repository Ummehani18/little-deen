import { toDateKey, isDateKey, type DateKey } from './date-keys.ts';
import { REWARD_DATES } from './levels.ts';
import { computeStreak, type StreakInfo } from './streak.ts';
import type { UsageSession } from './usage-model.ts';

/**
 * Everything saved about one child's learning. All functions here are pure: they take a
 * snapshot and return a new one, so they are easy to test and a backend could be added later
 * without changing the screens.
 *
 * Dates are points for learning progress, not religious rewards. Each reward has a stable id
 * and is stored in `awards`, so repeated taps, refreshes or replays cannot pay it twice.
 */
export const PROGRESS_SCHEMA_VERSION = 1;

export type LearnActivityId = 'match' | 'listen' | 'wudu';
export type ActivityKind = 'learn' | 'dhikr' | 'surah';

export type AwardRecord = { dates: number; dateKey: DateKey; at: string };

export type ActivityRecord = {
  id: string;
  kind: ActivityKind;
  /** What was done: a learn activity id, a dhikr key, or `surah:<number>`. */
  ref: string;
  title: string;
  dateKey: DateKey;
  at: string;
  /** Dates earned by this record. 0 when it was a repeat. */
  dates: number;
};

export type LearnResult = {
  dateKey: DateKey;
  at: string;
  correct: number;
  total: number;
};

export type DhikrSession = {
  id: string;
  dhikrKey: string;
  title: string;
  dateKey: DateKey;
  at: string;
  repetitions: number;
  target: number;
  completed: boolean;
};

export type SurahProgress = {
  /** Ayah numbers that have been practised, sorted. */
  practised: number[];
  completed: boolean;
  completedAt?: string;
  lastAyah: number;
  lastDateKey: DateKey;
  /**
   * The ayah the child was last on, so reopening the Surah continues there. Moving between ayahs
   * only updates this: it never earns Dates and is not counted as practice.
   */
  readingAyah?: number;
};

export type AyahPracticeEntry = { surah: number; ayah: number; dateKey: DateKey };

export type ProgressSnapshot = {
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION;
  childId: string;
  awards: Record<string, AwardRecord>;
  activities: ActivityRecord[];
  learn: Partial<Record<LearnActivityId, LearnResult>>;
  dhikrSessions: DhikrSession[];
  surahs: Record<string, SurahProgress>;
  ayahPractice: AyahPracticeEntry[];
  usage: UsageSession[];
};

const MAX_ACTIVITIES = 500;
const MAX_DHIKR_SESSIONS = 300;
const MAX_AYAH_PRACTICE = 3000;
/** Two identical completions closer together than this are treated as one (double tap). */
const DUPLICATE_WINDOW_MS = 3000;

export function createEmptyProgress(childId: string): ProgressSnapshot {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    childId,
    awards: {},
    activities: [],
    learn: {},
    dhikrSessions: [],
    surahs: {},
    ayahPractice: [],
    usage: [],
  };
}

export type RewardResult = { snapshot: ProgressSnapshot; awarded: number };

/** Pays a reward once. Returns the Dates actually added, which is 0 if it was paid before. */
function awardOnce(
  snapshot: ProgressSnapshot,
  rewardId: string,
  dates: number,
  now: Date,
): RewardResult {
  if (snapshot.awards[rewardId]) return { snapshot, awarded: 0 };
  return {
    awarded: dates,
    snapshot: {
      ...snapshot,
      awards: {
        ...snapshot.awards,
        [rewardId]: { dates, dateKey: toDateKey(now), at: now.toISOString() },
      },
    },
  };
}

function pushActivity(snapshot: ProgressSnapshot, record: ActivityRecord): ProgressSnapshot {
  return { ...snapshot, activities: [...snapshot.activities, record].slice(-MAX_ACTIVITIES) };
}

export function getTotalDates(snapshot: ProgressSnapshot): number {
  let total = 0;
  for (const award of Object.values(snapshot.awards)) total += award.dates;
  return total;
}

// --- Learn activities ----------------------------------------------------------------

export type LearnCompletion = {
  activity: LearnActivityId;
  title: string;
  correct: number;
  total: number;
};

/** Records a finished Learn activity. The first completion earns Dates; replays do not. */
export function recordLearnCompletion(
  snapshot: ProgressSnapshot,
  completion: LearnCompletion,
  now: Date,
): RewardResult {
  const recent = snapshot.activities.at(-1);
  if (
    recent &&
    recent.kind === 'learn' &&
    recent.ref === completion.activity &&
    now.getTime() - new Date(recent.at).getTime() < DUPLICATE_WINDOW_MS
  ) {
    return { snapshot, awarded: 0 };
  }

  const reward = awardOnce(snapshot, `learn:${completion.activity}`, REWARD_DATES.learnActivity, now);
  const dateKey = toDateKey(now);
  const result: LearnResult = {
    dateKey,
    at: now.toISOString(),
    correct: completion.correct,
    total: completion.total,
  };
  let next = reward.snapshot;
  next = { ...next, learn: { ...next.learn, [completion.activity]: next.learn[completion.activity] ?? result } };
  next = pushActivity(next, {
    id: `learn:${completion.activity}:${now.toISOString()}`,
    kind: 'learn',
    ref: completion.activity,
    title: completion.title,
    dateKey,
    at: now.toISOString(),
    dates: reward.awarded,
  });
  return { snapshot: next, awarded: reward.awarded };
}

// --- Dhikr ----------------------------------------------------------------------------

export type DhikrSessionInput = {
  dhikrKey: string;
  title: string;
  repetitions: number;
  target: number;
  completed: boolean;
};

/**
 * Saves a Dhikr session. A session with no repetitions is ignored. A completed session earns
 * Dates once per Dhikr per day.
 */
export function recordDhikrSession(
  snapshot: ProgressSnapshot,
  input: DhikrSessionInput,
  now: Date,
): RewardResult {
  if (!Number.isFinite(input.repetitions) || input.repetitions <= 0) {
    return { snapshot, awarded: 0 };
  }
  const dateKey = toDateKey(now);
  const session: DhikrSession = {
    id: `dhikr:${input.dhikrKey}:${now.toISOString()}`,
    dhikrKey: input.dhikrKey,
    title: input.title,
    dateKey,
    at: now.toISOString(),
    repetitions: Math.floor(input.repetitions),
    target: Math.floor(input.target),
    completed: input.completed,
  };
  let next: ProgressSnapshot = {
    ...snapshot,
    dhikrSessions: [...snapshot.dhikrSessions, session].slice(-MAX_DHIKR_SESSIONS),
  };
  let awarded = 0;
  if (input.completed) {
    const reward = awardOnce(next, `dhikr:${input.dhikrKey}:${dateKey}`, REWARD_DATES.dhikrSession, now);
    next = reward.snapshot;
    awarded = reward.awarded;
    next = pushActivity(next, {
      id: session.id,
      kind: 'dhikr',
      ref: input.dhikrKey,
      title: input.title,
      dateKey,
      at: now.toISOString(),
      dates: awarded,
    });
  }
  return { snapshot: next, awarded };
}

// --- Surah learning ------------------------------------------------------------------

export type AyahPracticeResult = RewardResult & { completedNow: boolean };

/**
 * Saves that an Ayah was practised. When every Ayah of the Surah has been practised, the Surah
 * is completed and earns Dates once. Practising again later (revision) never pays again.
 */
export function recordAyahPracticed(
  snapshot: ProgressSnapshot,
  input: { surah: number; ayah: number; ayahCount: number; title: string },
  now: Date,
): AyahPracticeResult {
  const { surah, ayah, ayahCount } = input;
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || ayah < 1 || ayah > ayahCount) {
    return { snapshot, awarded: 0, completedNow: false };
  }
  const dateKey = toDateKey(now);
  const key = String(surah);
  const existing = snapshot.surahs[key];
  const practised = [...new Set([...(existing?.practised ?? []), ayah])].sort((a, b) => a - b);
  const complete = practised.length >= ayahCount;
  const alreadyComplete = existing?.completed === true;

  const progress: SurahProgress = {
    practised,
    completed: alreadyComplete || complete,
    ...(alreadyComplete && existing?.completedAt ? { completedAt: existing.completedAt } : {}),
    lastAyah: ayah,
    lastDateKey: dateKey,
    ...(existing?.readingAyah !== undefined ? { readingAyah: existing.readingAyah } : {}),
  };

  const alreadyLogged = snapshot.ayahPractice.some(
    (entry) => entry.surah === surah && entry.ayah === ayah && entry.dateKey === dateKey,
  );
  let next: ProgressSnapshot = {
    ...snapshot,
    surahs: { ...snapshot.surahs, [key]: progress },
    ayahPractice: alreadyLogged
      ? snapshot.ayahPractice
      : [...snapshot.ayahPractice, { surah, ayah, dateKey }].slice(-MAX_AYAH_PRACTICE),
  };

  let awarded = 0;
  let completedNow = false;
  if (complete && !alreadyComplete) {
    completedNow = true;
    const reward = awardOnce(next, `surah:${surah}`, REWARD_DATES.surahCompleted, now);
    next = reward.snapshot;
    awarded = reward.awarded;
    // A finished Surah opens from the first ayah next time, for revision.
    const { readingAyah: _finished, ...finished } = progress;
    next = {
      ...next,
      surahs: { ...next.surahs, [key]: { ...finished, completed: true, completedAt: now.toISOString() } },
    };
    next = pushActivity(next, {
      id: `surah:${surah}:${now.toISOString()}`,
      kind: 'surah',
      ref: `surah:${surah}`,
      title: input.title,
      dateKey,
      at: now.toISOString(),
      dates: awarded,
    });
  }
  return { snapshot: next, awarded, completedNow };
}

/**
 * Remembers which ayah the child is on. It changes nothing else: no Dates, no practice record,
 * no activity. Returns the same snapshot when nothing changes, so no save is needed.
 */
export function recordReadingPosition(
  snapshot: ProgressSnapshot,
  input: { surah: number; ayah: number; ayahCount: number },
  now: Date,
): { snapshot: ProgressSnapshot } {
  const { surah, ayah, ayahCount } = input;
  if (!Number.isInteger(surah) || !Number.isInteger(ayah) || ayah < 1 || ayah > ayahCount) {
    return { snapshot };
  }
  const key = String(surah);
  const existing = snapshot.surahs[key];
  if (existing?.readingAyah === ayah) return { snapshot };
  const progress: SurahProgress = existing
    ? { ...existing, readingAyah: ayah }
    : { practised: [], completed: false, lastAyah: 0, lastDateKey: toDateKey(now), readingAyah: ayah };
  return { snapshot: { ...snapshot, surahs: { ...snapshot.surahs, [key]: progress } } };
}

// --- Reading the history -------------------------------------------------------------

/** Every day with learning activity: a completed activity, a Dhikr session or an Ayah. */
export function getActiveDays(snapshot: ProgressSnapshot): Set<DateKey> {
  const days = new Set<DateKey>();
  for (const activity of snapshot.activities) days.add(activity.dateKey);
  for (const session of snapshot.dhikrSessions) if (session.repetitions > 0) days.add(session.dateKey);
  for (const entry of snapshot.ayahPractice) days.add(entry.dateKey);
  return days;
}

export function getStreak(snapshot: ProgressSnapshot, today: DateKey): StreakInfo {
  return computeStreak(getActiveDays(snapshot), today);
}

export type DaySummary = {
  dateKey: DateKey;
  hasActivity: boolean;
  learnActivities: ActivityRecord[];
  dhikrSessions: DhikrSession[];
  completedDhikr: DhikrSession[];
  /** Ayahs practised that day, grouped by Surah number. */
  surahsPractised: { surah: number; ayahs: number[] }[];
  surahsCompleted: ActivityRecord[];
  datesEarned: number;
};

export function getDaySummary(snapshot: ProgressSnapshot, dateKey: DateKey): DaySummary {
  const activities = snapshot.activities.filter((a) => a.dateKey === dateKey);
  const dhikrSessions = snapshot.dhikrSessions.filter((s) => s.dateKey === dateKey);
  const bySurah = new Map<number, number[]>();
  for (const entry of snapshot.ayahPractice) {
    if (entry.dateKey !== dateKey) continue;
    bySurah.set(entry.surah, [...(bySurah.get(entry.surah) ?? []), entry.ayah]);
  }
  let datesEarned = 0;
  for (const award of Object.values(snapshot.awards)) {
    if (award.dateKey === dateKey) datesEarned += award.dates;
  }
  const surahsPractised = [...bySurah.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([surah, ayahs]) => ({ surah, ayahs: ayahs.sort((a, b) => a - b) }));
  return {
    dateKey,
    hasActivity: getActiveDays(snapshot).has(dateKey),
    learnActivities: activities.filter((a) => a.kind === 'learn'),
    dhikrSessions,
    completedDhikr: dhikrSessions.filter((s) => s.completed),
    surahsPractised,
    surahsCompleted: activities.filter((a) => a.kind === 'surah'),
    datesEarned,
  };
}

// --- Validation of saved data --------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const isString = (value: unknown): value is string => typeof value === 'string';
const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

/**
 * Turns saved data back into a snapshot. Entries that are missing or malformed are dropped
 * instead of failing, so older or damaged data never stops the app. Returns null only when
 * the data is not a progress snapshot for this child at all.
 */
export function parseProgress(raw: unknown, childId: string): ProgressSnapshot | null {
  if (!isRecord(raw) || raw.schemaVersion !== PROGRESS_SCHEMA_VERSION || raw.childId !== childId) {
    return null;
  }
  const snapshot = createEmptyProgress(childId);

  if (isRecord(raw.awards)) {
    for (const [id, value] of Object.entries(raw.awards)) {
      if (isRecord(value) && isCount(value.dates) && isDateKey(value.dateKey) && isString(value.at)) {
        snapshot.awards[id] = { dates: value.dates, dateKey: value.dateKey, at: value.at };
      }
    }
  }
  if (Array.isArray(raw.activities)) {
    for (const value of raw.activities) {
      if (
        isRecord(value) &&
        isString(value.id) &&
        (value.kind === 'learn' || value.kind === 'dhikr' || value.kind === 'surah') &&
        isString(value.ref) &&
        isString(value.title) &&
        isDateKey(value.dateKey) &&
        isString(value.at) &&
        isCount(value.dates)
      ) {
        snapshot.activities.push({
          id: value.id,
          kind: value.kind,
          ref: value.ref,
          title: value.title,
          dateKey: value.dateKey,
          at: value.at,
          dates: value.dates,
        });
      }
    }
  }
  if (isRecord(raw.learn)) {
    for (const id of ['match', 'listen', 'wudu'] as const) {
      const value = raw.learn[id];
      if (
        isRecord(value) &&
        isDateKey(value.dateKey) &&
        isString(value.at) &&
        isCount(value.correct) &&
        isCount(value.total)
      ) {
        snapshot.learn[id] = {
          dateKey: value.dateKey,
          at: value.at,
          correct: value.correct,
          total: value.total,
        };
      }
    }
  }
  if (Array.isArray(raw.dhikrSessions)) {
    for (const value of raw.dhikrSessions) {
      if (
        isRecord(value) &&
        isString(value.id) &&
        isString(value.dhikrKey) &&
        isString(value.title) &&
        isDateKey(value.dateKey) &&
        isString(value.at) &&
        isCount(value.repetitions) &&
        isCount(value.target) &&
        typeof value.completed === 'boolean'
      ) {
        snapshot.dhikrSessions.push({
          id: value.id,
          dhikrKey: value.dhikrKey,
          title: value.title,
          dateKey: value.dateKey,
          at: value.at,
          repetitions: value.repetitions,
          target: value.target,
          completed: value.completed,
        });
      }
    }
  }
  if (isRecord(raw.surahs)) {
    for (const [key, value] of Object.entries(raw.surahs)) {
      if (
        isRecord(value) &&
        Array.isArray(value.practised) &&
        value.practised.every((n) => Number.isInteger(n) && (n as number) >= 1) &&
        typeof value.completed === 'boolean' &&
        isCount(value.lastAyah) &&
        isDateKey(value.lastDateKey)
      ) {
        snapshot.surahs[key] = {
          practised: [...new Set(value.practised as number[])].sort((a, b) => a - b),
          completed: value.completed,
          ...(isString(value.completedAt) ? { completedAt: value.completedAt } : {}),
          lastAyah: value.lastAyah,
          lastDateKey: value.lastDateKey,
          ...(Number.isInteger(value.readingAyah) && (value.readingAyah as number) >= 1
            ? { readingAyah: value.readingAyah as number }
            : {}),
        };
      }
    }
  }
  if (Array.isArray(raw.ayahPractice)) {
    for (const value of raw.ayahPractice) {
      if (isRecord(value) && Number.isInteger(value.surah) && Number.isInteger(value.ayah) && isDateKey(value.dateKey)) {
        snapshot.ayahPractice.push({
          surah: value.surah as number,
          ayah: value.ayah as number,
          dateKey: value.dateKey,
        });
      }
    }
  }
  if (Array.isArray(raw.usage)) {
    for (const value of raw.usage) {
      if (isRecord(value) && isString(value.start) && isString(value.end)) {
        const start = new Date(value.start).getTime();
        const end = new Date(value.end).getTime();
        if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
          snapshot.usage.push({ start: value.start, end: value.end });
        }
      }
    }
  }
  return snapshot;
}
