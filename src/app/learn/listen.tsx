import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ItemSpeechMessage, useItemSpeech } from '@/components/audio/speech-controls';
import { PrimaryButton } from '@/components/design/primary-button';
import { CompletionSummary } from '@/components/learn/completion-summary';
import { FeedbackBanner } from '@/components/learn/feedback-banner';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { LISTEN_WORDS, type ListenWord } from '@/content/learn';
import { useProgress } from '@/providers/progress-provider';
import { getAudioSupport, playAudio, stopAudio } from '@/services/audio/audio-service';
import { shuffle } from '@/services/shuffle';
import { getTestHooks } from '@/testing/test-hooks';

/** Only the automated test bundle can pretend the recordings exist. Never true in a real build. */
function recordingsPretendedForTests(): boolean {
  return Boolean(getTestHooks()?.audio);
}

type Round = { word: ListenWord; options: ListenWord[] };

function buildRounds(): Round[] {
  return shuffle(LISTEN_WORDS).map((word) => {
    const others = shuffle(LISTEN_WORDS.filter((other) => other.id !== word.id)).slice(0, 3);
    return { word, options: shuffle([word, ...others]) };
  });
}

export default function ListenAndIdentifyScreen() {
  const support = getAudioSupport();
  const missing = recordingsPretendedForTests() ? [] : LISTEN_WORDS.filter((word) => !word.audio);

  if (!support.available || missing.length > 0) {
    return <ComingSoon />;
  }
  return <ListenGame />;
}

/** Shown until the activity is ready. Friendly and short: nothing here is about how it is built. */
function ComingSoon() {
  return (
    <ScreenShell title="Coming Soon" eyebrow="LEARN" backHref="/learn" trailing={<DatesBadge />} testID="listen-page">
      <View style={styles.notice} testID="listen-unavailable">
        <ThemedText aria-hidden style={styles.noticeIcon}>
          ?
        </ThemedText>
        <ThemedText accessibilityRole="header" style={styles.noticeTitle}>
          Coming Soon
        </ThemedText>
        <ThemedText style={styles.noticeBody}>
          Fun lessons and interactive activities are on their way! Soon, you can explore Islamic knowledge through
          stories, quizzes, games, and little challenges.
        </ThemedText>
      </View>
      <PrimaryButton onPress={() => router.dismissTo('/learn')}>Back to Learn</PrimaryButton>
    </ScreenShell>
  );
}

