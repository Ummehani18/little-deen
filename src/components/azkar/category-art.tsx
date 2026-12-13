import { useEffect } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Palette } from '@/constants/theme';
import type { AzkarCategoryId } from '@/content/azkar';

/**
 * The illustration on each Daily Azkar category card, drawn by `scripts/generate-azkar-art.mjs`.
 * Each category has its own picture. These are card pictures only; the recitation animations
 * are in `recitation-scene.tsx`.
 */
const CATEGORY_ART: Record<AzkarCategoryId, { base: ImageSourcePropType; layer?: ImageSourcePropType; tint: string; label: string }> = {
  morning: {
    base: require('../../assets/images/azkar/morning.webp'),
    tint: Palette.canvasSecondary,
    label: 'A sun rising over green hills',
  },
  evening: {
    base: require('../../assets/images/azkar/evening.webp'),
    layer: require('../../assets/images/azkar/evening-bird.webp'),
    tint: Palette.surfaceLavender,
    label: 'A sun setting behind the hills, with a small bird',
  },
  'after-salah': {
    base: require('../../assets/images/azkar/after-salah.webp'),
    tint: Palette.surfaceMint,
    label: 'A prayer mat',
  },
  'before-sleeping': {
    base: require('../../assets/images/azkar/before-sleeping.webp'),
    tint: Palette.surfaceSky,
    label: 'A cosy bed under the moon and stars',
  },
};

type CategoryArtProps = { category: AzkarCategoryId; size: number; testID?: string };

/**
 * A category picture on its tinted tile. The Evening bird is a separate layer on the same
 * 100-unit grid, moved gently with Reanimated like the splash layers. With reduced motion it
 * stays still.
 */
export function CategoryArt({ category, size, testID }: CategoryArtProps) {
  const art = CATEGORY_ART[category];
  const inner = Math.round(size * 0.86);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={art.label}
      style={[styles.tile, { width: size, height: size, backgroundColor: art.tint }]}
      testID={testID}>
      <View style={{ width: inner, height: inner }}>
        {/* Explicit sizes, like the splash layers: an absolutely filled image does not paint on web. */}
        <Image source={art.base} resizeMode="contain" fadeDuration={0} style={{ width: inner, height: inner }} />
        {art.layer ? <DriftingLayer source={art.layer} size={inner} /> : null}
      </View>
    </View>
  );
}

function DriftingLayer({ source, size }: { source: ImageSourcePropType; size: number }) {
  const reduceMotion = useReducedMotion();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) {
      phase.set(0);
      return;
    }
    phase.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(phase);
  }, [phase, reduceMotion]);
  const u = size / 100;
  const style = useAnimatedStyle(() => ({
    // A small, slow glide: 2 units across and 1.6 units up and down.
    transform: [{ translateX: (phase.get() - 0.5) * 2 * u }, { translateY: Math.sin(phase.get() * Math.PI) * -1.6 * u }],
  }));
  return (
    <Animated.View style={[styles.layer, { width: size, height: size }, style]}>
      <Image source={source} resizeMode="contain" fadeDuration={0} style={{ width: size, height: size }} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', borderRadius: 20, overflow: 'hidden' },
  layer: { position: 'absolute', left: 0, top: 0 },
});
