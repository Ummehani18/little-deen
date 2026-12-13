import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { ItemSpeechMessage, useItemSpeech } from '@/components/audio/speech-controls';
import { FeedbackBanner } from '@/components/learn/feedback-banner';
import { CompletionSummary } from '@/components/learn/completion-summary';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { MATCH_OBJECTS } from '@/content/learn';
import { useProgress } from '@/providers/progress-provider';
import { shuffle } from '@/services/shuffle';

type Feedback = { kind: 'correct' | 'retry' | 'hint'; message: string } | null;

export default function MatchTheObjectScreen() {
  const { completeLearn } = useProgress();
  const speech = useItemSpeech('en');
  // Names are shuffled once, so the order stays steady while the child plays.
  const [names] = useState(() => shuffle(MATCH_OBJECTS));
  const [selected, setSelected] = useState<string | null>(null);
  const [matched, setMatched] = useState<readonly string[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [result, setResult] = useState<{ awarded: number } | null>(null);
  const [saveError, setSaveError] = useState('');
  const finishing = useRef(false);

  async function finish(finalAttempts: number) {
    if (finishing.current) return;
    finishing.current = true;
    try {
      const reward = await completeLearn({
        activity: 'match',
        title: 'Match the Object',
        correct: MATCH_OBJECTS.length,
        total: finalAttempts,
      });
      setResult({ awarded: reward.awarded });
    } catch (error) {
      finishing.current = false;
      setSaveError(error instanceof Error ? error.message : 'Your progress could not be saved.');
    }
  }

  function handleObject(id: string) {
    if (matched.includes(id) || result) return;
    setSelected(id);
    setFeedback(null);
  }

  function handleName(id: string) {
    if (matched.includes(id) || result) return;
    // Say only this name. Speaking a new name stops the previous one. The answer logic below is
    // unchanged and runs once per tap.
    const named = MATCH_OBJECTS.find((item) => item.id === id);
    if (named) void speech.speak({ id: named.id, label: named.name, spokenText: named.spokenText });
    if (!selected) {
      setFeedback({ kind: 'hint', message: 'Tap a picture first, then tap its name.' });
      return;
    }
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    if (selected === id) {
      const object = MATCH_OBJECTS.find((item) => item.id === id);
      const nextMatched = [...matched, id];
      setMatched(nextMatched);
      setSelected(null);
      setFeedback({ kind: 'correct', message: `Yes! That is the ${object?.name}.` });
      if (nextMatched.length === MATCH_OBJECTS.length) void finish(nextAttempts);
    } else {
      setFeedback({ kind: 'retry', message: 'Not quite. Look again and try another name.' });
    }
  }

  function restart() {
    router.replace('/learn/match');
  }

  if (result) {
    return (
      <ScreenShell title="Match the Object" eyebrow="LEARN" backHref="/learn" trailing={<DatesBadge />}>
        <CompletionSummary
          testID="match-summary"
          activityName="Match the Object"
          image={require('../../assets/images/learn/learn-cards.webp')}
          learned="You matched six objects with their names."
          answerTitle="The correct matches"
          answer={
            <View style={styles.answerGrid}>
              {MATCH_OBJECTS.map((object) => (
                <View key={object.id} style={styles.answerItem}>
                  <Image source={object.image} resizeMode="contain" fadeDuration={0} style={styles.answerImage} />
                  <ThemedText style={styles.answerName}>{object.name}</ThemedText>
                </View>
              ))}
            </View>
          }
          explanation={MATCH_OBJECTS.map((object) => object.learned).join(' ')}
          datesEarned={result.awarded}
          doneLabel="Back to Learn"
          onDone={() => router.dismissTo('/learn')}
          replayLabel="Play again"
          onReplay={restart}
        />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      title="Match the Object"
      eyebrow="LEARN"
      description="Tap a picture, then tap its name."
      backHref="/learn"
      trailing={<DatesBadge />}
      speakDescription
      testID="match-page">
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: MATCH_OBJECTS.length, now: matched.length }}
        style={styles.progressRow}>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${(matched.length / MATCH_OBJECTS.length) * 100}%` }]} />
        </View>
        <ThemedText style={styles.progressText} testID="match-progress">
          {matched.length} of {MATCH_OBJECTS.length} matched
        </ThemedText>
      </View>

      <View style={styles.objectGrid}>
        {MATCH_OBJECTS.map((object) => {
          const isMatched = matched.includes(object.id);
          const isSelected = selected === object.id;
          return (
            <Pressable
              key={object.id}
              testID={`match-object-${object.id}`}
              accessibilityRole="button"
              accessibilityLabel={isMatched ? `${object.name}, matched` : `Picture of ${object.name}`}
              accessibilityState={{ selected: isSelected, disabled: isMatched }}
              disabled={isMatched}
              onPress={() => handleObject(object.id)}
              style={[styles.object, isSelected && styles.objectSelected, isMatched && styles.objectMatched]}>
              <Image source={object.image} resizeMode="contain" fadeDuration={0} style={styles.objectImage} />
              {isMatched ? (
                <View style={styles.check} accessible={false}>
                  <ThemedText style={styles.checkMark}>✓</ThemedText>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {feedback ? <FeedbackBanner kind={feedback.kind} message={feedback.message} testID="match-feedback" /> : null}
      {saveError ? <FeedbackBanner kind="retry" message={saveError} /> : null}

      <ThemedText style={styles.namesTitle}>Names</ThemedText>
      <View style={styles.names}>
        {names.map((object) => {
          const isMatched = matched.includes(object.id);
          const isSpeaking = speech.activeId === object.id;
          return (
            <Pressable
              key={object.id}
              testID={`match-name-${object.id}`}
              accessibilityRole="button"
              accessibilityLabel={isMatched ? `${object.name}, matched` : object.name}
              accessibilityState={{ disabled: isMatched }}
              disabled={isMatched}
              onPress={() => handleName(object.id)}
              style={({ pressed }) => [
                styles.name,
                isMatched && styles.nameMatched,
                isSpeaking && styles.nameSpeaking,
                pressed && styles.pressed,
              ]}>
              <ThemedText style={[styles.nameText, isMatched && styles.nameTextMatched]}>
                {isMatched ? '✓ ' : ''}
                {object.name}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      <ItemSpeechMessage speech={speech} testID="match-speech-message" />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  progressRow: { gap: 6 },
  track: {
    height: 10,
    overflow: 'hidden',
    borderRadius: 5,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  fill: { height: '100%', borderRadius: 5, backgroundColor: Palette.brandPrimary },
  progressText: { color: Palette.textSecondary, fontSize: 13, fontWeight: '700' },
  objectGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  object: {
    flexGrow: 1,
    flexBasis: 96,
    minHeight: 112,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  objectSelected: { borderColor: Palette.accentBlue, backgroundColor: Palette.surfaceSky },
  objectMatched: { borderColor: Palette.brandPrimary, backgroundColor: Palette.surfaceMint, opacity: 0.85 },
  objectImage: { width: 88, height: 88 },
  check: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.brandPrimary,
  },
  checkMark: { color: Palette.textOnBrand, fontSize: 14, lineHeight: 17, fontWeight: '900' },
  namesTitle: { color: Palette.textPrimary, fontSize: 15, fontWeight: '800' },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  name: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.canvas,
  },
  nameMatched: { borderColor: Palette.border, backgroundColor: Palette.surfaceMint },
  /** The name being read aloud, so the child sees which word they are hearing. */
  nameSpeaking: { borderColor: Palette.actionPrimary, backgroundColor: Palette.canvasSecondary },
  nameText: { color: Palette.textPrimary, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  nameTextMatched: { color: Palette.brandPrimary },
  pressed: { opacity: 0.8 },
  answerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  answerItem: { alignItems: 'center', width: 88, gap: 2 },
  answerImage: { width: 64, height: 64 },
  answerName: { color: Palette.textPrimary, fontSize: 12, fontWeight: '700', textAlign: 'center' },
});
