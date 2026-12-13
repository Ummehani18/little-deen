import * as Haptics from 'expo-haptics';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { FeedbackBanner } from '@/components/learn/feedback-banner';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import type { AzkarJsonCategory, Dua } from '@/content/azkar-content';
import { useProgress } from '@/providers/progress-provider';
import { countFor, incrementCount, resetCount, setPosition } from '@/services/azkar/azkar-counts';
import { toDateKey } from '@/services/progress/date-keys';

import { DuaListenButton } from './dua-listen-button';
import { GardenScene } from './garden-scene';
import { useAzkarCounts } from './use-azkar-counts';

type AzkarSessionProps = {
  category: AzkarJsonCategory;
  /** The route name, used in saved session keys: `morning`, `evening`, `before-sleeping`. */
  routeId: string;
};

/**
 * One Daily Azkar category, one dua at a time: the dua card, a counter the child taps after
 * reading, the bird-and-tree garden, and Previous / Next. Every dua has its own count for today,
 * saved for the selected child. Nothing is read aloud unless the child taps a Read button.
 */
export function AzkarSession({ category, routeId }: AzkarSessionProps) {
  const { counts, change, status } = useAzkarCounts();
  const { saveDhikrSession } = useProgress();
  const [today] = useState(() => toDateKey(new Date()));
  const duas = category.duas;
  const [index, setIndex] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Open at the dua the child was on last time, once the counts have loaded.
  if (index === null && counts) {
    const saved = duas.findIndex((dua) => dua.id === counts.position[category.id]);
    setIndex(saved >= 0 ? saved : 0);
  }
  const position = index ?? 0;
  const dua = duas[position]!;
  const count = counts ? countFor(counts, today, dua.id) : 0;

  // Counts added during this visit, saved as Dhikr sessions for the parent's daily report.
  const added = useRef(new Map<string, number>());
  const latestCounts = useRef(counts);
  useEffect(() => {
    latestCounts.current = counts;
  }, [counts]);
  const saveVisit = useCallback(
    (forDua: Dua) => {
      const repetitions = added.current.get(forDua.id) ?? 0;
      if (repetitions <= 0) return;
      added.current.delete(forDua.id);
      const total = latestCounts.current ? countFor(latestCounts.current, today, forDua.id) : 0;
      void saveDhikrSession({
        dhikrKey: `${routeId}:${forDua.id}`,
        title: `${category.title}: Dua ${forDua.order}`,
        repetitions,
        target: forDua.repeatTarget ?? 0,
        // Only a verified target can be completed. Without one nothing is marked complete.
        completed: forDua.repeatTarget !== null && total >= forDua.repeatTarget,
      }).catch(() => undefined);
    },
    [category.title, routeId, saveDhikrSession, today],
  );
  const currentDua = useRef(dua);
  useEffect(() => {
    const previous = currentDua.current;
    currentDua.current = dua;
    if (previous.id !== dua.id) saveVisit(previous);
  }, [dua, saveVisit]);
  useEffect(() => () => saveVisit(currentDua.current), [saveVisit]);

  const pulse = useSharedValue(0);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.get() * 0.07 }] }));

  function tapCounter() {
    if (status !== 'ready') return;
    change((current) => incrementCount(current, today, dua.id));
    added.current.set(dua.id, (added.current.get(dua.id) ?? 0) + 1);
    setConfirmReset(false);
    pulse.set(withSequence(withTiming(1, { duration: 90, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 180 })));
    try {
      void Haptics.selectionAsync().catch(() => undefined);
    } catch {
      // No haptics on this device or build.
    }
  }

  function goTo(next: number) {
    if (next < 0 || next >= duas.length) return;
    setConfirmReset(false);
    setIndex(next);
    change((current) => setPosition(current, category.id, duas[next]!.id));
  }

  const countedDuas = counts ? duas.filter((entry) => countFor(counts, today, entry.id) >= (entry.repeatTarget ?? 1)).length : 0;

  if (finished) {
    const all = countedDuas === duas.length;
    return (
      <View style={styles.finished} testID="azkar-finished">
        <ThemedText style={styles.finishedTitle}>{all ? 'Mashallah!' : 'Well done!'}</ThemedText>
        <ThemedText style={styles.finishedBody} testID="azkar-finished-summary">
          {all
            ? `You remembered Allah with all ${duas.length} duas of ${category.title} today.`
            : `You counted ${countedDuas} of ${duas.length} duas of ${category.title} today. You can go back to any dua.`}
        </ThemedText>
        <PrimaryButton tone="brand" onPress={() => router.dismissTo('/azkar' as Href)}>
          Back to Daily Azkar
        </PrimaryButton>
        <SecondaryButton
          onPress={() => {
            setFinished(false);
            goTo(0);
          }}>
          Go back to Dua 1
        </SecondaryButton>
      </View>
    );
  }

  if (status === 'loading' || index === null) {
    return (
      <ThemedText style={styles.muted} testID="azkar-loading">
        Getting your duas ready…
      </ThemedText>
    );
  }

  const target = dua.repeatTarget;
  const reached = target !== null && count >= target;
  const isLast = position === duas.length - 1;

  return (
    <View style={styles.wrapper} testID="azkar-session">
      <View style={styles.progressRow}>
        <ThemedText style={styles.position} testID="azkar-position">
          Dua {position + 1} of {duas.length}
        </ThemedText>
        <ThemedText style={styles.countedText} testID="azkar-counted">
          {countedDuas} of {duas.length} counted today
        </ThemedText>
      </View>

      <GardenScene key={dua.id} count={count} target={target} />

      <View style={styles.counterArea}>
        <Animated.View style={pulseStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Count. ${count}${target !== null ? ` of ${target}` : ''} so far.`}
            onPress={tapCounter}
            style={({ pressed }) => [styles.counter, reached && styles.counterDone, pressed && styles.pressed]}
            testID="azkar-counter">
            <ThemedText style={styles.counterNumber} testID="azkar-count">
              {count}
            </ThemedText>
            <ThemedText style={styles.counterHint}>{target !== null ? `of ${target}` : 'Tap to count'}</ThemedText>
          </Pressable>
        </Animated.View>
        {reached ? (
          <ThemedText style={styles.reached} testID="azkar-target-reached">
            ✓ Target reached
          </ThemedText>
        ) : null}
        {count > 0 ? (
          confirmReset ? (
            <View style={styles.confirm} testID="azkar-reset-confirm">
              <ThemedText style={styles.confirmText}>Start this dua&apos;s count again from 0?</ThemedText>
              <View style={styles.row}>
                <SecondaryButton onPress={() => setConfirmReset(false)} style={styles.half}>
                  Keep my count
                </SecondaryButton>
                <SecondaryButton
                  accessibilityLabel="Yes, reset the count"
                  onPress={() => {
                    change((current) => resetCount(current, today, dua.id));
                    setConfirmReset(false);
                  }}
                  style={styles.half}>
                  Yes, reset
                </SecondaryButton>
              </View>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset this count"
              onPress={() => setConfirmReset(true)}
              style={styles.resetLink}
              testID="azkar-reset">
              <ThemedText style={styles.resetText}>Reset count</ThemedText>
            </Pressable>
          )
        ) : null}
      </View>

      <View style={styles.row}>
        <SecondaryButton
          onPress={() => goTo(position - 1)}
          disabled={position === 0}
          accessibilityLabel="Previous dua"
          style={styles.half}>
          ‹ Previous
        </SecondaryButton>
        {isLast ? (
          <PrimaryButton tone="brand" onPress={() => setFinished(true)} style={styles.half} testID="azkar-finish">
            Finish
          </PrimaryButton>
        ) : (
          <PrimaryButton tone="brand" onPress={() => goTo(position + 1)} accessibilityLabel="Next dua" style={styles.half} testID="azkar-next">
            Next ›
          </PrimaryButton>
        )}
      </View>

      <View style={styles.card} testID="dua-card">
        {dua.title ? <ThemedText style={styles.title}>{dua.title}</ThemedText> : null}
        {dua.contentStatus === 'needs-review' ? (
          <FeedbackBanner kind="hint" message="This dua is still being checked by our team." testID="dua-review-note" />
        ) : null}
        {dua.precedingText ? (
          <View style={styles.preceding} testID="dua-preceding">
            <ThemedText style={styles.label}>Say first</ThemedText>
            <ThemedText style={styles.precedingText}>{dua.precedingText}</ThemedText>
          </View>
        ) : null}

        <ThemedText type="arabic" style={styles.arabic} testID="dua-arabic">
          {dua.arabic}
        </ThemedText>
        <DuaListenButton key={dua.id} dua={dua} />

        <View style={styles.divider} />
        <TranslationToggle key={`tr-${dua.id}`} translation={dua.translation} />
        {dua.reference ? (
          <ThemedText style={styles.reference} testID="dua-reference">
            Quran {dua.reference}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

/** The English meaning stays out of sight until the child or parent asks for it. */
function TranslationToggle({ translation }: { translation: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.translationWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
        testID="dua-translation-toggle">
        <ThemedText style={styles.toggleText}>{open ? 'Hide translation' : 'Show translation'}</ThemedText>
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(140)}>
          <ThemedText style={styles.translation} testID="dua-translation">
            {translation}
          </ThemedText>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  translationWrap: { gap: 8 },
  toggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 8, paddingHorizontal: 4 },
  toggleText: { color: Palette.brandPrimary, fontSize: 15, fontWeight: '800', textDecorationLine: 'underline' },
  wrapper: { gap: 14 },
  muted: { color: Palette.textSecondary },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  position: { color: Palette.barkBrown, fontSize: 16, fontWeight: '900' },
  countedText: { color: Palette.textSecondary, fontSize: 13, fontWeight: '700' },
  card: {
    gap: 12,
    padding: 18,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  title: { color: Palette.barkBrown, fontSize: 18, fontWeight: '900' },
  preceding: { gap: 2, padding: 12, borderRadius: 16, backgroundColor: Palette.canvasSecondary },
  precedingText: { color: Palette.textPrimary, fontSize: 15, lineHeight: 22, fontStyle: 'italic' },
  label: { color: Palette.textSecondary, fontSize: 12, lineHeight: 16, fontWeight: '800', letterSpacing: 0.6 },
  arabic: { color: Palette.textPrimary, fontSize: 28, lineHeight: 58, textAlign: 'right', writingDirection: 'rtl' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Palette.border },
  translation: { color: Palette.textPrimary, fontSize: 16, lineHeight: 25 },
  reference: { color: Palette.brandPrimary, fontSize: 13, fontWeight: '800' },
  counterArea: { alignItems: 'center', gap: 8 },
  // textOnBark on barkBrown is 7.8:1.
  counter: {
    width: 148,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 74,
    borderWidth: 6,
    borderColor: Palette.surfaceMint,
    backgroundColor: Palette.barkBrown,
  },
  counterDone: { borderColor: Palette.feedbackCorrect },
  pressed: { opacity: 0.88 },
  counterNumber: { color: Palette.textOnBark, fontSize: 44, lineHeight: 52, fontWeight: '900' },
  counterHint: { color: Palette.textOnBarkMuted, fontSize: 13, lineHeight: 17, fontWeight: '800' },
  reached: { color: Palette.brandPrimary, fontSize: 15, fontWeight: '900' },
  resetLink: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  resetText: { color: Palette.textSecondary, fontSize: 14, fontWeight: '800', textDecorationLine: 'underline' },
  confirm: { alignSelf: 'stretch', gap: 8, padding: 12, borderRadius: 18, backgroundColor: Palette.canvas },
  confirmText: { color: Palette.textPrimary, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  finished: { gap: 12, padding: 20, borderRadius: 26, backgroundColor: Palette.canvas },
  finishedTitle: { color: Palette.barkBrown, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  finishedBody: { color: Palette.textPrimary, fontSize: 16, lineHeight: 24, textAlign: 'center' },
});
