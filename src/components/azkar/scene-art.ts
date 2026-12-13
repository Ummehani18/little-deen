import type { ImageSourcePropType } from 'react-native';

/**
 * Artwork for the recitation scenes. THIS IS THE PLACE TO ADD THE FINAL SPRITE SHEETS.
 *
 * Both figures are still `null`: no approved bird or bicycle-rider artwork exists yet. Until it
 * is added, the scene shows a simple round marker that moves along the same path, so the
 * interaction can be built and tested. The tree is the existing brand tree image and is not
 * part of this file.
 *
 * A sprite sheet is one image with equal-sized frames in rows, read left to right, top to
 * bottom. To add one:
 *  1. Put the file in `src/assets/images/azkar/scenes/`, for example `morning-bird.webp`.
 *  2. Fill in its entry below with the frame size in pixels, the frame count, the number of
 *     columns and the time each frame is shown.
 *  3. Keep every frame the same size, with the figure in the same place in each frame, so the
 *     figure does not jump. Draw the bird facing right and the rider riding to the right.
 * The scene keeps the frame proportions, plays the frames while the figure moves to its next
 * position, and rests on frame 0 otherwise.
 */
export type SpriteSheet = {
  source: ImageSourcePropType;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  columns: number;
  frameDurationMs: number;
};

export const SCENE_ART: { morningBird: SpriteSheet | null; eveningRider: SpriteSheet | null } = {
  // Drawn by scripts/generate-garden-bird.mjs: wings up, wings down.
  morningBird: {
    source: require('../../assets/images/azkar/scenes/garden-bird.webp'),
    frameWidth: 256,
    frameHeight: 256,
    frames: 2,
    columns: 2,
    frameDurationMs: 140,
  },
  eveningRider: null,
};
