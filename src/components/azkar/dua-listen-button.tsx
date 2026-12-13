import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { recitationFor, type Dua } from '@/content/azkar-content';
import { getAudioSupport, playAudio, stopAudio } from '@/services/audio/audio-service';
import { getQuranContentServices } from '@/services/quran/content-services';
import { resolveReciterId } from '@/services/quran/quran-api';
import { getReciterChoice, subscribeReciterChoice } from '@/services/quran/reciter-preference';

export const NO_RECITATION_MESSAGE = 'The recitation for this dua is not ready yet.';
const LOAD_FAILED = 'The recitation could not be played. Please try again.';

type Status = 'idle' | 'loading' | 'playing' | 'error';

/**
 * The one Listen / Stop button of a dua. It plays the authentic recitation of the dua's Arabic,
 * with the reciter chosen in the voice settings, through the same audio player as Quran Learning.
 * It never uses the device voice and never reads the translation.
 *
 * Only a dua that is Quran text with a verse reference has a recitation (see `recitationFor`).
 * For every other dua the button is switched off and says so; nothing else is played in its place.
 * Tapping Listen again plays from the beginning. The audio stops when the dua changes, when the
 * screen is left and when the app goes to the background. Mount it with `key={dua.id}`.
 */
export function DuaListenButton({ dua, testID = 'dua-listen' }: { dua: Dua; testID?: string }) {
  const recitation = recitationFor(dua);
  const saved = useSyncExternalStore(subscribeReciterChoice, getReciterChoice, getReciterChoice);
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const request = useRef(0);
  /** True only while this button started the sound that is playing, so it never stops anyone else's. */
  const owns = useRef(false);

  const stop = useCallback(() => {
    request.current += 1;
    if (owns.current) stopAudio();
    owns.current = false;
    setStatus('idle');
  }, []);

  useEffect(() => stop, [stop]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') stop();
    });
    return () => subscription.remove();
  }, [stop]);

  async function play() {
    if (!recitation) return;
    const mine = ++request.current;
    setMessage(null);
    const support = getAudioSupport();
    if (!support.available) {
      setStatus('error');
      setMessage(support.reason);
      return;
    }
    setStatus('loading');
    const audio = getQuranContentServices().audio;
    const result = audio ? await audio.getAyahAudio(recitation.surah, recitation.ayah, resolveReciterId(saved)) : null;
    if (mine !== request.current) return;
    if (!result || result.status !== 'ready') {
      setStatus('error');
      setMessage(LOAD_FAILED);
      return;
    }
    owns.current = true;
    setStatus('playing');
    try {
      await playAudio(result.data);
      if (mine === request.current) {
        owns.current = false;
        setStatus('idle');
      }
    } catch {
      if (mine === request.current) {
        owns.current = false;
        setStatus('error');
        setMessage(LOAD_FAILED);
      }
    }
  }

  if (!recitation) {
    return (
      <View style={styles.wrap}>
        <View accessibilityRole="button" accessibilityState={{ disabled: true }} accessibilityLabel="Listen" style={[styles.button, styles.disabled]} testID={`${testID}-disabled`}>
          <View style={[styles.triangle, styles.triangleDisabled]} />
          <ThemedText style={[styles.label, styles.labelDisabled]}>Listen</ThemedText>
        </View>
        <ThemedText type="small" style={styles.note} testID="dua-listen-unavailable">
          {NO_RECITATION_MESSAGE}
        </ThemedText>
      </View>
    );
  }

  const active = status === 'loading' || status === 'playing';
  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={active ? 'Stop' : 'Listen'}
        onPress={active ? stop : () => void play()}
        style={({ pressed }) => [styles.button, active && styles.active, pressed && styles.pressed]}
        testID={testID}>
        {active ? <View style={styles.square} /> : <View style={styles.triangle} />}
        <ThemedText style={[styles.label, active && styles.labelActive]} testID={`${testID}-label`}>
          {active ? 'Stop' : 'Listen'}
        </ThemedText>
      </Pressable>
      {message ? (
        <ThemedText type="small" accessibilityRole="alert" style={styles.note} testID="dua-listen-message">
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, alignItems: 'flex-start' },
  button: {
    minHeight: 48,
    minWidth: 132,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
    borderRadius: 24,
    backgroundColor: Palette.barkBrown,
  },
  active: { backgroundColor: Palette.brandPrimary },
  disabled: { backgroundColor: Palette.actionDisabled },
  pressed: { opacity: 0.85 },
  label: { color: Palette.textOnBark, fontSize: 16, fontWeight: '900' },
  labelActive: { color: Palette.textOnBrand },
  labelDisabled: { color: Palette.textSecondary },
  triangle: {
    width: 0,
    height: 0,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderLeftWidth: 11,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: Palette.textOnBark,
  },
  triangleDisabled: { borderLeftColor: Palette.textSecondary },
  square: { width: 13, height: 13, borderRadius: 2, backgroundColor: Palette.textOnBrand },
  note: { color: Palette.textSecondary, lineHeight: 19 },
});
