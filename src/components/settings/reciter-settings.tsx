import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { SecondaryButton } from '@/components/design/secondary-button';
import { VoiceOption } from '@/components/parent/voice-settings';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { getAudioSupport, playAudio, stopAudio } from '@/services/audio/audio-service';
import { getQuranContentServices, type Reciter } from '@/services/quran/content-services';
import { resolveReciterId } from '@/services/quran/quran-api';
import { getReciterChoice, setReciterChoice, subscribeReciterChoice } from '@/services/quran/reciter-preference';

type LoadState = { status: 'loading' } | { status: 'ready'; reciters: Reciter[] } | { status: 'error'; message: string };
type Preview = { reciterId: number; status: 'loading' | 'playing' | 'error'; message?: string };

/**
 * The sample a parent hears when choosing a reciter: the first ayah of Surah Al-Ikhlas, a few
 * seconds long. The recording is the reciter's own file from the Quran service, fetched the same
 * way as during learning; only the ayah is fixed here.
 */
const SAMPLE = { surah: 112, ayah: 1 } as const;
const SAMPLE_FAILED = 'The sample could not be played. Check the internet connection and tap again.';

/**
 * The Quran reciters the Quran service offers, one recording per ayah. Tapping a reciter selects
 * it and plays a short sample of that reciter; tapping another stops the first sample. The list
 * always comes from the service, and the choice is saved on this device.
 *
 * A sample only plays sound. It never touches a child's lesson, reading position or practice.
 * Because the app has one audio player, a sample does stop any recitation that was playing.
 */
export function ReciterSettings() {
  const saved = useSyncExternalStore(subscribeReciterChoice, getReciterChoice, getReciterChoice);
  const audio = getQuranContentServices().audio;
  const [loadedState, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState<Preview | null>(null);
  const request = useRef(0);
  const state: LoadState = audio ? loadedState : { status: 'error', message: 'Reciters are not available right now.' };

  useEffect(() => {
    let cancelled = false;
    if (!audio) return;
    void audio.getReciters().then((result) => {
      if (cancelled) return;
      if (result.status === 'ready') setState({ status: 'ready', reciters: result.data });
      else setState({ status: 'error', message: result.status === 'error' ? result.message : result.reason });
    });
    return () => {
      cancelled = true;
    };
  }, [attempt, audio]);

  const active = preview !== null && preview.status !== 'error';
  const stopPreview = useCallback(() => {
    request.current += 1;
    setPreview(null);
    if (active) stopAudio();
  }, [active]);

  // Closing the settings or sending the app to the background stops a sample that is playing.
  const previewing = useRef(false);
  useEffect(() => {
    previewing.current = active;
  }, [active]);
  useEffect(
    () => () => {
      if (previewing.current) {
        request.current += 1;
        stopAudio();
      }
    },
    [],
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active' && previewing.current) {
        request.current += 1;
        stopAudio();
        setPreview(null);
      }
    });
    return () => subscription.remove();
  }, []);

  async function playSample(reciterId: number) {
    const mine = ++request.current;
    setPreview({ reciterId, status: 'loading' });
    const support = getAudioSupport();
    if (!support.available) {
      setPreview({ reciterId, status: 'error', message: support.reason });
      return;
    }
    const result = audio ? await audio.getAyahAudio(SAMPLE.surah, SAMPLE.ayah, reciterId) : null;
    if (mine !== request.current) return;
    if (!result || result.status !== 'ready') {
      setPreview({ reciterId, status: 'error', message: SAMPLE_FAILED });
      return;
    }
    setPreview({ reciterId, status: 'playing' });
    try {
      await playAudio(result.data);
      if (mine === request.current) setPreview(null);
    } catch {
      if (mine === request.current) setPreview({ reciterId, status: 'error', message: SAMPLE_FAILED });
    }
  }

  function choose(reciterId: number) {
    void setReciterChoice(reciterId);
    // Tapping the reciter whose sample is playing stops it; any other tap plays that reciter.
    if (preview?.reciterId === reciterId && preview.status !== 'error') stopPreview();
    else void playSample(reciterId);
  }

  const selected = state.status === 'ready' ? resolveReciterId(saved, state.reciters) : null;

  return (
    <View style={styles.card} testID="reciter-settings">
      <ThemedText accessibilityRole="header" style={styles.title}>
        Quran reciter
      </ThemedText>
      <ThemedText type="small" style={styles.note}>
        Tap a reciter to choose them and hear a short sample.
      </ThemedText>
      {state.status === 'loading' ? (
        <ThemedText type="small" style={styles.note} testID="reciter-settings-loading">
          Finding reciters…
        </ThemedText>
      ) : state.status === 'error' ? (
        <View style={styles.error} testID="reciter-settings-error">
          <ThemedText type="small" style={styles.note}>
            {state.message}
          </ThemedText>
          <SecondaryButton
            onPress={() => {
              setState({ status: 'loading' });
              setAttempt((count) => count + 1);
            }}>
            Try again
          </SecondaryButton>
        </View>
      ) : (
        <View accessibilityRole="radiogroup" style={styles.options}>
          {state.reciters.map((reciter) => {
            const sample = preview?.reciterId === reciter.id ? preview : null;
            return (
              <View key={reciter.id} style={styles.option}>
                <VoiceOption
                  label={reciter.name}
                  detail={reciter.style}
                  selected={selected === reciter.id}
                  onPress={() => choose(reciter.id)}
                  audio={sample ? (sample.status === 'error' ? 'error' : sample.status) : 'idle'}
                  testID={`reciter-option-${reciter.id}`}
                />
                {sample?.status === 'error' ? (
                  <ThemedText
                    type="small"
                    accessibilityRole="alert"
                    style={styles.sampleError}
                    testID={`reciter-sample-error-${reciter.id}`}>
                    {sample.message}
                  </ThemedText>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  title: { color: Palette.barkBrown, fontSize: 16, fontWeight: '900' },
  note: { color: Palette.textSecondary, lineHeight: 19 },
  options: { gap: 6 },
  option: { gap: 4 },
  sampleError: { color: Palette.feedbackErrorText, lineHeight: 18, paddingHorizontal: 4 },
  error: { gap: 8 },
});
