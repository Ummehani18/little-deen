import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Easing, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { SpeechControls } from '@/components/audio/speech-controls';
import { BrandTree } from '@/components/brand/brand-tree';
import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { FeedbackBanner } from '@/components/learn/feedback-banner';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import type { AzkarItem } from '@/content/azkar';
import { useProgress } from '@/providers/progress-provider';
import { getAudioSupport, playAudio, stopAudio } from '@/services/audio/audio-service';
import {
  createRecitationCounter,
  retryMessage,
  type CounterDecision,
  type RecitationCounter,
} from '@/services/speech/recitation-counter';
import { getSpeechSupport, type RecognitionResult } from '@/services/speech/speech-recognition';
import { testContentActive } from '@/testing/test-hooks';

import { RecitationScene } from './recitation-scene';
import type { SceneKind } from './scene-spec';
import { useVoiceCounting, VoiceCountingPanel, type VoiceState } from './voice-counting';

export const ARABIC_SPEECH_DISCLAIMER =
  'This is device-generated speech, not an authentic Quranic or Hadith recitation. Pronunciation and Tajweed are not verified.';

type DhikrPracticeProps = {
  /** Used to tell this Dhikr apart in saved progress, for example `morning:first-dhikr`. */
  dhikrKey: string;
  item: AzkarItem;
  /**
   * The Morning bird scene or the Evening bicycle scene, with voice counting where available.
   * Leave it out (After Salah, Before Sleeping) for the growing tree, exactly as before.
   */
  scene?: SceneKind;
  onDone: () => void;
};

/**
 * One Dhikr: the text, a counter, audio, and a picture that moves as the child counts. The
 * picture shows counting progress. It is not a measure of anyone's worship.
 *
 * Every count goes through one recitation counter. A tap adds one and is labelled as counted by
 * tap. A voice result adds one only when the counter accepts it.
 */
