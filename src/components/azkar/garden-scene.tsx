import { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { TREE_MARK } from '@/components/brand/tree-art';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

import { SCENE_ART, type SpriteSheet } from './scene-art';
import { MORNING_SCENE, SCENE_BOX, frameOffset, gardenProgress, moverPoint } from './scene-spec';

/** How long the bird takes to glide one step closer, like a step of the splash tree growing. */
const STEP_MS = 650;
const HOP_MS = 220;

type GardenSceneProps = {
  /** This dua's count today. The bird's place always comes from this number. */
  count: number;
  /** A verified repeat target, or null. */
  target: number | null;
  testID?: string;
};

/**
 * The Daily Azkar garden: a bird flies from the left towards the tree as the child counts.
 *
 * Built like the splash tree and the existing Morning scene: a 100-unit box scaled to the width,
 * the finished brand tree image, and Reanimated values moved with transforms only. The bird's
 * position is `gardenProgress(count, target)`, so it is the same on every render and cannot run
 * ahead of the count. Each new tap adds a small hop and a wing flap. When the bird is in the
 * tree, the tree sways gently, like the splash screen's breeze.
 */
export function GardenScene({ count, target, testID = 'garden-scene' }: GardenSceneProps) {
  const [width, setWidth] = useState(0);
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(gardenProgress(count, target));
  const hop = useSharedValue(0);
  const clock = useSharedValue(0);
  const sway = useSharedValue(0);
  const art = SCENE_ART.morningBird;
  const value = gardenProgress(count, target);
  const perched = value >= 1;
  const reachedTarget = target !== null && count >= target;

  useEffect(() => {
    if (reduceMotion) {
      progress.set(value);
      return;
    }
    progress.set(withTiming(value, { duration: STEP_MS, easing: Easing.inOut(Easing.cubic) }));
    if (count > 0) {
      hop.set(withSequence(withTiming(1, { duration: HOP_MS, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: HOP_MS, easing: Easing.in(Easing.quad) })));
      if (art) {
        const next = Math.ceil(clock.get() / art.frames) * art.frames + 4 * art.frames;
        clock.set(withTiming(next, { duration: 4 * art.frames * art.frameDurationMs, easing: Easing.linear }));
      }
    }
    // Only a change of the count moves the bird.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, value, reduceMotion]);

  useEffect(() => {
    if (!perched || reduceMotion) {
      cancelAnimation(sway);
      sway.set(withTiming(0, { duration: 300 }));
      return;
    }
    sway.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(sway);
  }, [perched, reduceMotion, sway]);

  const u = width / SCENE_BOX.w;
  const size = { w: 14, h: 14 };
  const { tree } = MORNING_SCENE;
  const birdStyle = useAnimatedStyle(() => {
    const point = moverPoint('morning-bird', progress.get());
    return {
      transform: [
        { translateX: (point.x - size.w / 2) * u },
        { translateY: (point.y - size.h / 2 - hop.get() * 4) * u },
      ],
    };
  });
  const treeStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(sway.get() - 0.5) * 2.4}deg` }],
  }));

  const label = reachedTarget
    ? `The bird reached the tree. ${count} of ${target}.`
    : perched
      ? `The bird is resting in the tree. Counted ${count} ${count === 1 ? 'time' : 'times'}.`
      : `The bird is flying to the tree. Counted ${count} ${count === 1 ? 'time' : 'times'}.`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={styles.box}
      testID={testID}>
      {width > 0 ? (
        <>
          <View style={[styles.hill, { left: -10 * u, right: -10 * u, top: 48 * u, height: 30 * u, borderRadius: 40 * u }]} />
          <Animated.View
            style={[
              styles.tree,
              { left: tree.x * u, top: tree.y * u, width: tree.w * u, height: tree.h * u, transformOrigin: 'bottom' },
              treeStyle,
            ]}>
            <Image source={TREE_MARK} resizeMode="contain" fadeDuration={0} style={{ width: tree.w * u, height: tree.h * u }} testID="garden-tree" />
          </Animated.View>
          <Animated.View style={[styles.bird, { width: size.w * u, height: size.h * u }, birdStyle]} testID="garden-bird">
            {art ? <Frames sheet={art} side={size.w * u} clock={clock} /> : null}
          </Animated.View>
        </>
      ) : null}
      {perched ? (
        <View style={styles.badge} testID={reachedTarget ? 'garden-target-reached' : 'garden-perched'}>
          <ThemedText style={styles.badgeText}>
            {reachedTarget ? 'Mashallah! The bird reached the tree.' : 'The bird is resting in the tree.'}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

/** One frame of the bird's sprite sheet, chosen by `clock`. */
function Frames({ sheet, side, clock }: { sheet: SpriteSheet; side: number; clock: SharedValue<number> }) {
  const scale = side / Math.max(sheet.frameWidth, sheet.frameHeight);
  const rows = Math.ceil(sheet.frames / sheet.columns);
  const style = useAnimatedStyle(() => {
    const offset = frameOffset(clock.get(), sheet.frames, sheet.columns, sheet.frameWidth, sheet.frameHeight);
    return { transform: [{ translateX: -offset.x * scale }, { translateY: -offset.y * scale }] };
  });
  return (
    <View style={{ width: sheet.frameWidth * scale, height: sheet.frameHeight * scale, overflow: 'hidden' }}>
      <Animated.View style={[{ width: sheet.columns * sheet.frameWidth * scale, height: rows * sheet.frameHeight * scale }, style]}>
        <Image source={sheet.source} resizeMode="stretch" fadeDuration={0} style={{ width: '100%', height: '100%' }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    aspectRatio: SCENE_BOX.w / SCENE_BOX.h,
    overflow: 'hidden',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  hill: { position: 'absolute', backgroundColor: Palette.surfaceMint },
  tree: { position: 'absolute' },
  bird: { position: 'absolute', left: 0, top: 0 },
  badge: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 8,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Palette.overlayCanvas,
  },
  badgeText: { color: Palette.barkBrown, fontSize: 14, fontWeight: '900', textAlign: 'center' },
});
