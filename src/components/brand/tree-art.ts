import type { ImageSourcePropType } from 'react-native';

import type { SpriteId } from './tree-spec';

/**
 * The illustrated layers of the brand tree, drawn by `scripts/generate-brand-art.mjs`.
 * Metro needs literal `require` calls, so every file is listed here.
 */
export const TREE_SPRITES: Record<SpriteId, ImageSourcePropType> = {
  glow: require('../../assets/images/brand/tree/glow.webp'),
  soil: require('../../assets/images/brand/tree/soil.webp'),
  lip: require('../../assets/images/brand/tree/lip.webp'),
  seed: require('../../assets/images/brand/tree/seed.webp'),
  crumb: require('../../assets/images/brand/tree/crumb.webp'),
  stem: require('../../assets/images/brand/tree/stem.webp'),
  trunk: require('../../assets/images/brand/tree/trunk.webp'),
  branch: require('../../assets/images/brand/tree/branch.webp'),
  'leaf-sprout': require('../../assets/images/brand/tree/leaf-sprout.webp'),
  'leaf-a': require('../../assets/images/brand/tree/leaf-a.webp'),
  'leaf-b': require('../../assets/images/brand/tree/leaf-b.webp'),
  'leaf-c': require('../../assets/images/brand/tree/leaf-c.webp'),
  'foliage-1': require('../../assets/images/brand/tree/foliage-1.webp'),
  'foliage-2': require('../../assets/images/brand/tree/foliage-2.webp'),
  'foliage-3': require('../../assets/images/brand/tree/foliage-3.webp'),
  canopy: require('../../assets/images/brand/tree/canopy.webp'),
  sparkle: require('../../assets/images/brand/tree/sparkle.webp'),
  'flower-pink': require('../../assets/images/brand/tree/flower-pink.webp'),
  'flower-cream': require('../../assets/images/brand/tree/flower-cream.webp'),
};

/** The finished tree as one image, for static logos. */
export const TREE_FINAL = require('../../assets/images/brand/tree/tree-final.webp') as ImageSourcePropType;
/** The finished tree without sun, flowers and sparkles, for small logos. */
export const TREE_MARK = require('../../assets/images/brand/tree/tree-mark.webp') as ImageSourcePropType;
