import { useEffect } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { BrandTree } from '@/components/brand/brand-tree';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { PrimaryButton } from '@/components/design/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

/**
 * The tree grows in this time. It stays under the 3.5 second minimum splash time in
 * app/index.tsx, so the animation never delays session restoration or routing.
 */
const GROW_DURATION_MS = 3000;
/** A light breeze starts moving the leaves as the tree finishes growing. */
const BREEZE_DELAY_MS = 2600;

type LittleDeenSplashProps = {
  /** Called once, when the tree, title and tagline are all fully shown. */
  onSequenceComplete?: () => void;
  error?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
};

export function LittleDeenSplash({
  onSequenceComplete,
  error,
  onRetry,
  retrying = false,
}: LittleDeenSplashProps) {
  const { width } = useWindowDimensions();
  const treeSize = Math.round(Math.min(Math.max(width - 96, 160), 240));
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);
  const sway = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      onSequenceComplete?.();
      return;
    }
    const completeTimer = setTimeout(() => onSequenceComplete?.(), GROW_DURATION_MS);
    progress.set(withTiming(1, { duration: GROW_DURATION_MS, easing: Easing.linear }));
    sway.set(
      withDelay(
        BREEZE_DELAY_MS,
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }),
          withRepeat(withTiming(-1, { duration: 1800, easing: Easing.inOut(Easing.sin) }), -1, true),
        ),
      ),
    );
    return () => {
      clearTimeout(completeTimer);
      cancelAnimation(progress);
      cancelAnimation(sway);
    };
  }, [onSequenceComplete, progress, sway, reduceMotion]);

  const titleStyle = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (progress.get() - 0.78) / 0.22));
    return { opacity: t, transform: [{ translateY: (1 - t) * 8 }] };
  });

  return (
    <DecorativeBackground variant="sprout" showSun={false}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <BrandTree size={treeSize} progress={progress} sway={sway} testID="splash-brand-tree" />
          <Animated.View style={[styles.titleBlock, titleStyle]}>
            <ThemedText style={styles.brandName}>Little Deen</ThemedText>
            <ThemedText style={styles.tagline}>Growing with Goodness</ThemedText>
          </Animated.View>

          {error ? (
            <View style={styles.errorBox}>
              <ThemedText accessibilityRole="alert" style={styles.errorText}>
                {error}
              </ThemedText>
              {onRetry ? (
                <PrimaryButton loading={retrying} onPress={onRetry}>
                  Try again
                </PrimaryButton>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </DecorativeBackground>
  );
}
const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  content: {
    width: '100%',
    maxWidth: 390,
    alignItems: 'center',
    gap: 10,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  brandName: {
    color: Palette.brandPrimary,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
  },
  tagline: {
    color: Palette.textPrimary,
    fontSize: 15,
    textAlign: 'center',
  },
  errorBox: {
    width: '100%',
    gap: 14,
    marginTop: 14,
  },
  errorText: {
    color: Palette.feedbackErrorText,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
  },
});
