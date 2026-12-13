import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { CompletionSummary } from '@/components/learn/completion-summary';
import { FeedbackBanner } from '@/components/learn/feedback-banner';
import { MeaningSpeech } from '@/components/surah/meaning-speech';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import type { SurahInfo } from '@/content/surahs';
import type { AyahPracticeResult, SurahProgress } from '@/services/progress/progress-model';
import type { SurahLesson } from '@/services/quran/content-services';
import type { RecitationSession, RecitationState } from '@/services/quran/recitation-session';
import { testContentActive } from '@/testing/test-hooks';

type AyahLearningProps = {
  info: SurahInfo;
  lesson: SurahLesson;
  progress: SurahProgress | undefined;
  onPracticed: (ayah: number) => Promise<AyahPracticeResult>;
  /** Called when the child moves to another ayah, so the position can be remembered. */
  onPositionChange?: (ayah: number) => void;
  recitation: { session: RecitationSession | null; state: RecitationState };
};

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toArabicDigits = (value: number) => String(value).replace(/\d/g, (digit) => ARABIC_DIGITS[Number(digit)]!);

/**
 * Reading one Surah. The Arabic flows as continuous text with a small number after each ayah,
 * like a printed Mushaf. Tapping an ayah selects it and plays that ayah's recitation; the Surah
 * then continues in order. The selected ayah's translation and the practice button sit below.
 *
 * Practice is only ever recorded by "I practised this ayah". Tapping, reading or listening never
 * changes practice progress or Dates. The text shown is exactly what the content source supplies.
 */
