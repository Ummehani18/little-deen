/**
 * Layout and timing of the illustrated Little Deen tree.
 *
 * This file is plain data with no imports, so both the app (`brand-tree.tsx`) and the art
 * generator (`scripts/generate-brand-art.mjs`) read it. The generator draws each sprite
 * and the finished-tree images from these numbers, which keeps the animated splash and
 * the static logo identical.
 *
 * Geometry is in a 100 x 100 box that is scaled to the rendered size. Timing is in
 * `progress` units, where 0 is the seed and 1 is the finished tree.
 */

export const SPRITES = {
  glow: { w: 46, h: 46 },
  soil: { w: 84, h: 24 },
  lip: { w: 46, h: 9 },
  seed: { w: 9, h: 6.5 },
  crumb: { w: 5, h: 4 },
  stem: { w: 7.5, h: 34 },
  trunk: { w: 22, h: 52 },
  branch: { w: 24, h: 20 },
  'leaf-sprout': { w: 12, h: 8 },
  'leaf-a': { w: 15, h: 9 },
  'leaf-b': { w: 15, h: 9 },
  'leaf-c': { w: 15, h: 9 },
  'foliage-1': { w: 26, h: 20 },
  'foliage-2': { w: 26, h: 20 },
  'foliage-3': { w: 26, h: 20 },
  canopy: { w: 66, h: 52 },
  sparkle: { w: 6, h: 6 },
  'flower-pink': { w: 7, h: 12 },
  'flower-cream': { w: 6, h: 11 },
} as const;

export type SpriteId = keyof typeof SPRITES;

/** `[start, end, from, to]`: a value that eases from `from` to `to` inside the window. */
export type Phase = readonly [number, number, number, number];

export type PartSpec = {
  key: string;
  sprite: SpriteId;
  /** Top-left of the sprite and its size, in box units. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Pivot for growing and rotating, as a fraction of the sprite. */
  origin: readonly [number, number];
  /** Flips the sprite horizontally around its pivot. */
  mirror?: boolean;
  /** Final rotation in degrees. */
  rotate?: number;
  /** Window in which the piece fades in and grows. */
  start: number;
  end: number;
  /** Uniform growth from this scale (0 grows from nothing). `1` means no growth. */
  scaleFrom?: number;
  /** Rotation at the start of the window, so leaves unfold. */
  rotateFrom?: number;
  /** Opacity before the window. Parts that are always visible use 1. */
  opacityFrom?: number;
  ease?: 'out' | 'back';
  /** Window in which the piece fades away again. Such parts are not in the finished tree. */
  exit?: readonly [number, number];
  /** Breeze: degrees of rotation at full sway. */
  sway?: number;
  /** Drawn only on larger, detailed renderings. */
  detail?: boolean;
  /** Separate vertical and horizontal growth, used by the stem and trunk. */
  scaleY?: readonly Phase[];
  scaleX?: readonly Phase[];
  /** Soil movement: extra vertical scale at the middle of the window. */
  pulse?: number;
  /** A small shake of the seed, in degrees. */
  wiggle?: number;
  /** A hop in box units: sideways distance and height. */
  hop?: readonly [number, number];
};

type Place = Pick<PartSpec, 'x' | 'y' | 'w' | 'h' | 'origin'>;

/**
 * Places a sprite `w` wide so that its pivot (`ox`, `oy` as fractions of the sprite) sits
 * at the point (`ax`, `ay`) of the box.
 */
function place(sprite: SpriteId, w: number, ax: number, ay: number, ox = 0.5, oy = 0.5): Place {
  const h = (w * SPRITES[sprite].h) / SPRITES[sprite].w;
  return { x: ax - ox * w, y: ay - oy * h, w, h, origin: [ox, oy] };
}

const BRANCH_PIVOT = [22.5 / 24, 19.6 / 20] as const;

function leaf(
  key: string,
  sprite: 'leaf-a' | 'leaf-b' | 'leaf-c' | 'leaf-sprout',
  w: number,
  ax: number,
  ay: number,
  rotate: number,
  start: number,
  extra: Partial<PartSpec> = {},
): PartSpec {
  return {
    key,
    sprite,
    ...place(sprite, w, ax, ay, 0, 1),
    rotate,
    rotateFrom: rotate + (extra.mirror ? -50 : 50),
    start,
    end: start + 0.14,
    ease: 'back',
    ...extra,
  };
}

