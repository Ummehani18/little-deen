import { useEffect, useState } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { TREE_MARK } from '@/components/brand/tree-art';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

import { SCENE_ART, type SpriteSheet } from './scene-art';
import {
  EVENING_SCENE,
  MORNING_SCENE,
  SCENE_BOX,
  frameOffset,
  guidePoints,
  moverPoint,
  moverSize,
  sceneProgress,
  type SceneKind,
} from './scene-spec';

/** How long the figure takes to glide from one accepted count to the next. */
const STEP_MS = 700;

type RecitationSceneProps = {
  kind: SceneKind;
  /** Accepted repetitions so far: by voice, or by tap where voice is not available. */
  count: number;
  target: number;
  testID?: string;
};

/**
 * The Morning bird-and-tree scene and the Evening bicycle scene.
 *
 * Built like the splash tree: a 100-unit box scaled to the width, still layers for the
 * background, and one Reanimated `progress` value that moves the figure with transforms only.
 * `progress` is always `count / target`. It changes only when the count changes, so the figure
 * cannot move ahead of the accepted repetitions.
 */
export function RecitationScene({ kind, count, target, testID }: RecitationSceneProps) {
  const [width, setWidth] = useState(0);
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(sceneProgress(count, target));
  const clock = useSharedValue(0);
  const art = kind === 'morning-bird' ? SCENE_ART.morningBird : SCENE_ART.eveningRider;

  useEffect(() => {
    const value = sceneProgress(count, target);
    if (reduceMotion) {
      progress.set(value);
      return;
    }
    progress.set(withTiming(value, { duration: STEP_MS, easing: Easing.inOut(Easing.cubic) }));
    if (art) {
      // Play whole frame cycles while the figure travels, then rest.
      const cycles = Math.max(1, Math.round(STEP_MS / (art.frames * art.frameDurationMs)));
      const next = Math.ceil(clock.get() / art.frames) * art.frames + cycles * art.frames;
      clock.set(withTiming(next, { duration: cycles * art.frames * art.frameDurationMs, easing: Easing.linear }));
    }
  }, [count, target, reduceMotion, progress, clock, art]);

  const u = width / SCENE_BOX.w;
  const size = moverSize(kind);
  const moverStyle = useAnimatedStyle(() => {
    const point = moverPoint(kind, progress.get());
    return {
      transform: [
        { translateX: (point.x - size.w / 2) * u },
        { translateY: (point.y - size.h / 2) * u },
      ],
    };
  });

  const complete = target > 0 && count >= target;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        kind === 'morning-bird'
          ? `The bird is flying to the tree. ${count} of ${target}.`
          : `The bicycle is riding along the road. ${count} of ${target}.`
      }
      accessibilityValue={{ min: 0, max: target, now: count }}
      onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width)}
      style={styles.box}
      testID={testID ?? `scene-${kind}`}>
      {width > 0 ? (
        <>
          {kind === 'morning-bird' ? <MorningBackdrop u={u} /> : <EveningBackdrop u={u} />}
          {guidePoints(kind).map((point, index) => (
            <View
              key={index}
              style={[styles.guide, { left: point.x * u - 1.5, top: point.y * u - 1.5 }]}
            />
          ))}
          <Animated.View
            style={[styles.mover, { width: size.w * u, height: size.h * u }, moverStyle]}
            testID={`${kind}-mover`}>
            {art ? (
              <SpriteFrames sheet={art} width={size.w * u} height={size.h * u} clock={clock} />
            ) : (
              <PlaceholderFigure kind={kind} size={size.h * u} />
            )}
          </Animated.View>
        </>
      ) : null}
      {complete ? (
        <View style={styles.doneBadge} testID="scene-complete">
          <ThemedText style={styles.doneText}>
            {kind === 'morning-bird' ? 'The bird reached the tree!' : 'You reached the end of the ride!'}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

function MorningBackdrop({ u }: { u: number }) {
  const { tree } = MORNING_SCENE;
  return (
    <>
      <View style={[styles.hill, { left: -10 * u, right: -10 * u, top: 48 * u, height: 30 * u, borderRadius: 40 * u }]} />
      <Image
        source={TREE_MARK}
        resizeMode="contain"
        fadeDuration={0}
        style={{ position: 'absolute', left: tree.x * u, top: tree.y * u, width: tree.w * u, height: tree.h * u }}
        testID="scene-tree"
      />
    </>
  );
}

function EveningBackdrop({ u }: { u: number }) {
  const { road } = EVENING_SCENE;
  return (
    <>
      <View style={[styles.sun, { right: 10 * u, top: 6 * u, width: 16 * u, height: 16 * u, borderRadius: 8 * u }]} />
      <View style={[styles.hill, { left: -12 * u, width: 70 * u, top: 30 * u, height: 40 * u, borderRadius: 35 * u }]} />
      <View style={[styles.hillBack, { right: -14 * u, width: 66 * u, top: 34 * u, height: 40 * u, borderRadius: 33 * u }]} />
      <View style={[styles.road, { left: 0, right: 0, top: road.y * u, height: road.h * u }]} />
    </>
  );
}

/** Stands in for the bird or rider until the approved sprite sheet is added in `scene-art.ts`. */
function PlaceholderFigure({ kind, size }: { kind: SceneKind; size: number }) {
  return (
    <View style={styles.placeholderWrap}>
      <View
        style={[
          styles.placeholder,
          { width: size, height: size, borderRadius: size / 2 },
          kind === 'evening-ride' && styles.placeholderEvening,
        ]}
      />
    </View>
  );
}

/** Shows one frame of a sprite sheet, chosen by `clock`, without stretching the frame. */
function SpriteFrames({
  sheet,
  width,
  height,
  clock,
}: {
  sheet: SpriteSheet;
  width: number;
  height: number;
  clock: SharedValue<number>;
}) {
  // Keep the frame's proportions inside the figure box.
  const scale = Math.min(width / sheet.frameWidth, height / sheet.frameHeight);
  const rows = Math.ceil(sheet.frames / sheet.columns);
  const frameStyle = useAnimatedStyle(() => {
    const offset = frameOffset(clock.get(), sheet.frames, sheet.columns, sheet.frameWidth, sheet.frameHeight);
    return { transform: [{ translateX: -offset.x * scale }, { translateY: -offset.y * scale }] };
  });
  return (
    <View style={{ width: sheet.frameWidth * scale, height: sheet.frameHeight * scale, overflow: 'hidden' }}>
      <Animated.View style={[{ width: sheet.columns * sheet.frameWidth * scale, height: rows * sheet.frameHeight * scale }, frameStyle]}>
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
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  hill: { position: 'absolute', backgroundColor: Palette.surfaceMint },
  hillBack: { position: 'absolute', backgroundColor: Palette.leafGreenLight, opacity: 0.55 },
  sun: { position: 'absolute', backgroundColor: Palette.achievement, opacity: 0.55 },
  road: { position: 'absolute', backgroundColor: Palette.canvasSecondary, borderTopWidth: 1, borderColor: Palette.border },
  guide: { position: 'absolute', width: 3, height: 3, borderRadius: 1.5, backgroundColor: Palette.borderStrong },
  mover: { position: 'absolute', left: 0, top: 0 },
  placeholderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholder: {
    borderWidth: 3,
    borderColor: Palette.surface,
    backgroundColor: Palette.brandPrimary,
  },
  placeholderEvening: { backgroundColor: Palette.actionPrimary },
  doneBadge: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 8,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Palette.overlayCanvas,
  },
  doneText: { color: Palette.brandPrimary, fontSize: 14, fontWeight: '900', textAlign: 'center' },
});