export function AyahLearning({ info, lesson, progress, onPracticed, onPositionChange, recitation }: AyahLearningProps) {
  const total = lesson.ayahs.length;
  const alreadyComplete = progress?.completed === true;
  const practised = new Set(progress?.practised ?? []);
  const { session, state: playback } = recitation;
  const { width, height } = useWindowDimensions();
  const wide = width >= 700;

  const firstUnpractised = Math.max(
    0,
    lesson.ayahs.findIndex((ayah) => !practised.has(ayah.ayah)),
  );
  // Reopening continues at the remembered ayah. Without one, a finished Surah opens in revision
  // mode from the first ayah and an unfinished one at the first ayah not yet practised.
  const remembered = lesson.ayahs.findIndex((entry) => entry.ayah === progress?.readingAyah);
  const [index, setIndex] = useState(remembered >= 0 ? remembered : alreadyComplete ? 0 : firstUnpractised);
  const [revising, setRevising] = useState(alreadyComplete);
  const [summary, setSummary] = useState<{ awarded: number; revision: boolean } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Complete Surah is the default. Switching only changes the layout: the selected ayah, the
  // recitation and progress are the same state in both views.
  const [mode, setMode] = useState<'surah' | 'cards'>('surah');

  const ayah = lesson.ayahs[Math.min(index, total - 1)]!;

  // Remember the position after each move, but not on opening: opening alone changes nothing.
  const openedAt = useRef(ayah.ayah);
  useEffect(() => {
    if (ayah.ayah === openedAt.current) return;
    openedAt.current = -1;
    onPositionChange?.(ayah.ayah);
  }, [ayah.ayah, onPositionChange]);

  // When the recitation moves on to the next ayah, the selection follows it. This adjusts state
  // while rendering, the React pattern for following a value from outside the component.
  const followTarget =
    playback.ayah !== null && (playback.status === 'loading' || playback.status === 'playing') ? playback.ayah : null;
  const [followed, setFollowed] = useState<number | null>(null);
  if (followTarget !== followed) {
    setFollowed(followTarget);
    const position = followTarget === null ? -1 : lesson.ayahs.findIndex((entry) => entry.ayah === followTarget);
    if (position >= 0 && position !== index) setIndex(position);
  }

  const listening = playback.status === 'loading' || playback.status === 'playing' || playback.status === 'paused';

  function tapAyah(position: number) {
    setMessage('');
    setIndex(position);
    session?.tapAyah(lesson.ayahs[position]!.ayah);
  }

  function goTo(position: number) {
    if (position < 0 || position >= total) return;
    setMessage('');
    setIndex(position);
    // While listening, moving on plays the new ayah; otherwise it only moves the selection.
    if (listening) void session?.playAyah(lesson.ayahs[position]!.ayah);
  }

  async function handlePracticed() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await onPracticed(ayah.ayah);
      const nextPractised = new Set([...practised, ayah.ayah]);
      if (result.completedNow) {
        session?.stop();
        setSummary({ awarded: result.awarded, revision: false });
      } else if (revising && index + 1 >= total) {
        session?.stop();
        setSummary({ awarded: 0, revision: true });
      } else if (index + 1 < total) {
        setIndex(index + 1);
      } else {
        // Last ayah reached but some earlier ones are still not practised.
        const missed = lesson.ayahs.findIndex((entry) => !nextPractised.has(entry.ayah));
        if (missed >= 0) {
          setIndex(missed);
          setMessage('Some earlier ayahs are still waiting. Let us practise those too.');
        }
      }
    } catch {
      setMessage('Your progress could not be saved. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function startRevision() {
    setSummary(null);
    setRevising(true);
    setIndex(0);
  }

  if (summary) {
    return (
      <CompletionSummary
        testID="surah-summary"
        tone="brand"
        activityName={`Surah ${info.englishName}`}
        image={require('../../assets/images/learn/objects/quran.webp')}
        learned={
          summary.revision
            ? `You revised all ${total} ayahs of Surah ${info.englishName}.`
            : `You practised all ${total} ayahs of Surah ${info.englishName}.`
        }
        answerTitle="Ayahs practised"
        answer={
          <ThemedText type="smallBold" style={styles.summaryValue}>
            {total} of {total} ayahs · 100%
          </ThemedText>
        }
        datesEarned={summary.awarded}
        message={summary.revision ? 'Lovely revision! Keep going.' : 'Mashallah! You finished this Surah.'}
        doneLabel="Back to Surahs"
        onDone={() => router.dismissTo('/surah' as Href)}
        replayLabel="Revise this Surah"
        onReplay={startRevision}
      />
    );
  }

  const practisedCount = practised.size;
  const arabicSize = wide ? { fontSize: 34, lineHeight: 72 } : { fontSize: 28, lineHeight: 60 };
  // The Arabic scrolls inside its own area, so a long Surah never makes the page very long.
  // Small phones keep room for the controls above it; tall screens get a taller reading area.
  const readerHeight = Math.round(Math.max(260, Math.min(height * 0.55, 560)));
  const isPlayingAyah = (ayahNumber: number) =>
    playback.ayah === ayahNumber && playback.status !== 'idle' && playback.status !== 'error';

  return (
    <View style={styles.wrapper} testID="ayah-learning">
      <View accessibilityRole="tablist" style={styles.modes} testID="surah-view-modes">
        <ModeButton label="Complete Surah" selected={mode === 'surah'} onPress={() => setMode('surah')} testID="mode-surah" />
        <ModeButton label="Ayah Cards" selected={mode === 'cards'} onPress={() => setMode('cards')} testID="mode-cards" />
      </View>

      {testContentActive() ? <FeedbackBanner kind="retry" message="TEST CONTENT. This is placeholder text used by automated tests. It is not real Azkar or Quran." testID="test-content-banner" /> : null}
      {revising ? <FeedbackBanner kind="hint" message="Revision: your Dates and progress are safe." /> : null}

      <View style={styles.practice} testID="practice-bar">
        <View style={styles.practiceHeader}>
          <View style={styles.practiceCopy}>
            <ThemedText style={styles.panelTitle} testID="selected-ayah-title">
              Ayah {ayah.ayah}
              {practised.has(ayah.ayah) ? ' · practised ✓' : ''}
            </ThemedText>
            <ThemedText style={styles.progressText} testID="ayah-progress">
              Ayah {ayah.ayah} of {total} · {practisedCount} practised
            </ThemedText>
          </View>
          <View style={styles.stepper}>
            <SecondaryButton
              onPress={() => goTo(index - 1)}
              disabled={index <= 0}
              accessibilityLabel="Previous ayah"
              style={styles.step}
              labelStyle={styles.stepLabel}>
              ‹ Back
            </SecondaryButton>
            <SecondaryButton
              onPress={() => goTo(index + 1)}
              disabled={index >= total - 1}
              accessibilityLabel="Next ayah"
              style={styles.step}
              labelStyle={styles.stepLabel}>
              Next ›
            </SecondaryButton>
          </View>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: total, now: practisedCount }}
          style={styles.track}>
          <View style={[styles.fill, { width: `${(practisedCount / total) * 100}%` }]} />
        </View>
        {message ? <FeedbackBanner kind="retry" message={message} /> : null}
        <PrimaryButton tone="brand" onPress={handlePracticed} loading={busy} testID="practise-ayah">
          I practised this ayah
        </PrimaryButton>
      </View>

      <ThemedText style={styles.hint} testID="recitation-hint">
        Tap an ayah to hear it recited by a Quran reciter.
      </ThemedText>

      {mode === 'surah' ? (
        <View style={[styles.reader, { height: readerHeight }]} testID="surah-reader">
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator
            style={styles.readerScroll}
            contentContainerStyle={[styles.readerContent, wide && styles.readerContentWide]}
            testID="surah-reader-scroll">
            <ThemedText type="arabic" style={[styles.arabic, arabicSize]} testID="surah-reader-text">
              {lesson.ayahs.map((entry, position) => {
                const isSelected = position === index;
                const isPlaying = isPlayingAyah(entry.ayah);
                return (
                  <Text
                    key={entry.ayah}
                    testID={`ayah-${entry.ayah}`}
                    accessibilityRole="button"
                    accessibilityLabel={`Ayah ${entry.ayah}${practised.has(entry.ayah) ? ', practised' : ''}${isPlaying ? ', playing' : ''}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => tapAyah(position)}
                    suppressHighlighting
                    style={[isSelected && styles.ayahSelected, isPlaying && styles.ayahPlaying]}>
                    {entry.arabic}
                    {/* U+06DD ARABIC END OF AYAH followed by the number: the font draws the
                        ayah medallion around the digits, as in a printed Mushaf. */}
                    <Text style={[styles.marker, practised.has(entry.ayah) && styles.markerDone]}>
                      {` \u06DD${toArabicDigits(entry.ayah)} `}
                    </Text>
                  </Text>
                );
              })}
            </ThemedText>
          </ScrollView>
        </View>
      ) : (
        // One card per ayah, in the page's own scroll: no second vertical scroll area.
        <View style={styles.cards} testID="ayah-cards">
          {lesson.ayahs.map((entry, position) => {
            const isSelected = position === index;
            const isPlaying = isPlayingAyah(entry.ayah);
            const done = practised.has(entry.ayah);
            return (
              <Pressable
                key={entry.ayah}
                testID={`ayah-card-${entry.ayah}`}
                accessibilityRole="button"
                accessibilityLabel={`Ayah ${entry.ayah}${done ? ', practised' : ''}${isPlaying ? ', playing' : ''}. Tap to listen.`}
                accessibilityState={{ selected: isSelected }}
                onPress={() => tapAyah(position)}
                style={({ pressed }) => [
                  styles.card,
                  isSelected && styles.cardSelected,
                  isPlaying && styles.cardPlaying,
                  pressed && styles.pressed,
                ]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.cardNumber, done && styles.cardNumberDone]}>
                    <ThemedText style={[styles.cardNumberText, done && styles.cardNumberTextDone]}>
                      {done ? '✓' : entry.ayah}
                    </ThemedText>
                  </View>
                  {isPlaying ? (
                    <ThemedText style={styles.cardPlayingText} testID={`ayah-card-${entry.ayah}-playing`}>
                      {playback.status === 'paused' ? 'Paused' : playback.status === 'loading' ? 'Getting ready…' : 'Listening'}
                    </ThemedText>
                  ) : null}
                </View>
                <ThemedText type="arabic" style={[styles.arabic, arabicSize, isPlaying && styles.cardArabicPlaying]}>
                  {entry.arabic}
                  <Text style={[styles.marker, done && styles.markerDone]}>{` \u06DD${toArabicDigits(entry.ayah)}`}</Text>
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.panel} testID="selected-ayah">
        {ayah.translation ? (
          <View style={styles.meaning}>
            <ThemedText style={styles.meaningLabel} testID="meaning-label">
              English meaning of ayah {ayah.ayah}
              {lesson.translationEdition ? ` · ${lesson.translationEdition}` : ''}
            </ThemedText>
            <ThemedText style={styles.translation} testID={`ayah-translation-${ayah.ayah}`}>
              {ayah.translation}
            </ThemedText>
            <MeaningSpeech key={ayah.ayah} ayah={ayah.ayah} translation={ayah.translation} />
          </View>
        ) : lesson.translationAvailable ? (
          <ThemedText type="small" style={styles.missing} testID={`ayah-translation-missing-${ayah.ayah}`}>
            The English translation of this ayah is not available.
          </ThemedText>
        ) : null}
        {lesson.attribution || lesson.translationEdition ? (
          <ThemedText type="small" style={styles.attribution} testID="quran-attribution">
            {[lesson.attribution, lesson.translationEdition ? `English translation: ${lesson.translationEdition}.` : null]
              .filter(Boolean)
              .join(' ')}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** One half of the Complete Surah / Ayah Cards switch. */
function ModeButton({
  label,
  selected,
  onPress,
  testID,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-selected={selected}
      onPress={onPress}
      style={({ pressed }) => [styles.mode, selected && styles.modeSelected, pressed && styles.pressed]}
      testID={testID}>
      <ThemedText style={[styles.modeLabel, selected && styles.modeLabelSelected]}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 14 },
  modes: {
    flexDirection: 'row',
    gap: 6,
    padding: 4,
    borderRadius: 20,
    backgroundColor: Palette.canvas,
  },
  mode: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 16,
  },
  // textOnBark on barkBrown is 7.8:1; barkBrown on canvas is 8.3:1.
  modeSelected: { backgroundColor: Palette.barkBrown },
  modeLabel: { color: Palette.barkBrown, fontSize: 15, lineHeight: 20, fontWeight: '800', textAlign: 'center' },
  modeLabelSelected: { color: Palette.textOnBark },
  practice: {
    gap: 10,
    padding: 14,
    borderRadius: 22,
    backgroundColor: Palette.canvas,
  },
  practiceHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  practiceCopy: { flexShrink: 1, minWidth: 120 },
  progressText: { color: Palette.textSecondary, fontSize: 13, fontWeight: '700' },
  track: {
    height: 8,
    overflow: 'hidden',
    borderRadius: 4,
    backgroundColor: Palette.canvasSecondary,
  },
  fill: { height: '100%', borderRadius: 4, backgroundColor: Palette.barkBrown },
  // One ivory page for the whole Surah, scrolling inside its own area.
  reader: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: Palette.canvas,
  },
  readerScroll: { flex: 1 },
  readerContent: { paddingHorizontal: 18, paddingVertical: 16 },
  readerContentWide: { paddingHorizontal: 32, paddingVertical: 24 },
  arabic: { color: Palette.textPrimary, textAlign: 'right', writingDirection: 'rtl' },
  ayahSelected: { backgroundColor: Palette.surfaceMint },
  // The playing ayah keeps the mint highlight and turns bark brown (6.9:1 on surfaceMint).
  ayahPlaying: { backgroundColor: Palette.surfaceMint, color: Palette.barkBrown },
  marker: { color: Palette.brandPrimary, fontSize: 20 },
  markerDone: { color: Palette.barkBrown },
  cards: { gap: 10 },
  card: {
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Palette.canvas,
    backgroundColor: Palette.canvas,
  },
  cardSelected: { borderColor: Palette.brandPrimary, backgroundColor: Palette.surfaceMint },
  cardPlaying: { borderColor: Palette.barkBrown },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardNumber: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Palette.canvasSecondary,
  },
  cardNumberDone: { backgroundColor: Palette.barkBrown },
  cardNumberText: { color: Palette.barkBrown, fontSize: 13, lineHeight: 16, fontWeight: '900' },
  cardNumberTextDone: { color: Palette.textOnBark },
  cardPlayingText: { color: Palette.barkBrown, fontSize: 12, lineHeight: 16, fontWeight: '800' },
  cardArabicPlaying: { color: Palette.barkBrown },
  pressed: { opacity: 0.85 },
  panel: {
    gap: 12,
    padding: 16,
    borderRadius: 22,
    backgroundColor: Palette.canvas,
  },
  panelTitle: { color: Palette.barkBrown, fontSize: 16, fontWeight: '900' },
  stepper: { flexDirection: 'row', gap: 8 },
  step: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 6 },
  stepLabel: { fontSize: 14 },
  translation: { color: Palette.textPrimary, fontSize: 16, lineHeight: 25 },
  meaning: { gap: 8 },
  meaningLabel: { color: Palette.textSecondary, fontSize: 12, lineHeight: 16, fontWeight: '800', letterSpacing: 0.4 },
  hint: { color: Palette.textSecondary, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  missing: { color: Palette.textSecondary, lineHeight: 20, fontStyle: 'italic' },
  attribution: { color: Palette.textSecondary, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  summaryValue: { color: Palette.textPrimary },
});
