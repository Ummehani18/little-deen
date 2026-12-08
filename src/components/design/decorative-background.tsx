import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette } from '@/constants/theme';

type DecorativeBackgroundProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
}>;

export function DecorativeBackground({ children, style }: DecorativeBackgroundProps) {
  return (
    <View style={[styles.container, style]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={styles.sun} />
        <View style={styles.starOne} />
        <View style={styles.starTwo} />
        <View style={styles.gardenBand} />
        <View style={styles.gardenBandBack} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.cream,
    overflow: 'hidden',
  },
  sun: {
    position: 'absolute',
    top: -45,
    right: -28,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: Palette.sunshine,
    opacity: 0.16,
  },
  starOne: {
    position: 'absolute',
    top: 168,
    right: 30,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Palette.coral,
  },
  starTwo: {
    position: 'absolute',
    top: 205,
    right: 80,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.sky,
  },
  gardenBand: {
    position: 'absolute',
    left: -50,
    right: -50,
    bottom: -90,
    height: 190,
    borderRadius: 140,
    backgroundColor: Palette.mint,
    opacity: 0.65,
  },
  gardenBandBack: {
    position: 'absolute',
    left: -80,
    right: -70,
    bottom: -118,
    height: 190,
    borderRadius: 140,
    backgroundColor: Palette.garden,
    opacity: 0.12,
  },
});
