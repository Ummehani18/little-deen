import { router, useLocalSearchParams, type Href } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { VoiceSettingsSheet } from '@/components/settings/voice-settings-sheet';
import { AyahLearning } from '@/components/surah/ayah-learning';
import { RecitationBar } from '@/components/surah/recitation-bar';
import { useSurahRecitation } from '@/components/surah/use-surah-recitation';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { getSurah, JUZ_AMMA } from '@/content/surahs';
import { useJuzAmma } from '@/hooks/use-juz-amma';
import { useProgress } from '@/providers/progress-provider';
import { loadSurahLesson, type ContentResult, type SurahLesson } from '@/services/quran/content-services';

export default function SurahLearningScreen() {
  const { number } = useLocalSearchParams<{ number: string }>();
  const juz = useJuzAmma();
  // The API's names when they are loaded; the bundled entry otherwise. Both have the same verse count.
  const info = juz.surahs.find((surah) => surah.number === Number(number)) ?? getSurah(Number(number));
  const { progress, status, saveAyahPracticed, saveReadingPosition } = useProgress();
  const [loaded, setLoaded] = useState<{ key: string; result: ContentResult<SurahLesson> } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [voicesOpen, setVoicesOpen] = useState(false);

  const surahNumber = info?.number;
  const requestKey = `${surahNumber}:${attempt}`;
  const content: ContentResult<SurahLesson> | 'loading' =
    loaded && loaded.key === requestKey ? loaded.result : 'loading';
  useEffect(() => {
    if (surahNumber === undefined) return;
    let cancelled = false;
    loadSurahLesson(surahNumber).then(
      (result) => {
        if (!cancelled) setLoaded({ key: requestKey, result });
      },
      () => {
        if (!cancelled)
          setLoaded({ key: requestKey, result: { status: 'error', message: 'The Surah could not be loaded.' } });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [surahNumber, requestKey]);

  const lesson = content !== 'loading' && content.status === 'ready' ? content.data : null;
  const recitation = useSurahRecitation(lesson);

  const handlePracticed = useCallback(
    (ayah: number) =>
      saveAyahPracticed({
        surah: info!.number,
        ayah,
        ayahCount: info!.ayahCount,
        title: `Surah ${info!.englishName}`,
      }),
    [info, saveAyahPracticed],
  );
  const ayahCount = info?.ayahCount ?? 0;
  const handlePosition = useCallback(
    (ayah: number) => {
      if (surahNumber === undefined) return;
      // Best effort: a position that cannot be saved only means the Surah reopens elsewhere.
      void saveReadingPosition({ surah: surahNumber, ayah, ayahCount }).catch(() => undefined);
    },
    [surahNumber, ayahCount, saveReadingPosition],
  );

  const settingsButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Voice settings"
      onPress={() => setVoicesOpen(true)}
      hitSlop={4}
      style={({ pressed }) => [styles.gear, pressed && styles.gearPressed]}
      testID="surah-settings-button">
      <SymbolView
        name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }}
        size={22}
        weight="bold"
        tintColor={Palette.barkBrown}
      />
    </Pressable>
  );
  const trailing = (
    <View style={styles.trailing}>
      {settingsButton}
      <DatesBadge />
    </View>
  );

  if (!info) {
    return (
      <ScreenShell title="Surah Learning" backHref={'/surah' as Href} trailing={<DatesBadge />} background="sprout">
        <ThemedText style={styles.muted}>This Surah could not be found.</ThemedText>
      </ScreenShell>
    );
  }

  const saved = progress.surahs[String(info.number)];
  const practised = saved?.practised.length ?? 0;
  const position = JUZ_AMMA.findIndex((surah) => surah.number === info.number);
  const previous = position > 0 ? juz.surahs[position - 1] : undefined;
  const next = position >= 0 && position < juz.surahs.length - 1 ? juz.surahs[position + 1] : undefined;

  return (
    <ScreenShell
      title={info.englishName}
      eyebrow={`SURAH ${info.number} · ${info.ayahCount} AYAHS`}
      backHref={'/surah' as Href}
      trailing={trailing}
      background="sprout"
      footer={<RecitationBar session={recitation.session} state={recitation.state} />}
      testID="surah-page">
      <View style={styles.infoCard} testID="surah-info-card">
        <ThemedText type="arabic" style={styles.arabicName} testID="surah-info-arabic">
          {info.arabicName}
        </ThemedText>
        <ThemedText style={styles.infoName}>{info.englishName}</ThemedText>
        <ThemedText style={styles.infoMeaning}>{info.meaning}</ThemedText>
        <ThemedText style={styles.infoMeta} testID="surah-info-meta">
          Surah {info.number} · {info.ayahCount} ayahs · {info.revelation}
        </ThemedText>
        <View style={styles.infoDivider} />
        <ThemedText style={styles.infoProgress} testID="surah-progress">
          {practised} of {info.ayahCount} ayahs practised
          {saved?.completed ? ' · Completed' : ''}
        </ThemedText>
      </View>

      {content === 'loading' || status === 'loading' ? (
        <ThemedText style={styles.muted} testID="surah-loading">
          Loading the Surah…
        </ThemedText>
      ) : content.status === 'ready' ? (
        <AyahLearning
          key={`${info.number}:${status}`}
          info={info}
          lesson={content.data}
          progress={saved}
          onPracticed={handlePracticed}
          onPositionChange={handlePosition}
          recitation={recitation}
        />
      ) : content.status === 'unavailable' ? (
        <View style={styles.notice} testID="surah-unavailable">
          <ThemedText style={styles.noticeTitle}>This Surah is not ready yet</ThemedText>
          <ThemedText type="small" style={styles.noticeBody}>
            Please come back a little later.
          </ThemedText>
        </View>
      ) : (
        <View style={styles.notice} testID="surah-error">
          <ThemedText style={styles.noticeTitle}>Something went wrong</ThemedText>
          <ThemedText type="small" style={styles.noticeBody}>
            {content.message}
          </ThemedText>
          <PrimaryButton
            tone="brand"
            onPress={() => setAttempt((count) => count + 1)}
            accessibilityLabel="Try loading the Surah again">
            Try again
          </PrimaryButton>
        </View>
      )}

      <View style={styles.surahNav}>
        {previous ? (
          <SecondaryButton
            accessibilityLabel={`Previous Surah, ${previous.englishName}`}
            onPress={() => router.replace(`/surah/${previous.number}` as Href)}
            style={styles.surahNavButton}
            labelStyle={styles.surahNavLabel}>
            {`‹ ${previous.englishName}`}
          </SecondaryButton>
        ) : (
          <View style={styles.surahNavButton} />
        )}
        {next ? (
          <SecondaryButton
            accessibilityLabel={`Next Surah, ${next.englishName}`}
            onPress={() => router.replace(`/surah/${next.number}` as Href)}
            style={styles.surahNavButton}
            labelStyle={styles.surahNavLabel}>
            {`${next.englishName} ›`}
          </SecondaryButton>
        ) : (
          <View style={styles.surahNavButton} />
        )}
      </View>

      <VoiceSettingsSheet visible={voicesOpen} onClose={() => setVoicesOpen(false)} />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  muted: { color: Palette.textSecondary },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gear: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  gearPressed: { backgroundColor: Palette.canvasSecondary },
  // Warm bark brown with ivory text: textOnBark 7.8:1, textOnBarkMuted 5.6:1.
  infoCard: {
    gap: 2,
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: Palette.barkBrown,
  },
  arabicName: { color: Palette.textOnBark, fontSize: 32, lineHeight: 56, textAlign: 'center' },
  infoName: { color: Palette.textOnBark, fontSize: 20, lineHeight: 26, fontWeight: '900', textAlign: 'center' },
  infoMeaning: { color: Palette.textOnBarkMuted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  infoMeta: { color: Palette.textOnBarkMuted, fontSize: 13, lineHeight: 18, fontWeight: '700', textAlign: 'center' },
  infoDivider: { alignSelf: 'stretch', height: 1, marginVertical: 8, backgroundColor: Palette.barkBrownLight },
  infoProgress: { color: Palette.textOnBark, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  notice: {
    gap: 8,
    padding: 18,
    borderRadius: 22,
    backgroundColor: Palette.canvas,
  },
  noticeTitle: { color: Palette.textPrimary, fontSize: 17, fontWeight: '900' },
  noticeBody: { color: Palette.textSecondary, lineHeight: 20 },
  surahNav: { flexDirection: 'row', gap: 10 },
  surahNavButton: { flex: 1, minHeight: 44, paddingHorizontal: 10 },
  surahNavLabel: { fontSize: 14 },
});
