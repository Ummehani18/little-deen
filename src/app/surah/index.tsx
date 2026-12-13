import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { SecondaryButton } from '@/components/design/secondary-button';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJuzAmma } from '@/hooks/use-juz-amma';
import { useProgress } from '@/providers/progress-provider';

export default function SurahListScreen() {
  const { progress } = useProgress();
  const juz = useJuzAmma();
  const surahs = juz.surahs;
  const completed = surahs.filter((surah) => progress.surahs[String(surah.number)]?.completed).length;

  return (
    <ScreenShell
      title="Surah Learning"
      eyebrow="JUZ AMMA"
      description={`All ${surahs.length} Surahs of Juz Amma. ${completed} completed.`}
      backHref="/home"
      trailing={<DatesBadge />}
      background="sprout"
      testID="surah-list-page">
      {juz.status === 'error' ? (
        <View style={styles.notice} testID="surah-list-offline">
          <ThemedText type="small" style={styles.noticeText}>
            The Surah names could not be refreshed from the Quran service. Your saved list is shown.
          </ThemedText>
          <SecondaryButton onPress={juz.retry}>Try again</SecondaryButton>
        </View>
      ) : null}
      <View style={styles.list}>
        {surahs.map((surah) => {
          const saved = progress.surahs[String(surah.number)];
          const practised = saved?.practised.length ?? 0;
          const done = saved?.completed === true;
          const action = done ? 'Review' : practised > 0 ? 'Continue' : 'Start';
          return (
            <Pressable
              key={surah.number}
              testID={`surah-card-${surah.number}`}
              accessibilityRole="button"
              accessibilityLabel={`Surah ${surah.englishName}, number ${surah.number}, ${surah.ayahCount} ayahs. ${practised} of ${surah.ayahCount} practised. ${action}.`}
              onPress={() => router.push(`/surah/${surah.number}` as Href)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
              <View style={[styles.number, done && styles.numberDone]}>
                <ThemedText style={[styles.numberText, done && styles.numberTextDone]}>
                  {done ? '✓' : surah.number}
                </ThemedText>
              </View>
              <View style={styles.copy}>
                <View style={styles.names}>
                  <ThemedText style={styles.english}>{surah.englishName}</ThemedText>
                  <ThemedText type="arabic" style={styles.arabic}>
                    {surah.arabicName}
                  </ThemedText>
                </View>
                <ThemedText style={styles.meta}>
                  {surah.meaning} · {surah.ayahCount} ayahs
                </ThemedText>
                <View style={styles.progressRow}>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(practised / surah.ayahCount) * 100}%` }]} />
                  </View>
                  <ThemedText style={styles.progressText}>
                    {practised}/{surah.ayahCount}
                  </ThemedText>
                </View>
              </View>
              <View style={styles.action}>
                <ThemedText style={styles.actionText}>{action}</ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  notice: {
    gap: 8,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  noticeText: { color: Palette.textSecondary, lineHeight: 19 },
  card: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  pressed: { opacity: 0.8 },
  number: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMint,
  },
  numberDone: { backgroundColor: Palette.barkBrown },
  numberText: { color: Palette.brandPrimary, fontSize: 14, lineHeight: 18, fontWeight: '900' },
  numberTextDone: { color: Palette.textOnBark },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  names: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  english: { flexShrink: 1, color: Palette.textPrimary, fontSize: 16, fontWeight: '900' },
  arabic: { color: Palette.textPrimary, fontSize: 18, lineHeight: 30 },
  meta: { color: Palette.textSecondary, fontSize: 12, lineHeight: 16 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: {
    flex: 1,
    height: 6,
    overflow: 'hidden',
    borderRadius: 3,
    backgroundColor: Palette.canvasSecondary,
  },
  fill: { height: '100%', borderRadius: 3, backgroundColor: Palette.barkBrown },
  progressText: { color: Palette.textSecondary, fontSize: 11, fontWeight: '700' },
  action: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Palette.barkBrown,
  },
  // textOnBark on barkBrown is 7.8:1.
  actionText: { color: Palette.textOnBark, fontSize: 12, fontWeight: '800' },
});
