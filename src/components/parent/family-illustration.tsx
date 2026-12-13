import { Image, StyleSheet, useWindowDimensions } from 'react-native';

import { Palette } from '@/constants/theme';

/** The one shared family-learning illustration. Used by the Parent PIN screen and the dashboard. */
const FAMILY_LEARNING = require('../../../assets/images/parent-family-learning.png');

/** Width divided by height of the supplied image (1536 × 1024). */
const ASPECT_RATIO = 1536 / 1024;
/** ScreenShell pads the page by 18 on each side and caps it at 720. */
const PAGE_PADDING = 36;
const PAGE_MAX_WIDTH = 720;

/**
 * The illustration keeps its aspect ratio. Its height is capped by the screen height, so on a
 * short phone it stays small and the PIN pad below it remains in view.
 */
export function FamilyIllustration({ testID = 'parent-family-illustration' }: { testID?: string }) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const maxHeight = Math.min(260, Math.max(110, windowHeight * (windowHeight < 700 ? 0.18 : 0.24)));
  // Explicit sizes: on web an image with only an aspect ratio grows to the file's own height.
  const width = Math.floor(Math.min(windowWidth - PAGE_PADDING, PAGE_MAX_WIDTH, maxHeight * ASPECT_RATIO));
  const height = Math.floor(width / ASPECT_RATIO);
  return (
    <Image
      source={FAMILY_LEARNING}
      resizeMode="contain"
      fadeDuration={0}
      accessibilityLabel="A family sitting together and reading the Quran"
      testID={testID}
      style={[styles.image, { width, height }]}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    alignSelf: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surfaceMint,
  },
});