export function DhikrPractice({ dhikrKey, item, scene, onDone }: DhikrPracticeProps) {
  const { saveDhikrSession } = useProgress();
  const reduceMotion = useReducedMotion();
  const target = Math.max(1, item.repetitions);
  const [count, setCount] = useState(0);
  const [voiceCount, setVoiceCount] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [awarded, setAwarded] = useState(0);
  const [audioMessage, setAudioMessage] = useState('');
  const [playing, setPlaying] = useState(false);
  const [saveError, setSaveError] = useState('');
  const growth = useSharedValue(0);
  const speech = getSpeechSupport();
  const audioSupport = getAudioSupport();
  const spoken = item.spokenText ?? {};

  // One counter per attempt. Kept in a ref: it is only read and changed in event handlers.
  const counterRef = useRef<RecitationCounter | null>(null);
  const finishing = useRef(false);
  const getCounter = useCallback(() => {
    if (!counterRef.current) {
      counterRef.current = createRecitationCounter({ expectedPhrase: item.arabic, target });
    }
    return counterRef.current;
  }, [item.arabic, target]);

  // The latest values, for saving an unfinished session when the child leaves.
  const latest = useRef({ count: 0, completed: false });
  useEffect(() => {
    latest.current = { count, completed };
  }, [count, completed]);

  useEffect(() => {
    if (scene) return;
    const value = Math.min(1, count / target);
    if (reduceMotion) growth.set(value);
    else growth.set(withTiming(value, { duration: 600, easing: Easing.out(Easing.cubic) }));
  }, [count, target, growth, reduceMotion, scene]);

  useEffect(
    () => () => {
      stopAudio();
      const { count: finalCount, completed: wasCompleted } = latest.current;
      if (finalCount > 0 && !wasCompleted) {
        void saveDhikrSession({
          dhikrKey,
          title: item.title,
          repetitions: finalCount,
          target,
          completed: false,
        }).catch(() => undefined);
      }
    },
    // Runs on leaving the screen only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const finish = useCallback(
    async (total: number) => {
      if (finishing.current) return;
      finishing.current = true;
      setCompleted(true);
      try {
        const reward = await saveDhikrSession({
          dhikrKey,
          title: item.title,
          repetitions: total,
          target,
          completed: true,
        });
        setAwarded(reward.awarded);
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : 'Your progress could not be saved.');
      }
    },
    [dhikrKey, item.title, saveDhikrSession, target],
  );

  /** Applies a counter decision. Only `accepted` and `counted` change the count. */
  const apply = useCallback(
    (decision: CounterDecision) => {
      if (decision.kind !== 'accepted' && decision.kind !== 'counted') return;
      setCount(decision.count);
      setVoiceCount(getCounter().voiceCount);
      if (decision.complete) void finish(decision.count);
    },
    [finish, getCounter],
  );

  const handleVoiceResult = useCallback(
    (result: RecognitionResult): { state: VoiceState; message: string; done?: boolean } => {
      const decision = getCounter().handle(result);
      apply(decision);
      if (decision.kind === 'accepted') {
        return {
          state: 'accepted',
          message: decision.complete ? `Heard it! All ${target} done.` : `Heard it! ${decision.count} of ${target}.`,
          done: decision.complete,
        };
      }
      if (decision.kind === 'retry') return { state: 'retry', message: retryMessage(decision.reason) };
      if (decision.kind === 'ignored' && decision.reason === 'partial') return { state: 'processing', message: '' };
      if (decision.kind === 'ignored' && decision.reason === 'complete') return { state: 'accepted', message: '', done: true };
      // A repeat of a result already counted: nothing changes.
      return { state: 'listening', message: '' };
    },
    [apply, getCounter, target],
  );

  const voice = useVoiceCounting({ onResult: handleVoiceResult });

  function handleCount() {
    if (completed) return;
    apply(getCounter().addManual());
  }

  function handleAgain() {
    voice.stop();
    counterRef.current = null;
    finishing.current = false;
    setCount(0);
    setVoiceCount(0);
    setCompleted(false);
    setAwarded(0);
    setSaveError('');
  }

  async function handlePlay() {
    if (!item.audio) return;
    voice.stop();
    setAudioMessage('');
    setPlaying(true);
    try {
      await playAudio(item.audio);
    } catch {
      setAudioMessage('The recording could not be played.');
    } finally {
      setPlaying(false);
    }
  }

  const audioReady = audioSupport.available && item.audio !== null;
  const tapCount = count - voiceCount;
  const method =
    count === 0
      ? ''
      : voiceCount === 0
        ? 'Counted by tapping. Taps are not checked by voice.'
        : tapCount === 0
          ? 'Counted by voice: the app heard the words of this Dhikr.'
          : `${voiceCount} counted by voice, ${tapCount} by tapping.`;

  return (
    <View style={styles.wrapper} testID="dhikr-practice">
      {testContentActive() ? (
        <FeedbackBanner
          kind="retry"
          message="TEST CONTENT. This is placeholder text used by automated tests. It is not real Azkar or Quran."
          testID="test-content-banner"
        />
      ) : null}

      {scene ? (
        <View style={styles.sceneBlock}>
          <RecitationScene kind={scene} count={count} target={target} />
          <View style={styles.sceneCounter}>
            <ThemedText style={styles.count} testID="dhikr-count" accessibilityLiveRegion="polite">
              {count} / {target}
            </ThemedText>
            {method ? (
              <ThemedText type="small" style={styles.hint} testID="dhikr-count-method">
                {method}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.treeRow}>
          <BrandTree size={150} progress={growth} detailed={false} accessibilityLabel="A tree that grows as you count" />
          <View style={styles.counter}>
            <ThemedText style={styles.count} testID="dhikr-count" accessibilityLiveRegion="polite">
              {count} / {target}
            </ThemedText>
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: target, now: count }}
              style={styles.track}>
              <View style={[styles.fill, { width: `${(count / target) * 100}%` }]} />
            </View>
            <ThemedText type="small" style={styles.hint}>
              The tree grows as you count.
            </ThemedText>
          </View>
        </View>
      )}

      <View style={styles.textCard}>
        <ThemedText style={styles.label}>TITLE</ThemedText>
        <ThemedText style={styles.body} testID="dhikr-title">
          {item.title}
        </ThemedText>
        <SpeechControls
          text={item.title}
          spokenText={spoken.title}
          language="en"
          label="the title"
          testID="tts-dhikr-title"
        />

        <ThemedText style={styles.label}>ARABIC</ThemedText>
        <ThemedText type="arabic" style={styles.arabic} testID="dhikr-arabic">
          {item.arabic}
        </ThemedText>
        {item.containsQuran === false ? (
          <SpeechControls
            text={item.arabic}
            spokenText={spoken.arabic}
            language="ar"
            label="the Arabic"
            badge="System-generated speech"
            note={ARABIC_SPEECH_DISCLAIMER}
            testID="tts-dhikr-arabic"
          />
        ) : (
          // Quran text, or an item that does not say: the device voice never reads it.
          <ThemedText type="small" style={styles.note} testID="tts-dhikr-arabic-quran">
            This Dhikr contains words of the Quran, so the Arabic is not read by the device voice. Only a
            verified recitation can be played for it.
          </ThemedText>
        )}

        <ThemedText style={styles.label}>TRANSLITERATION</ThemedText>
        <ThemedText style={styles.body} testID="dhikr-transliteration">
          {item.transliteration}
        </ThemedText>
        <SpeechControls
          text={item.transliteration}
          spokenText={spoken.transliteration}
          language="transliteration"
          label="the transliteration"
          note="Read with an English voice, so Arabic sounds may not be exact."
          testID="tts-dhikr-transliteration"
        />

        <ThemedText style={styles.label}>MEANING</ThemedText>
        <ThemedText style={styles.body} testID="dhikr-meaning">
          {item.meaning}
        </ThemedText>
        <SpeechControls
          text={item.meaning}
          spokenText={spoken.meaning}
          language="en"
          label="the meaning"
          testID="tts-dhikr-meaning"
        />
        <ThemedText type="small" style={styles.source}>
          Source: {item.source}
        </ThemedText>
      </View>

      <SecondaryButton onPress={handlePlay} disabled={!audioReady || playing}>
        {playing ? 'Playing…' : 'Listen'}
      </SecondaryButton>
      {!audioReady ? (
        <ThemedText type="small" style={styles.note}>
          {item.audio === null
            ? 'The recording for this Dhikr has not been added yet.'
            : audioSupport.available
              ? ''
              : audioSupport.reason}
        </ThemedText>
      ) : null}
      {audioMessage ? <FeedbackBanner kind="retry" message={audioMessage} /> : null}

      {scene ? <VoiceCountingPanel voice={voice} disabled={completed} /> : null}

      {completed ? (
        <View style={styles.done} testID="dhikr-complete">
          <ThemedText style={styles.doneTitle}>{item.title}</ThemedText>
          <ThemedText style={styles.doneLine}>You counted {count} times. Well done!</ThemedText>
          <ThemedText style={styles.doneLine} testID="dhikr-dates">
            {awarded > 0 ? `+${awarded} Dates earned` : 'No new Dates today. You earned them already.'}
          </ThemedText>
          {saveError ? <FeedbackBanner kind="retry" message={saveError} /> : null}
          <PrimaryButton onPress={onDone}>Done</PrimaryButton>
          <SecondaryButton onPress={handleAgain}>Count again</SecondaryButton>
        </View>
      ) : (
        <Pressable
          testID="dhikr-count-button"
          accessibilityRole="button"
          accessibilityLabel={scene ? `Count by tap. ${count} of ${target}` : `Count. ${count} of ${target}`}
          onPress={handleCount}
          style={({ pressed }) => [styles.countButton, pressed && styles.pressed]}>
          <ThemedText style={styles.countButtonText}>{scene ? 'Count by tap' : 'Tap to count'}</ThemedText>
        </Pressable>
      )}

      {scene ? null : (
        <View style={styles.voice} testID="dhikr-voice">
          <ThemedText style={styles.voiceTitle}>Voice counting</ThemedText>
          <ThemedText type="small" style={styles.note}>
            {speech.available ? 'Voice counting is ready.' : speech.reason}
          </ThemedText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 14 },
  treeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  counter: { flex: 1, minWidth: 0, gap: 8 },
  sceneBlock: { gap: 8 },
  sceneCounter: { gap: 2 },
  count: { color: Palette.textPrimary, fontSize: 32, lineHeight: 38, fontWeight: '900' },
  track: {
    height: 12,
    overflow: 'hidden',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  fill: { height: '100%', borderRadius: 6, backgroundColor: Palette.brandPrimary },
  hint: { color: Palette.textSecondary },
  textCard: {
    gap: 6,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  label: { color: Palette.brandPrimary, fontSize: 11, fontWeight: '800', letterSpacing: 1.1, marginTop: 4 },
  arabic: { color: Palette.textPrimary, fontSize: 28, lineHeight: 48, textAlign: 'right' },
  body: { color: Palette.textPrimary, fontSize: 16, lineHeight: 24 },
  source: { color: Palette.textSecondary, marginTop: 6 },
  note: { color: Palette.textSecondary, lineHeight: 19 },
  countButton: {
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    backgroundColor: Palette.actionPrimary,
  },
  pressed: { backgroundColor: Palette.actionPressed, transform: [{ scale: 0.99 }] },
  countButtonText: { color: Palette.textOnAction, fontSize: 20, fontWeight: '900' },
  done: {
    gap: 10,
    padding: 18,
    borderRadius: 22,
    backgroundColor: Palette.surfaceMint,
  },
  doneTitle: { color: Palette.brandPrimary, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  doneLine: { color: Palette.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  voice: {
    gap: 4,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  voiceTitle: { color: Palette.textPrimary, fontSize: 14, fontWeight: '800' },
});
