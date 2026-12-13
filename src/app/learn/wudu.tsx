import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { ItemSpeechMessage, useItemSpeech } from '@/components/audio/speech-controls';
import { PrimaryButton } from '@/components/design/primary-button';
import { CompletionSummary } from '@/components/learn/completion-summary';
import { FeedbackBanner } from '@/components/learn/feedback-banner';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { WUDU_LEARNED, WUDU_SOURCE_NOTE, WUDU_STEPS } from '@/content/learn';
import { useProgress } from '@/providers/progress-provider';
import { draggedCentre, dropTargetAt, swapItems, type Rect } from '@/services/learn/drag-order';
import { shuffleUntilDifferent } from '@/services/shuffle';

const STEP_IDS = WUDU_STEPS.map((step) => step.id);
const INSTRUCTIONS = 'Drag a picture onto another picture to swap them. Put the steps in the right order.';
/** A short hold picks a card up, so an ordinary swipe still scrolls the page. */
const PICK_UP_MS = 150;
const titleOf = (id: string | undefined) => WUDU_STEPS.find((step) => step.id === id)?.title ?? '';

export default function WuduSequenceScreen() {
  const { completeLearn } = useProgress();
  const speech = useItemSpeech('en');
  const [order, setOrder] = useState<string[]>(() => shuffleUntilDifferent(STEP_IDS));
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState<boolean[] | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ awarded: number } | null>(null);
  const finishing = useRef(false);
  // Card positions inside the grid, by position, for finding where a dragged card is dropped.
  const rects = useRef<(Rect | undefined)[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [swapped, setSwapped] = useState<[number, number] | null>(null);
  const swapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (swapTimer.current) clearTimeout(swapTimer.current);
  }, []);

  const measure = useCallback((position: number, event: LayoutChangeEvent) => {
    rects.current[position] = event.nativeEvent.layout;
  }, []);

  function swap(from: number, to: number) {
    setChecked(null);
    setMessage('');
    AccessibilityInfo.announceForAccessibility?.(`Swapped ${titleOf(order[from])} and ${titleOf(order[to])}.`);
    setOrder((current) => swapItems(current, from, to));
    setSwapped([from, to]);
    if (swapTimer.current) clearTimeout(swapTimer.current);
    swapTimer.current = setTimeout(() => setSwapped(null), 900);
  }

  const dragStart = useCallback((position: number) => {
    setSelected(null);
    setDragging(position);
    setTarget(null);
  }, []);
  const dragMove = useCallback((position: number, translationX: number, translationY: number) => {
    const rect = rects.current[position];
    if (!rect) return;
    const next = dropTargetAt(rects.current, draggedCentre(rect, translationX, translationY), position);
    setTarget((current) => (current === next ? current : next));
  }, []);
  /** Returns true when the drop swapped two cards. */
  const dragEnd = (position: number, translationX: number, translationY: number): boolean => {
    setDragging(null);
    setTarget(null);
    const rect = rects.current[position];
    const to = rect ? dropTargetAt(rects.current, draggedCentre(rect, translationX, translationY), position) : null;
    if (to === null || result) return false;
    swap(position, to);
    return true;
  };

  function handleCard(position: number) {
    if (result) return;
    // Say only the label of the card that was tapped. Selecting and swapping work exactly as before.
    const tapped = WUDU_STEPS.find((candidate) => candidate.id === order[position]);
    if (tapped) void speech.speak({ id: tapped.id, label: tapped.title, spokenText: tapped.spokenText });
    setChecked(null);
    setMessage('');
    if (selected === null) {
      setSelected(position);
    } else if (selected === position) {
      setSelected(null);
    } else {
      // Tapping two cards also swaps them, for screen readers, keyboards and switch access.
      swap(selected, position);
      setSelected(null);
    }
  }

  async function handleCheck() {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const correct = order.map((id, position) => id === STEP_IDS[position]);
    setSelected(null);
    if (correct.every(Boolean)) {
      setChecked(correct);
      if (finishing.current) return;
      finishing.current = true;
      try {
        const reward = await completeLearn({
          activity: 'wudu',
          title: 'Arrange Pictures in Order: Wudu',
          correct: STEP_IDS.length,
          total: STEP_IDS.length,
        });
        setResult({ awarded: reward.awarded });
      } catch (error) {
        finishing.current = false;
        setMessage(error instanceof Error ? error.message : 'Your progress could not be saved.');
      }
      return;
    }
    setChecked(correct);
    const right = correct.filter(Boolean).length;
    setMessage(
      right === 0
        ? 'Not quite yet. Drag a picture onto another to swap them, then check again.'
        : `${right} of ${STEP_IDS.length} cards are in the right place. Drag the others to swap them and check again.`,
    );
  }

  if (result) {
    return (
      <ScreenShell title="Wudu in Order" eyebrow="LEARN" backHref="/learn" trailing={<DatesBadge />}>
        <CompletionSummary
          testID="wudu-summary"
          activityName="Arrange Pictures in Order"
          image={WUDU_STEPS[1]!.image}
          learned={WUDU_LEARNED}
          answerTitle="The steps of wudu, in order"
          answer={
            <View style={styles.sequence}>
              {WUDU_STEPS.map((step, index) => (
                <View key={step.id} style={styles.sequenceRow}>
                  <View style={styles.sequenceNumber}>
                    <ThemedText style={styles.sequenceNumberText}>{index + 1}</ThemedText>
                  </View>
                  <Image source={step.image} resizeMode="contain" fadeDuration={0} style={styles.sequenceImage} />
                  <View style={styles.sequenceCopy}>
                    <ThemedText type="smallBold" style={styles.sequenceTitle}>
                      {step.title}
                    </ThemedText>
                    <ThemedText type="small" style={styles.sequenceText}>
                      {step.explanation}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          }
          explanation={WUDU_SOURCE_NOTE}
          datesEarned={result.awarded}
          message="Mashallah! You know the steps of wudu."
          doneLabel="Back to Learn"
          onDone={() => router.dismissTo('/learn')}
          replayLabel="Play again"
          onReplay={() => router.replace('/learn/wudu')}
        />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      title="Wudu in Order"
      eyebrow="LEARN"
      description={INSTRUCTIONS}
      backHref="/learn"
      trailing={<DatesBadge />}
      speakDescription
      testID="wudu-page">
      <View style={styles.grid} testID="wudu-grid">
        {order.map((id, position) => {
          const step = WUDU_STEPS.find((candidate) => candidate.id === id)!;
          const isSelected = selected === position;
          const status = checked ? (checked[position] ? 'right' : 'wrong') : null;
          const isSpeaking = speech.activeId === id;
          return (
            <DraggableCard
              key={id}
              position={position}
              onLayout={measure}
              onDragStart={dragStart}
              onDragMove={dragMove}
              onDragEnd={dragEnd}>
              <Pressable
                testID={`wudu-card-${position}`}
                accessibilityRole="button"
                accessibilityLabel={`Position ${position + 1}: ${step.title}${isSelected ? ', selected' : ''}${status === 'right' ? ', in the right place' : status === 'wrong' ? ', not in the right place yet' : ''}`}
                accessibilityHint="Drag onto another picture to swap them, or tap two pictures to swap them."
                accessibilityState={{ selected: isSelected }}
                onPress={() => handleCard(position)}
                style={[
                  styles.card,
                  isSelected && styles.cardSelected,
                  status === 'right' && styles.cardRight,
                  status === 'wrong' && styles.cardWrong,
                  isSpeaking && styles.cardSpeaking,
                  target === position && styles.cardTarget,
                  dragging === position && styles.cardDragging,
                  swapped?.includes(position) && styles.cardSwapped,
                ]}>
                <View style={styles.position}>
                  <ThemedText style={styles.positionText}>{position + 1}</ThemedText>
                </View>
                <Image source={step.image} resizeMode="contain" fadeDuration={0} style={styles.cardImage} />
                <ThemedText style={styles.cardTitle}>{step.title}</ThemedText>
                {status ? (
                  <ThemedText aria-hidden style={styles.cardStatus}>
                    {status === 'right' ? '✓' : '↻'}
                  </ThemedText>
                ) : null}
              </Pressable>
            </DraggableCard>
          );
        })}
      </View>
      <ItemSpeechMessage speech={speech} testID="wudu-speech-message" />

      {message ? <FeedbackBanner kind={checked?.every(Boolean) ? 'correct' : 'retry'} message={message} testID="wudu-feedback" /> : null}
      <PrimaryButton onPress={handleCheck}>Check Answer</PrimaryButton>
    </ScreenShell>
  );
}

/**
 * One picture that can be picked up and dropped on another. A short hold lifts it; it follows the
 * finger and goes back to its place unless it was dropped on another picture.
 */
function DraggableCard({
  position,
  onLayout,
  onDragStart,
  onDragMove,
  onDragEnd,
  children,
}: {
  position: number;
  onLayout: (position: number, event: LayoutChangeEvent) => void;
  onDragStart: (position: number) => void;
  onDragMove: (position: number, translationX: number, translationY: number) => void;
  onDragEnd: (position: number, translationX: number, translationY: number) => boolean;
  children: React.ReactNode;
}) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const lifted = useSharedValue(0);
  const ended = useRef(false);
  // The card keeps its key when it moves, so its position and the handlers are read from refs:
  // a gesture never acts on the position the card had before a swap.
  const latest = useRef({ position, onDragStart, onDragMove, onDragEnd });
  useEffect(() => {
    latest.current = { position, onDragStart, onDragMove, onDragEnd };
  });
  const settle = (instant: boolean) => {
    x.set(instant ? 0 : withTiming(0, { duration: 180 }));
    y.set(instant ? 0 : withTiming(0, { duration: 180 }));
    lifted.set(0);
  };
  const pan = usePanGesture({
    activateAfterLongPress: PICK_UP_MS,
    runOnJS: true,
    onActivate: () => {
      ended.current = false;
      lifted.set(1);
      latest.current.onDragStart(latest.current.position);
    },
    onUpdate: (event) => {
      x.set(event.translationX);
      y.set(event.translationY);
      latest.current.onDragMove(latest.current.position, event.translationX, event.translationY);
    },
    onDeactivate: (event) => {
      ended.current = true;
      const { position: from, onDragEnd: end } = latest.current;
      // A swap moves the card to its new place at once; otherwise it slides back.
      settle(!event.canceled && end(from, event.translationX, event.translationY));
    },
    onFinalize: () => {
      if (!ended.current && lifted.get() > 0) {
        latest.current.onDragEnd(latest.current.position, 0, 0);
        settle(false);
      }
    },
  });
  const animated = useAnimatedStyle(() => ({
    zIndex: lifted.get() > 0 ? 10 : 0,
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: 1 + 0.05 * lifted.get() }],
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.slot, animated]}
        onLayout={(event) => onLayout(position, event)}
        testID={`wudu-slot-${position}`}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slot: { flexGrow: 1, flexBasis: '46%', minWidth: 0 },
  card: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  cardSelected: { borderColor: Palette.accentBlue, backgroundColor: Palette.surfaceSky },
  cardRight: { borderColor: Palette.feedbackCorrect, backgroundColor: Palette.surfaceMint },
  cardWrong: { borderColor: Palette.feedbackRetry, backgroundColor: Palette.canvasSecondary },
  /** The step being read aloud. */
  cardSpeaking: { borderColor: Palette.actionPrimary },
  /** The picture a dragged card would swap with if dropped now. */
  cardTarget: { borderColor: Palette.brandPrimary, borderStyle: 'dashed', backgroundColor: Palette.surfaceMint },
  /** The card being dragged: lifted, with a shadow. */
  cardDragging: {
    borderColor: Palette.brandPrimary,
    boxShadow: '0px 8px 18px rgba(43, 42, 58, 0.22)',
  },
  /** Both cards just after a successful swap. */
  cardSwapped: { borderColor: Palette.feedbackCorrect, backgroundColor: Palette.surfaceMint },
  position: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.brandPrimary,
  },
  positionText: { color: Palette.textOnBrand, fontSize: 13, lineHeight: 16, fontWeight: '900' },
  cardImage: { width: 76, height: 76 },
  cardTitle: { color: Palette.textPrimary, fontSize: 14, lineHeight: 18, fontWeight: '800', textAlign: 'center' },
  cardStatus: {
    position: 'absolute',
    top: 6,
    right: 10,
    color: Palette.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  sequence: { gap: 10 },
  sequenceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sequenceNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.brandPrimary,
  },
  sequenceNumberText: { color: Palette.textOnBrand, fontSize: 12, lineHeight: 15, fontWeight: '900' },
  sequenceImage: { width: 52, height: 52 },
  sequenceCopy: { flex: 1, minWidth: 0 },
  sequenceTitle: { color: Palette.textPrimary },
  sequenceText: { color: Palette.textSecondary, lineHeight: 18 },
});
