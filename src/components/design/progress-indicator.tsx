import { StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';

import { ThemedText } from '../themed-text';

type ProgressIndicatorProps = {
  completed: number;
  total: number;
};

export function ProgressIndicator({ completed, total }: ProgressIndicatorProps) {
  const safeTotal = Math.max(0, total);
  const safeCompleted = Math.min(Math.max(0, completed), safeTotal);
  const label =
    safeTotal === 0
      ? 'Your learning progress will appear after your first activity.'
      : `${safeCompleted} of ${safeTotal} activities completed`;

  return (
    <View
      accessibilityRole={safeTotal > 0 ? 'progressbar' : undefined}
      accessibilityLabel={safeTotal > 0 ? label : undefined}
      accessibilityValue={
        safeTotal > 0 ? { min: 0, max: safeTotal, now: safeCompleted } : undefined
      }
      style={styles.container}>
      <View style={styles.copy}>
        <ThemedText style={styles.title}>Your journey</ThemedText>
        <ThemedText type="small" style={styles.description}>
          {label}
        </ThemedText>
      </View>
      {safeTotal > 0 ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(safeCompleted / safeTotal) * 100}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
    borderRadius: 22,
    backgroundColor: Palette.surfaceMint,
    padding: 18,
  },
  copy: {
    gap: 5,
  },
  title: {
    color: Palette.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  description: {
    color: Palette.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  track: {
    height: 10,
    overflow: 'hidden',
    borderRadius: 5,
    backgroundColor: Palette.surface,
  },
  fill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: Palette.brandPrimary,
  },
});
