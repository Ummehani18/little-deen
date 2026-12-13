import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette, ScreenColors } from '@/constants/theme';

type DecorativeBackgroundProps = PropsWithChildren<{
  /**
   * `parent` uses the Soft Sand background of the parent area. `sprout` fills the whole screen
   * with the Sprout Land green, for the child Home screen and the splash screen only.
   */
  variant?: 'child' | 'parent' | 'sprout';
  /** The large pale circle in the top-right corner. Turned off on the child Home screen. */
  showSun?: boolean;
  style?: StyleProp<ViewStyle>;
}>;

export function DecorativeBackground({
  children,
  variant = 'child',
  showSun = true,
  style,
}: DecorativeBackgroundProps) {
  return (
    <View
      style={[
        styles.container,
        variant === 'parent' && styles.parentContainer,
        variant === 'sprout' && styles.sproutContainer,
        style,
      ]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {showSun ? <View style={styles.sun} /> : null}
        <View style={styles.starOne} />
        <View style={styles.starTwo} />
        {variant === 'sprout' ? null : <View style={styles.gardenBand} />}
        <View style={styles.gardenBandBack} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.canvas,
    overflow: 'hidden',
  },
  parentContainer: {
    backgroundColor: Palette.canvasSecondary,
  },
  sproutContainer: {
    backgroundColor: ScreenColors.sproutLand.background,
  },
  sun: {
    position: 'absolute',
    top: -45,
    right: -28,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Palette.canvasAlternate,
    opacity: 0.7,
  },
  starOne: {
    position: 'absolute',
    top: 168,
    right: 30,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.accentLavender,
  },
  starTwo: {
    position: 'absolute',
    top: 205,
    right: 80,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.accentBlue,
  },
  gardenBand: {
    position: 'absolute',
    left: -50,
    right: -50,
    bottom: -90,
    height: 190,
    borderRadius: 140,
    backgroundColor: Palette.surfaceMint,
    opacity: 0.65,
  },
  gardenBandBack: {
    position: 'absolute',
    left: -80,
    right: -70,
    bottom: -118,
    height: 190,
    borderRadius: 140,
    backgroundColor: Palette.brandPrimary,
    opacity: 0.08,
  },
});
