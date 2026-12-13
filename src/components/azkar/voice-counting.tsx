import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { SecondaryButton } from '@/components/design/secondary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { stopAudio } from '@/services/audio/audio-service';
import {
  getSpeechRecognizer,
  getSpeechSupport,
  type RecognitionResult,
} from '@/services/speech/speech-recognition';

export type VoiceState = 'idle' | 'listening' | 'processing' | 'accepted' | 'retry' | 'error';

type UseVoiceCountingOptions = {
  /** Called for every result. Returns what happened, so the panel can show it. */
  onResult: (result: RecognitionResult) => { state: VoiceState; message: string; done?: boolean };
};

/**
 * Listening for a Dhikr with the speech recogniser, if one is available.
 *
 * The microphone is used only after the child taps "Start listening", and stops when the
 * child taps Stop, leaves the screen, the app goes to the background or the count is complete.
 * Results are judged by the recitation counter, never here.
 */
export function useVoiceCounting({ onResult }: UseVoiceCountingOptions) {
  const support = getSpeechSupport('ar');
  const [state, setState] = useState<VoiceState>('idle');
  const [message, setMessage] = useState('');
  const listening = useRef(false);
  const handler = useRef(onResult);
  useEffect(() => {
    handler.current = onResult;
  }, [onResult]);

  const stop = useCallback(() => {
    if (listening.current) {
      listening.current = false;
      getSpeechRecognizer()?.stop();
    }
    setState((current) => (current === 'listening' || current === 'processing' ? 'idle' : current));
  }, []);

  useEffect(() => stop, [stop]);
  useFocusEffect(useCallback(() => stop, [stop]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') stop();
    });
    return () => subscription.remove();
  }, [stop]);

  const start = useCallback(async () => {
    const recognizer = getSpeechRecognizer();
    if (!recognizer || listening.current) return;
    const language = recognizer.languages.find((tag) => tag.toLowerCase().startsWith('ar')) ?? 'ar';
    // No speech or recording may play while the microphone listens.
    stopAudio();
    listening.current = true;
    setState('listening');
    setMessage('');
    try {
      await recognizer.start({
        language,
        onResult: (result) => {
          if (!listening.current) return;
          const outcome = handler.current(result);
          setState(outcome.state);
          setMessage(outcome.message);
          if (outcome.done) stop();
        },
        onError: (error) => {
          listening.current = false;
          setState('error');
          setMessage(error || 'Listening stopped because of a problem. You can try again or count by tapping.');
        },
        onEnd: () => {
          listening.current = false;
          setState((current) => (current === 'listening' || current === 'processing' ? 'idle' : current));
        },
      });
    } catch {
      listening.current = false;
      setState('error');
      setMessage('Listening could not start. You can count by tapping instead.');
    }
  }, [stop]);

  return { support, state, message, start, stop, isListening: state === 'listening' || state === 'processing' };
}

export type VoiceCounting = ReturnType<typeof useVoiceCounting>;

const STATE_TEXT: Record<VoiceState, string> = {
  idle: 'Tap Start listening, then say the Dhikr once.',
  listening: 'Listening… say the Dhikr.',
  processing: 'Hearing you…',
  accepted: 'Heard it!',
  retry: 'Let us try that one again.',
  error: 'Listening stopped.',
};

/** Start / Stop listening, with clear listening, processing, accepted and retry states. */
export function VoiceCountingPanel({ voice, disabled }: { voice: VoiceCounting; disabled: boolean }) {
  if (!voice.support.available) {
    return (
      <View style={styles.panel} testID="voice-unavailable">
        <ThemedText style={styles.title}>Voice counting</ThemedText>
        <ThemedText type="small" style={styles.note}>
          {voice.support.reason}
        </ThemedText>
      </View>
    );
  }
  return (
    <View style={styles.panel} testID="voice-panel">
      <View style={styles.headerRow}>
        <ThemedText style={styles.title}>Voice counting</ThemedText>
        {voice.isListening ? (
          <View style={styles.micOn} testID="voice-mic-on" accessible accessibilityLabel="Microphone is on">
            <View style={styles.micDot} />
            <ThemedText style={styles.micText}>Microphone on</ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText
        style={[styles.state, voice.state === 'accepted' && styles.accepted, voice.state === 'retry' && styles.retry]}
        accessibilityLiveRegion="polite"
        testID={`voice-state-${voice.state}`}>
        {voice.message || STATE_TEXT[voice.state]}
      </ThemedText>
      <View style={styles.row}>
        <SecondaryButton
          style={styles.button}
          disabled={disabled || voice.isListening}
          onPress={() => void voice.start()}
          accessibilityLabel="Start listening">
          Start listening
        </SecondaryButton>
        <SecondaryButton
          style={styles.button}
          disabled={!voice.isListening}
          onPress={voice.stop}
          accessibilityLabel="Stop listening">
          Stop
        </SecondaryButton>
      </View>
      <ThemedText type="small" style={styles.note}>
        The app checks only that it heard the words of this Dhikr. It does not check pronunciation or Tajweed.
        Nothing is recorded.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 8,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { color: Palette.textPrimary, fontSize: 14, fontWeight: '800' },
  micOn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: Palette.feedbackErrorSurface,
  },
  micDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Palette.feedbackError },
  micText: { color: Palette.feedbackErrorText, fontSize: 12, fontWeight: '800' },
  state: { color: Palette.textPrimary, fontSize: 15, fontWeight: '700' },
  accepted: { color: Palette.brandPrimary },
  retry: { color: Palette.textPrimary },
  row: { flexDirection: 'row', gap: 8 },
  button: { flex: 1, minWidth: 0 },
  note: { color: Palette.textSecondary, lineHeight: 19 },
});
