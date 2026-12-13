/**
 * Levels and reward amounts. This is the only place that decides how many Dates a level needs
 * or how many Dates an activity earns, so both can be tuned here.
 *
 * Dates are points for learning progress. They are not religious rewards.
 */
export type LevelDefinition = {
  level: number;
  name: string;
  /** Total Dates needed to reach this level. */
  minDates: number;
};

export const LEVELS: readonly LevelDefinition[] = [
  { level: 1, name: 'Little Seed', minDates: 0 },
  { level: 2, name: 'Growing Learner', minDates: 20 },
  { level: 3, name: 'Knowledge Explorer', minDates: 50 },
  { level: 4, name: 'Deen Discoverer', minDates: 100 },
  { level: 5, name: 'Little Scholar', minDates: 180 },
];

export type LevelProgress = {
  current: LevelDefinition;
  next: LevelDefinition | null;
  totalDates: number;
  /** Dates still needed for the next level. 0 at the top level. */
  remaining: number;
  /** 0 to 1 progress across the current level. 1 at the top level. */
  fraction: number;
};

export function getLevelProgress(totalDates: number): LevelProgress {
  const total = Math.max(0, Math.floor(totalDates));
  let current = LEVELS[0]!;
  for (const level of LEVELS) {
    if (total >= level.minDates) current = level;
  }
  const next = LEVELS.find((level) => level.level === current.level + 1) ?? null;
  if (!next) {
    return { current, next: null, totalDates: total, remaining: 0, fraction: 1 };
  }
  const span = next.minDates - current.minDates;
  return {
    current,
    next,
    totalDates: total,
    remaining: next.minDates - total,
    fraction: Math.min(1, Math.max(0, (total - current.minDates) / span)),
  };
}

/** Dates earned for each kind of completion. */
export const REWARD_DATES = {
  learnActivity: 10,
  dhikrSession: 5,
  surahCompleted: 15,
} as const;
