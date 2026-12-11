import { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { Palette } from '@/constants/theme';

import { TREE_FINAL, TREE_MARK, TREE_SPRITES } from './tree-art';
import { PARTS, type PartSpec, type Phase } from './tree-spec';

/**
 * The Little Deen brand tree: a seed in soil that grows into a full, leafy tree.
 *
 * The tree is a stack of small illustrated layers (soil, stem, trunk, branches, leaves,
 * leaf clusters and so on) drawn by `scripts/generate-brand-art.mjs`. Each layer is placed
 * and timed by `tree-spec.ts` and animated here with Reanimated, using only transforms and
 * opacity so it runs on the UI thread.
 *
 * `progress` runs from 0 (seed) to 1 (finished tree). Without `progress` the finished tree
 * is shown as a single pre-composed image, which is what the static logo uses. `sway` is an
 * optional value from -1 to 1 that moves the foliage like a light breeze.
 */

type BrandTreeProps = {
  size: number;
  /** 0 to 1. Omit for the finished, static tree. */
  progress?: SharedValue<number>;
  /** -1 to 1. A gentle breeze for the foliage once the tree has grown. */
  sway?: SharedValue<number>;
  /** Draw the sun, flowers and sparkles. Turned off for small marks. */
  detailed?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

const BASIC_PARTS = PARTS.filter((part) => !part.detail);

function clamp01(value: number) {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

function segment(p: number, start: number, end: number) {
  'worklet';
  return clamp01((p - start) / (end - start));
}

/** Smooth ease-out, or the same with a very small overshoot for a gentle spring. */
function ease(kind: 'out' | 'back' | undefined, t: number) {
  'worklet';
  if (kind === 'back') {
    const c1 = 1.1;
    return 1 + (c1 + 1) * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  const inverse = 1 - t;
  return 1 - inverse * inverse * inverse;
}

/** Value of a sequence of phases at progress `p`. Later phases take over once they start. */
function phased(phases: readonly Phase[], p: number) {
  'worklet';
  let value = phases[0]![2];
  for (let i = 0; i < phases.length; i++) {
    const phase = phases[i]!;
    if (p >= phase[0]) {
      value = phase[2] + (phase[3] - phase[2]) * ease('out', segment(p, phase[0], phase[1]));
    }
  }
  return value;
}

type PartProps = {
  spec: PartSpec;
  u: number;
  progress: SharedValue<number>;
  sway: SharedValue<number>;
  onError: () => void;
};

function Part({ spec, u, progress, sway, onError }: PartProps) {
  const {
    start,
    end,
    rotate = 0,
    rotateFrom = rotate,
    scaleFrom = 0,
    opacityFrom = 0,
    mirror = false,
    exit,
    sway: swayAmount = 0,
    scaleX,
    scaleY,
    pulse = 0,
    wiggle = 0,
    hop,
  } = spec;

  const animatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const t = ease(spec.ease, segment(p, start, end));
    const uniform = scaleFrom + (1 - scaleFrom) * t;
    const pulseScale = pulse ? 1 + pulse * Math.sin(Math.PI * segment(p, start, end)) : 1;
    const wiggleWindow = segment(p, 0.02, 0.12);
    const degrees =
      rotateFrom +
      (rotate - rotateFrom) * t +
      (wiggle ? wiggle * Math.sin(wiggleWindow * Math.PI * 4) * (1 - wiggleWindow) : 0) +
      sway.get() * swayAmount;
    const fadeOut = exit ? ease('out', segment(p, exit[0], exit[1])) : 0;
    return {
      opacity: (opacityFrom + (1 - opacityFrom) * Math.min(1, t * 4)) * (1 - fadeOut),
      transform: [
        { translateX: hop ? hop[0] * t * u : 0 },
        { translateY: hop ? -hop[1] * Math.sin(Math.PI * t) * u : 0 },
        { rotate: `${degrees}deg` },
        { scaleX: (mirror ? -1 : 1) * (scaleX ? phased(scaleX, p) : uniform) },
        { scaleY: (scaleY ? phased(scaleY, p) : uniform) * pulseScale },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: spec.x * u,
          top: spec.y * u,
          width: spec.w * u,
          height: spec.h * u,
          transformOrigin: `${spec.origin[0] * 100}% ${spec.origin[1] * 100}%`,
        },
        animatedStyle,
      ]}>
      <Image
        source={TREE_SPRITES[spec.sprite]}
        resizeMode="stretch"
        fadeDuration={0}
        onError={onError}
        style={{ width: '100%', height: '100%' }}
      />
    </Animated.View>
  );
}

export function BrandTree({
  size,
  progress,
  sway,
  detailed = true,
  accessibilityLabel = 'Little Deen logo, a small tree growing',
  testID,
}: BrandTreeProps) {
  const finished = useSharedValue(1);
  const calm = useSharedValue(0);
  const [failed, setFailed] = useState(false);
  const handleError = useCallback(() => setFailed(true), []);
  const p = progress ?? finished;
  const u = size / 100;

  // The finished tree settles into place with a very small scale at the end.
  const settleStyle = useAnimatedStyle(() => {
    const t = ease('out', segment(p.get(), 0.78, 1));
    return { transform: [{ scale: 0.97 + 0.03 * t }] };
  });

  const frame = { width: size, height: size };

  if (failed) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={frame}>
        <FallbackSprout size={size} />
      </View>
    );
  }

  if (!progress) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        style={frame}>
        <Image
          source={detailed ? TREE_FINAL : TREE_MARK}
          resizeMode="contain"
          fadeDuration={0}
          onError={handleError}
          style={frame}
        />
      </View>
    );
  }

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[frame, { transformOrigin: '50% 100%' }, settleStyle]}>
      {(detailed ? PARTS : BASIC_PARTS).map((spec) => (
        <Part
          key={spec.key}
          spec={spec}
          u={u}
          progress={p}
          sway={sway ?? calm}
          onError={handleError}
        />
      ))}
    </Animated.View>
  );
}

/** Shown only if an illustration cannot be loaded: a small sprout on a mound of soil. */
function FallbackSprout({ size }: { size: number }) {
  const u = size / 100;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: 18 * u,
          top: 78 * u,
          width: 64 * u,
          height: 20 * u,
          borderTopLeftRadius: 32 * u,
          borderTopRightRadius: 32 * u,
          backgroundColor: Palette.canvasSecondary,
          borderWidth: 1,
          borderColor: Palette.border,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 48 * u,
          top: 48 * u,
          width: 4 * u,
          height: 34 * u,
          borderRadius: 2 * u,
          backgroundColor: Palette.brandPrimary,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 50 * u,
          top: 44 * u,
          width: 22 * u,
          height: 12 * u,
          borderTopLeftRadius: 12 * u,
          borderBottomRightRadius: 12 * u,
          backgroundColor: Palette.leafGreen,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 28 * u,
          top: 52 * u,
          width: 22 * u,
          height: 12 * u,
          borderTopRightRadius: 12 * u,
          borderBottomLeftRadius: 12 * u,
          backgroundColor: Palette.leafGreenDark,
        }}
      />
    </View>
  );
}
