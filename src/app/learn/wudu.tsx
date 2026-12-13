import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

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
import { shuffleUntilDifferent } from '@/services/shuffle';

const STEP_IDS = WUDU_STEPS.map((step) => step.id);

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
      // Swap the two cards.
      setOrder((current) => {
        const next = [...current];
        [next[selected], next[position]] = [next[position]!, next[selected]!];
        return next;
      });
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
        ? 'Not quite yet. Tap two cards to swap them, then check again.'
        : `${right} of ${STEP_IDS.length} cards are in the right place. Swap the others and check again.`,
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
      description="Tap a card, then tap another to swap them. Put the steps in the right order."
      backHref="/learn"
      trailing={<DatesBadge />}
      speakDescription
      testID="wudu-page">
      <View style={styles.grid}>
        {order.map((id, position) => {
          const step = WUDU_STEPS.find((candidate) => candidate.id === id)!;
          const isSelected = selected === position;
          const status = checked ? (checked[position] ? 'right' : 'wrong') : null;
          const isSpeaking = speech.activeId === id;
          return (
            <Pressable
              key={id}
              testID={`wudu-card-${position}`}
              accessibilityRole="button"
              accessibilityLabel={`Position ${position + 1}: ${step.title}${isSelected ? ', selected' : ''}${status === 'right' ? ', in the right place' : status === 'wrong' ? ', not in the right place yet' : ''}`}
              accessibilityState={{ selected: isSelected }}
              onPress={() => handleCard(position)}
              style={[
                styles.card,
                isSelected && styles.cardSelected,
                status === 'right' && styles.cardRight,
                status === 'wrong' && styles.cardWrong,
                isSpeaking && styles.cardSpeaking,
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
          );
        })}
      </View>
      <ItemSpeechMessage speech={speech} testID="wudu-speech-message" />

      {message ? <FeedbackBanner kind={checked?.every(Boolean) ? 'correct' : 'retry'} message={message} testID="wudu-feedback" /> : null}
      <PrimaryButton onPress={handleCheck}>Check Answer</PrimaryButton>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    flexGrow: 1,
    flexBasis: '46%',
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
