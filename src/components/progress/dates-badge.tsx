import { Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useProgress } from '@/providers/progress-provider';
import { getTotalDates } from '@/services/progress/progress-model';

const DATES_IMAGE = require('../../assets/images/learn/objects/dates.webp');

/** The child's total Dates, shown as a small chip. */
export function DatesBadge() {
  const { progress } = useProgress();
  const total = getTotalDates(progress);
  return (
    <View
      accessible
      accessibilityLabel={`${total} Dates`}
      testID="dates-badge"
      style={styles.badge}>
      <Image source={DATES_IMAGE} resizeMode="contain" fadeDuration={0} style={styles.image} />
      <ThemedText style={styles.value}>{total}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 20,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  image: { width: 28, height: 28 },
  value: {
    color: Palette.textPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
});
