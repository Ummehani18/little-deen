import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { DecorativeBackground } from '@/components/design/decorative-background';
import { PrimaryButton } from '@/components/design/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

type LittleDeenSplashProps = {
  error?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
};

export function LittleDeenSplash({ error, onRetry, retrying = false }: LittleDeenSplashProps) {
  return (
    <DecorativeBackground>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeIn.duration(650)} style={styles.content}>
          <View style={styles.brandMark} accessibilityLabel="Little Deen crescent logo">
            <View style={styles.crescent} />
            <View style={styles.crescentCutout} />
            <View style={styles.logoStar} />
          </View>
          <ThemedText style={styles.brandName}>Little Deen</ThemedText>
          <ThemedText style={styles.tagline}>Turning Screen Time into Deen Time</ThemedText>

          <View
            accessible
            accessibilityLabel="A moonlit garden with a mosque dome, lanterns, and growing plants"
            style={styles.illustration}>
            <View style={styles.skyMoon} />
            <View style={styles.starOne} />
            <View style={styles.starTwo} />
            <View style={styles.minaretLeft}>
              <View style={styles.minaretCap} />
            </View>
            <View style={styles.minaretRight}>
              <View style={styles.minaretCap} />
            </View>
            <View style={styles.mosque}>
              <View style={styles.dome} />
              <View style={styles.mosqueDoor} />
            </View>
            <View style={styles.gardenHillBack} />
            <View style={styles.gardenHillFront} />
            <View style={styles.gardenPlantLeft}>
              <View style={styles.leaf} />
              <View style={[styles.leaf, styles.leafRight]} />
            </View>
            <View style={styles.gardenPlantRight}>
              <View style={styles.leaf} />
              <View style={[styles.leaf, styles.leafRight]} />
            </View>
            <View style={styles.lantern}>
              <View style={styles.lanternLight} />
            </View>
          </View>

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
          ) : (
            <ThemedText type="small" style={styles.loadingText}>
              Preparing your family’s garden…
            </ThemedText>
          )}
        </Animated.View>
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
  brandMark: {
    width: 72,
    height: 72,
    borderRadius: 25,
    backgroundColor: Palette.plum,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  crescent: {
    width: 34,
    height: 34,
    borderRadius: 18,
    backgroundColor: Palette.sunshine,
  },
  crescentCutout: {
    position: 'absolute',
    top: 16,
    left: 28,
    width: 29,
    height: 29,
    borderRadius: 15,
    backgroundColor: Palette.plum,
  },
  logoStar: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    top: 15,
    right: 16,
    backgroundColor: Palette.white,
  },
  brandName: {
    color: Palette.plum,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '900',
  },
  tagline: {
    color: Palette.plum,
    fontSize: 15,
    textAlign: 'center',
  },
  illustration: {
    width: '100%',
    height: 220,
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: '#E5F4F4',
    marginTop: 12,
    marginBottom: 8,
  },
  skyMoon: {
    position: 'absolute',
    width: 46,
    height: 46,
    top: 22,
    right: 42,
    borderRadius: 24,
    backgroundColor: Palette.sunshine,
  },
  starOne: {
    position: 'absolute',
    top: 32,
    left: 50,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.coral,
  },
  starTwo: {
    position: 'absolute',
    top: 68,
    right: 100,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Palette.lavender,
  },
  minaretLeft: {
    position: 'absolute',
    bottom: 82,
    left: 72,
    width: 24,
    height: 80,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: Palette.sky,
  },
  minaretRight: {
    position: 'absolute',
    bottom: 82,
    right: 72,
    width: 24,
    height: 80,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: Palette.coral,
  },
  minaretCap: {
    position: 'absolute',
    top: -12,
    left: 5,
    width: 14,
    height: 15,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    backgroundColor: Palette.plum,
  },
  mosque: {
    position: 'absolute',
    bottom: 63,
    left: '50%',
    marginLeft: -68,
    width: 136,
    height: 88,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Palette.lavender,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  dome: {
    position: 'absolute',
    top: -36,
    width: 82,
    height: 58,
    borderTopLeftRadius: 44,
    borderTopRightRadius: 44,
    backgroundColor: Palette.garden,
  },
  mosqueDoor: {
    width: 30,
    height: 44,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: Palette.plum,
  },
  gardenHillBack: {
    position: 'absolute',
    left: -30,
    right: -25,
    bottom: -50,
    height: 100,
    borderRadius: 80,
    backgroundColor: '#9BD0A8',
  },
  gardenHillFront: {
    position: 'absolute',
    left: 45,
    right: -40,
    bottom: -62,
    height: 105,
    borderRadius: 80,
    backgroundColor: '#65B889',
  },
  gardenPlantLeft: {
    position: 'absolute',
    left: 34,
    bottom: 33,
    width: 23,
    height: 43,
    borderLeftWidth: 3,
    borderColor: Palette.plum,
    alignItems: 'flex-start',
  },
  gardenPlantRight: {
    position: 'absolute',
    right: 31,
    bottom: 25,
    width: 23,
    height: 43,
    borderLeftWidth: 3,
    borderColor: Palette.plum,
    alignItems: 'flex-start',
  },
  leaf: {
    width: 15,
    height: 10,
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    backgroundColor: Palette.sunshine,
  },
  leafRight: {
    alignSelf: 'flex-end',
    transform: [{ rotate: '180deg' }],
    backgroundColor: Palette.peach,
  },
  lantern: {
    position: 'absolute',
    top: 75,
    left: '50%',
    marginLeft: -9,
    width: 18,
    height: 28,
    borderWidth: 2,
    borderColor: Palette.plum,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lanternLight: {
    width: 7,
    height: 13,
    borderRadius: 5,
    backgroundColor: Palette.sunshine,
  },
  errorBox: {
    width: '100%',
    gap: 14,
    marginTop: 14,
  },
  errorText: {
    color: '#9D3E40',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 21,
  },
  loadingText: {
    color: Palette.muted,
    marginTop: 4,
  },
});
