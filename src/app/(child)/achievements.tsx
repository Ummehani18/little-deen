import { Image, StyleSheet, View } from 'react-native';

import { StreakCalendar } from '@/components/achievements/streak-calendar';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useProgress } from '@/providers/progress-provider';
import { toDateKey } from '@/services/progress/date-keys';
import { getLevelProgress, LEVELS } from '@/services/progress/levels';
import { getStreak, getTotalDates } from '@/services/progress/progress-model';

const DATES_IMAGE = require('../../assets/images/learn/objects/dates.webp');

export default function AchievementsScreen() {
  const { progress } = useProgress();
  const total = getTotalDates(progress);
  const level = getLevelProgress(total);
  const today = toDateKey(new Date());
  const streak = getStreak(progress, today);

  return (
    <ScreenShell title="Achievements" eyebrow="LITTLE DEEN" withTabBar background="sprout" testID="achievements-page">
      <View style={styles.statRow} testID="achievement-stats">
        <View style={styles.statCard} testID="dates-card">
          <Image source={DATES_IMAGE} resizeMode="contain" fadeDuration={0} style={styles.statImage} />
          <ThemedText style={styles.statLabel}>YOUR DATES</ThemedText>
          <ThemedText style={styles.statValue} testID="dates-total">
            {total}
          </ThemedText>
          <ThemedText type="small" style={styles.statNote}>
            Points earned for finishing activities.
          </ThemedText>
        </View>

        <View style={styles.statCard} testID="streak-card">
          <ThemedText aria-hidden style={styles.statEmoji}>
            🌱
          </ThemedText>
          <ThemedText style={styles.statLabel}>LEARNING STREAK</ThemedText>
          <ThemedText style={styles.statValue} testID="streak-count">
            {streak.current} {streak.current === 1 ? 'day' : 'days'}
          </ThemedText>
          <ThemedText type="small" style={styles.statNote}>
            {streak.current > 0
              ? 'Lovely! Learning on days in a row.'
              : 'Learn something today to start a new streak.'}
            {streak.longest > streak.current ? ` Longest: ${streak.longest} days.` : ''}
          </ThemedText>
        </View>
      </View>

      <View style={styles.card} testID="level-card">
        <ThemedText style={styles.cardKicker}>LEVEL {level.current.level} OF {LEVELS.length}</ThemedText>
        <ThemedText style={styles.levelName} testID="level-name">
          {level.current.name}
        </ThemedText>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: 100, now: Math.round(level.fraction * 100) }}
          style={styles.track}>
          <View style={[styles.fill, { width: `${level.fraction * 100}%` }]} />
        </View>
        <ThemedText type="small" style={styles.muted} testID="level-remaining">
          {level.next
            ? `${level.remaining} more ${level.remaining === 1 ? 'Date' : 'Dates'} to reach ${level.next.name}`
            : 'You have reached the top level. Keep learning!'}
        </ThemedText>
      </View>

      <StreakCalendar progress={progress} today={today} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  statRow: { flexDirection: 'row', alignItems: 'stretch', gap: 10 },
  statCard: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    gap: 4,
    padding: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    // Warm cream, the same for both cards, so they stand out on the Sprout Land green.
    backgroundColor: Palette.canvas,
  },
  statImage: { width: 44, height: 44 },
  statEmoji: { fontSize: 32, lineHeight: 44 },
  statLabel: { color: Palette.brandPrimary, fontSize: 10, fontWeight: '800', letterSpacing: 0.8 },
  statValue: { color: Palette.textPrimary, fontSize: 26, lineHeight: 32, fontWeight: '900' },
  statNote: { color: Palette.textSecondary, lineHeight: 18 },
  card: {
    gap: 8,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  cardKicker: { color: Palette.brandPrimary, fontSize: 11, fontWeight: '800', letterSpacing: 1.1 },
  levelName: { color: Palette.textPrimary, fontSize: 22, lineHeight: 28, fontWeight: '900' },
  track: {
    height: 12,
    overflow: 'hidden',
    borderRadius: 6,
    backgroundColor: Palette.canvasSecondary,
  },
  fill: { height: '100%', borderRadius: 6, backgroundColor: Palette.brandPrimary },
  muted: { color: Palette.textSecondary, lineHeight: 20 },
});
