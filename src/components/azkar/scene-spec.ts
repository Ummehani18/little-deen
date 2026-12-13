/**
 * Layout and motion of the recitation scenes on the Morning and Evening Azkar screens.
 *
 * Plain data and small functions with no imports, the same convention as
 * `components/brand/tree-spec.ts`, so the app and `node --test` read the same numbers.
 * The functions carry the `'worklet'` directive so Reanimated can run them on the UI thread.
 *
 * Geometry is in a 100 × 60 box that is scaled to the rendered width.
 *
 * Motion is never driven by time alone: the position always comes from
 * `sceneProgress(accepted repetitions, target)`. The animation only smooths the step from one
 * accepted count to the next.
 */

export const SCENE_BOX = { w: 100, h: 60 } as const;

export type ScenePoint = { x: number; y: number };
export type SceneKind = 'morning-bird' | 'evening-ride';

/** Morning: a bird flies from the left, in a gentle arc, to a branch of the tree. */
export const MORNING_SCENE = {
  /** The tree stays still. It reuses the finished brand tree image. */
  tree: { x: 56, y: 2, w: 44, h: 56 },
  mover: { w: 12, h: 10 },
  path: {
    from: { x: 10, y: 42 },
    control: { x: 34, y: 2 },
    to: { x: 66, y: 22 },
  },
} as const;

/** Evening: a child on a bicycle rides along the road from left to right. */
export const EVENING_SCENE = {
  road: { y: 48, h: 7 },
  mover: { w: 18, h: 14 },
  path: {
    from: { x: 12, y: 41 },
    to: { x: 86, y: 41 },
  },
} as const;

/** 0 to 1. Only whole accepted repetitions move the scene, and never past the target. */
export function sceneProgress(accepted: number, target: number): number {
  'worklet';
  if (!(target > 0) || !(accepted > 0)) return 0;
  return Math.min(1, Math.floor(accepted) / target);
}

/**
 * How many taps take the bird all the way to the tree when a dua has no verified repeat target.
 * This is only a picture: it is not a number of repetitions, and reaching the tree does not mean
 * the dua is complete.
 */
export const GARDEN_STEPS = 10;

/**
 * 0 to 1 for the Daily Azkar garden. With a verified target the bird reaches the tree exactly at
 * the target. Without one it moves one GARDEN_STEPS step per tap and rests in the tree after that.
 */
export function gardenProgress(count: number, target: number | null): number {
  'worklet';
  if (!(count > 0)) return 0;
  const steps = target !== null && target > 0 ? target : GARDEN_STEPS;
  return Math.min(1, Math.floor(count) / steps);
}

function lerp(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

/** A point on a quadratic curve. */
export function pointOnQuadratic(from: ScenePoint, control: ScenePoint, to: ScenePoint, t: number): ScenePoint {
  'worklet';
  const k = Math.min(1, Math.max(0, t));
  const a = { x: lerp(from.x, control.x, k), y: lerp(from.y, control.y, k) };
  const b = { x: lerp(control.x, to.x, k), y: lerp(control.y, to.y, k) };
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) };
}

/** Centre of the moving figure, in box units, at progress `t`. */
export function moverPoint(kind: SceneKind, t: number): ScenePoint {
  'worklet';
  if (kind === 'morning-bird') {
    const { from, control, to } = MORNING_SCENE.path;
    return pointOnQuadratic(from, control, to, t);
  }
  const { from, to } = EVENING_SCENE.path;
  const k = Math.min(1, Math.max(0, t));
  return { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) };
}

export function moverSize(kind: SceneKind): { w: number; h: number } {
  'worklet';
  return kind === 'morning-bird' ? MORNING_SCENE.mover : EVENING_SCENE.mover;
}

/** Points along the path, for the faint guide dots drawn behind the figure. */
export function guidePoints(kind: SceneKind, count = 9): ScenePoint[] {
  return Array.from({ length: count }, (_, index) => moverPoint(kind, index / (count - 1)));
}

/**
 * Where frame `index` sits in a sprite sheet laid out in rows of `columns` frames, in sheet
 * pixels. The index wraps, so a looping clock can be passed straight in.
 */
export function frameOffset(
  index: number,
  frames: number,
  columns: number,
  frameWidth: number,
  frameHeight: number,
): { x: number; y: number } {
  'worklet';
  const total = Math.max(1, Math.floor(frames));
  const wrapped = ((Math.floor(index) % total) + total) % total;
  const cols = Math.max(1, Math.floor(columns));
  return { x: (wrapped % cols) * frameWidth, y: Math.floor(wrapped / cols) * frameHeight };
}