function ListenGame() {
  const { completeLearn } = useProgress();
  const speech = useItemSpeech('en');
  const [rounds] = useState(buildRounds);
  const [index, setIndex] = useState(0);
  const [played, setPlayed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [wrong, setWrong] = useState<readonly string[]>([]);
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);
  const [firstTry, setFirstTry] = useState(0);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState<{ awarded: number } | null>(null);
  const finishing = useRef(false);

  useEffect(() => () => stopAudio(), []);

  const round = rounds[index]!;

  async function handlePlay() {
    setMessage('');
    setPlaying(true);
    try {
      if (recordingsPretendedForTests() || round.word.audio) {
        await playAudio(round.word.audio ?? 0);
      }
      setPlayed(true);
    } catch {
      setMessage('The recording could not be played. Try again.');
    } finally {
      setPlaying(false);
    }
  }

  function handleAnswer(option: ListenWord) {
    if (!played || answeredCorrectly) return;
    // After the child has heard the word and chosen, say only the chosen label. Before that the
    // device voice stays silent, so it can never stand in for the listening recording.
    void speech.speak({ id: option.id, label: option.label });
    if (option.id === round.word.id) {
      setAnsweredCorrectly(true);
      if (wrong.length === 0) setFirstTry((count) => count + 1);
    } else {
      setWrong((current) => [...current, option.id]);
    }
  }

  async function handleNext() {
    if (index + 1 < rounds.length) {
      setIndex(index + 1);
      setPlayed(false);
      setWrong([]);
      setAnsweredCorrectly(false);
      setMessage('');
      return;
    }
    if (finishing.current) return;
    finishing.current = true;
    try {
      const reward = await completeLearn({
        activity: 'listen',
        title: 'Listen and Identify',
        correct: firstTry,
        total: rounds.length,
      });
      setResult({ awarded: reward.awarded });
    } catch (error) {
      finishing.current = false;
      setMessage(error instanceof Error ? error.message : 'Your progress could not be saved.');
    }
  }

  if (result) {
    return (
      <ScreenShell title="Listen and Identify" eyebrow="LEARN" backHref="/learn" trailing={<DatesBadge />}>
        <CompletionSummary
          testID="listen-summary"
          activityName="Listen and Identify"
          image={require('../../assets/images/learn/objects/tasbeeh.webp')}
          learned={`You listened to ${rounds.length} words and picked the right one each time. ${firstTry} were right on the first try.`}
          answerTitle="The words"
          answer={
            <View style={styles.wordList}>
              {LISTEN_WORDS.map((word) => (
                <ThemedText key={word.id} type="small" style={styles.wordLine}>
                  <ThemedText type="smallBold">{word.label}</ThemedText> — {word.meaning}
                </ThemedText>
              ))}
            </View>
          }
          datesEarned={result.awarded}
          doneLabel="Back to Learn"
          onDone={() => router.dismissTo('/learn')}
          replayLabel="Play again"
          onReplay={() => router.replace('/learn/listen')}
        />
      </ScreenShell>
    );
  }

  const isLast = index + 1 === rounds.length;

  return (
    <ScreenShell
      title="Listen and Identify"
      eyebrow="LEARN"
      description="Press play, listen, then pick the word you heard."
      backHref="/learn"
      trailing={<DatesBadge />}
      speakDescription
      testID="listen-page">
      <ThemedText style={styles.progressText} testID="listen-progress">
        Word {index + 1} of {rounds.length}
      </ThemedText>

      <Pressable
        testID="listen-play"
        accessibilityRole="button"
        accessibilityLabel={played ? 'Play the word again' : 'Play the word'}
        accessibilityState={{ busy: playing, disabled: playing }}
        disabled={playing}
        onPress={handlePlay}
        style={({ pressed }) => [styles.play, pressed && styles.pressed]}>
        <ThemedText style={styles.playIcon}>{playing ? '…' : '▶'}</ThemedText>
        <ThemedText style={styles.playText}>{played ? 'Play again' : 'Play the word'}</ThemedText>
      </Pressable>

      {!played ? <FeedbackBanner kind="hint" message="Press play and listen first." /> : null}
      {message ? <FeedbackBanner kind="retry" message={message} /> : null}
      <ItemSpeechMessage speech={speech} testID="listen-speech-message" />

      <View style={styles.options}>
        {round.options.map((option) => {
          const isWrong = wrong.includes(option.id);
          const isRight = answeredCorrectly && option.id === round.word.id;
          return (
            <Pressable
              key={option.id}
              testID={`listen-option-${option.id}`}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ disabled: !played || isWrong || answeredCorrectly }}
              disabled={!played || isWrong || answeredCorrectly}
              onPress={() => handleAnswer(option)}
              style={({ pressed }) => [
                styles.option,
                !played && styles.optionLocked,
                isWrong && styles.optionWrong,
                isRight && styles.optionRight,
                pressed && styles.pressed,
              ]}>
              <ThemedText style={styles.optionText}>
                {isRight ? '✓ ' : isWrong ? '↻ ' : ''}
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {wrong.length > 0 && !answeredCorrectly ? (
        <FeedbackBanner kind="retry" message="Not quite. Listen again and try another word." testID="listen-feedback" />
      ) : null}
      {answeredCorrectly ? (
        <>
          <FeedbackBanner kind="correct" message={`Yes! It was “${round.word.label}”. ${round.word.meaning}`} testID="listen-feedback" />
          <PrimaryButton onPress={handleNext}>{isLast ? 'Finish' : 'Next word'}</PrimaryButton>
        </>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  notice: {
    alignItems: 'center',
    gap: 10,
    padding: 24,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surfaceMint,
  },
  noticeIcon: { fontSize: 40, lineHeight: 48 },
  noticeTitle: { color: Palette.barkBrown, fontSize: 26, lineHeight: 32, fontWeight: '900', textAlign: 'center' },
  noticeBody: { color: Palette.textPrimary, fontSize: 16, lineHeight: 25, textAlign: 'center' },
  progressText: { color: Palette.textSecondary, fontSize: 13, fontWeight: '700' },
  play: {
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 24,
    backgroundColor: Palette.actionPrimary,
  },
  pressed: { opacity: 0.82 },
  playIcon: { color: Palette.textOnAction, fontSize: 30, lineHeight: 34, fontWeight: '900' },
  playText: { color: Palette.textOnAction, fontSize: 16, fontWeight: '800' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.canvas,
  },
  optionLocked: { opacity: 0.55 },
  optionWrong: { borderColor: Palette.feedbackRetry, backgroundColor: Palette.canvasSecondary, opacity: 0.8 },
  optionRight: { borderColor: Palette.feedbackCorrect, backgroundColor: Palette.surfaceMint },
  optionText: { color: Palette.textPrimary, fontSize: 17, fontWeight: '800' },
  wordList: { gap: 6 },
  wordLine: { color: Palette.textPrimary, lineHeight: 20 },
});