/** Drawn first to last, so later parts sit in front. */
export const PARTS: readonly PartSpec[] = [
  // Sunlight behind the tree.
  {
    key: 'glow',
    sprite: 'glow',
    ...place('glow', 46, 77, 19),
    start: 0.84,
    end: 1,
    scaleFrom: 0.7,
    detail: true,
  },

  // Stage 1: soil and seed.
  {
    key: 'soil',
    sprite: 'soil',
    ...place('soil', 84, 50, 100, 0.5, 1),
    start: 0.06,
    end: 0.2,
    scaleFrom: 1,
    opacityFrom: 1,
    pulse: 0.035,
  },
  {
    key: 'flower-pink',
    sprite: 'flower-pink',
    ...place('flower-pink', 7, 24.5, 83.4, 0.5, 1),
    start: 0.84,
    end: 0.95,
    ease: 'back',
    detail: true,
  },
  {
    key: 'flower-cream',
    sprite: 'flower-cream',
    ...place('flower-cream', 6, 75, 83.6, 0.5, 1),
    start: 0.87,
    end: 0.98,
    ease: 'back',
    detail: true,
  },
  {
    key: 'seed',
    sprite: 'seed',
    ...place('seed', 9, 50, 85.1, 0.5, 1),
    start: 0,
    end: 0.06,
    scaleFrom: 0.5,
    wiggle: 7,
    exit: [0.16, 0.3],
  },

  // Stage 2 and 3: the stem grows, then thickens.
  {
    key: 'stem',
    sprite: 'stem',
    ...place('stem', 7.5, 50, 86, 0.5, 1),
    start: 0.1,
    end: 0.28,
    scaleFrom: 1,
    scaleY: [
      [0.1, 0.28, 0, 0.62],
      [0.3, 0.5, 0.62, 1],
    ],
    scaleX: [[0.3, 0.5, 1, 1.6]],
    exit: [0.52, 0.68],
  },

  // Stage 4: branches extend from the trunk. They are drawn behind it, so they emerge from its sides.
  {
    key: 'branch-l1',
    sprite: 'branch',
    ...place('branch', 20.5, 49.2, 66.2, BRANCH_PIVOT[0], BRANCH_PIVOT[1]),
    rotate: -3,
    start: 0.52,
    end: 0.66,
    scaleFrom: 0,
  },
  {
    key: 'branch-r1',
    sprite: 'branch',
    ...place('branch', 20.5, 50.8, 66.2, BRANCH_PIVOT[0], BRANCH_PIVOT[1]),
    mirror: true,
    rotate: 3,
    start: 0.54,
    end: 0.68,
    scaleFrom: 0,
  },
  {
    key: 'branch-l2',
    sprite: 'branch',
    ...place('branch', 16, 49.4, 56.4, BRANCH_PIVOT[0], BRANCH_PIVOT[1]),
    rotate: 2,
    start: 0.56,
    end: 0.7,
    scaleFrom: 0,
  },
  {
    key: 'branch-r2',
    sprite: 'branch',
    ...place('branch', 16, 50.6, 56.4, BRANCH_PIVOT[0], BRANCH_PIVOT[1]),
    mirror: true,
    rotate: -2,
    start: 0.58,
    end: 0.72,
    scaleFrom: 0,
  },

  // Stage 4: the stem turns into a trunk.
  {
    key: 'trunk',
    sprite: 'trunk',
    ...place('trunk', 22, 50, 90, 0.5, 1),
    start: 0.46,
    end: 0.58,
    scaleFrom: 1,
    scaleY: [[0.46, 0.7, 0.62, 1]],
  },

  // Soil in front of the stem and trunk, so they look planted.
  {
    key: 'lip',
    sprite: 'lip',
    ...place('lip', 46, 50, 91.4, 0.5, 1),
    start: 0,
    end: 0.01,
    scaleFrom: 1,
    opacityFrom: 1,
  },
  {
    key: 'crumb-l',
    sprite: 'crumb',
    ...place('crumb', 5, 46, 84, 0.5, 1),
    start: 0.1,
    end: 0.24,
    scaleFrom: 0.6,
    hop: [-7, 9],
    exit: [0.18, 0.25],
  },
  {
    key: 'crumb-r',
    sprite: 'crumb',
    ...place('crumb', 4, 54, 84, 0.5, 1),
    start: 0.12,
    end: 0.26,
    scaleFrom: 0.6,
    hop: [6, 7],
    exit: [0.2, 0.27],
  },

  // Stage 2: two small leaves unfold at the top of the sprout.
  leaf('sprout-r', 'leaf-sprout', 12, 50.2, 66, -8, 0.22, { exit: [0.66, 0.8] }),
  leaf('sprout-l', 'leaf-sprout', 12, 49.8, 66, 8, 0.24, { mirror: true, exit: [0.66, 0.8] }),

  // Stage 3: more leaves grow from points along the stem.
  leaf('young-1r', 'leaf-a', 15, 50.6, 58.5, -20, 0.36, { exit: [0.66, 0.8] }),
  leaf('young-1l', 'leaf-a', 15, 49.4, 58.5, 20, 0.38, { mirror: true, exit: [0.66, 0.8] }),
  leaf('young-2r', 'leaf-b', 14, 50.5, 53, -30, 0.43, { exit: [0.66, 0.8] }),
  leaf('young-2l', 'leaf-b', 14, 49.5, 53, 30, 0.45, { mirror: true, exit: [0.66, 0.8] }),
  leaf('young-top', 'leaf-c', 11, 50, 52.5, -78, 0.47, { exit: [0.66, 0.8] }),

  // Stage 5: the canopy fills in behind the leaf clusters.
  {
    key: 'canopy',
    sprite: 'canopy',
    ...place('canopy', 72, 50, 57, 0.5, 1),
    start: 0.66,
    end: 0.88,
    scaleFrom: 0.55,
    sway: 0.6,
  },

  // Leaf clusters grow on the branches, low to high.
  cluster('f1', 'foliage-1', 22, 28, 49, 0.6, 0.74, 1.4),
  cluster('f2', 'foliage-2', 20, 72, 49, 0.62, 0.76, -1.2),
  cluster('f3', 'foliage-3', 18, 33, 35, 0.66, 0.8, 1.6),
  cluster('f4', 'foliage-1', 20, 67, 34, 0.68, 0.82, -1.5, true),
  cluster('f5', 'foliage-2', 22, 42, 21.5, 0.72, 0.86, 1.8),
  cluster('f6', 'foliage-3', 20, 58, 20.5, 0.74, 0.88, -1.7, true),
  cluster('f7', 'foliage-1', 26, 50, 28, 0.76, 0.9, 1.2),

  // Single leaves along the edge of the crown.
  rim('rim-1', 'leaf-b', 12, 22, 44, 10, 0.78, true),
  rim('rim-2', 'leaf-a', 12, 24, 34, 30, 0.8, true),
  rim('rim-3', 'leaf-c', 12, 32, 22, 40, 0.82, true),
  rim('rim-4', 'leaf-b', 12, 42, 14, 34, 0.84, true),
  rim('rim-5', 'leaf-a', 12, 58, 14, -34, 0.84, false),
  rim('rim-6', 'leaf-c', 12, 66, 22, -35, 0.82, false),
  rim('rim-7', 'leaf-b', 12, 74, 33, -22, 0.8, false),
  rim('rim-8', 'leaf-a', 12, 79, 44, -8, 0.78, false),

  // Sparkles.
  sparkle('sparkle-1', 14, 24, 0.88),
  sparkle('sparkle-2', 88, 52, 0.91),
  sparkle('sparkle-3', 24, 7, 0.93),
  sparkle('sparkle-4', 10, 60, 0.95),
];

function cluster(
  key: string,
  sprite: 'foliage-1' | 'foliage-2' | 'foliage-3',
  w: number,
  ax: number,
  ay: number,
  start: number,
  end: number,
  sway: number,
  mirror = false,
): PartSpec {
  return {
    key,
    sprite,
    ...place(sprite, w, ax, ay, 0.5, 0.85),
    mirror,
    start,
    end,
    scaleFrom: 0,
    sway,
  };
}

function rim(
  key: string,
  sprite: 'leaf-a' | 'leaf-b' | 'leaf-c',
  w: number,
  ax: number,
  ay: number,
  rotate: number,
  start: number,
  mirror: boolean,
): PartSpec {
  return leaf(key, sprite, w, ax, ay, rotate, start, { mirror, sway: mirror ? 2 : -2 });
}

function sparkle(key: string, ax: number, ay: number, start: number): PartSpec {
  return {
    key,
    sprite: 'sparkle',
    ...place('sparkle', 5, ax, ay),
    start,
    end: start + 0.08,
    scaleFrom: 0.2,
    rotateFrom: -40,
    detail: true,
  };
}
