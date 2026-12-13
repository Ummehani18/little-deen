import { SymbolView } from 'expo-symbols';
import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { getAvailableVoices, isSpeechInBuild, NATIVE_SPEECH_NOTE, speechController, type VoiceInfo } from '@/services/audio/audio-service';
import {
  getVoiceChoices,
  setPreferredVoice,
  subscribeVoiceChoices,
  type VoiceLanguage,
} from '@/services/audio/voice-preferences';
import { primarySubtag } from '@/services/audio/voice-selection';

const LANGUAGES: readonly { id: VoiceLanguage; title: string; sample: string }[] = [
  { id: 'en', title: 'English reading voice', sample: 'Hello! This is how Little Deen reads aloud.' },
  // A plain greeting ("welcome"), not religious text.
  { id: 'ar', title: 'Arabic reading voice', sample: 'مرحبا بك' },
];

/**
 * Lets a parent choose which installed device voice reads Learn and Azkar text aloud. Only voices
 * the device reports are listed; nothing is invented. "Automatic" picks the best match for the
 * device language. A chosen voice that is later removed from the device is ignored. This voice is
 * never used for the Quran, which is always a real reciter's recording.
 */
export function VoiceSettings() {
  const owner = useId();
  const [voices, setVoices] = useState<VoiceInfo[] | null>(null);
  const choices = useSyncExternalStore(subscribeVoiceChoices, getVoiceChoices, getVoiceChoices);
  const speech = useSyncExternalStore(speechController.subscribe, speechController.getState, speechController.getState);

  useEffect(() => {
    let cancelled = false;
    void getAvailableVoices().then((list) => {
      if (!cancelled) setVoices(list);
    });
    return () => {
      cancelled = true;
      if (speechController.getState().owner?.startsWith(owner)) speechController.stop();
    };
  }, [owner]);

  if (!isSpeechInBuild()) {
    return (
      <View style={styles.card} testID="voice-settings">
        <ThemedText style={styles.title}>Reading voice for Learn and Azkar</ThemedText>
        <ThemedText type="small" style={styles.note} testID="voice-settings-unavailable">
          {NATIVE_SPEECH_NOTE}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.card} testID="voice-settings">
      <ThemedText style={styles.title}>Reading voice for Learn and Azkar</ThemedText>
      <ThemedText type="small" style={styles.note}>
        Tap a voice to choose it and hear how it sounds. It reads words and instructions aloud. The Quran is always
        recited by a real reciter.
      </ThemedText>
      {voices === null ? (
        <ThemedText type="small" style={styles.note}>
          Looking for voices…
        </ThemedText>
      ) : (
        LANGUAGES.map((language) => {
          const options = voices.filter((voice) => primarySubtag(voice.language) === language.id);
          const chosen = options.some((voice) => voice.identifier === choices[language.id]) ? choices[language.id] : undefined;
          return (
            <View key={language.id} style={styles.group} testID={`voice-settings-${language.id}`}>
              <ThemedText style={styles.groupTitle}>{language.title}</ThemedText>
              {options.length === 0 ? (
                <ThemedText type="small" style={styles.note} testID={`voice-settings-${language.id}-none`}>
                  No {language.id === 'en' ? 'English' : 'Arabic'} voice is on this device yet. You can add one in the
                  device&apos;s settings.
                </ThemedText>
              ) : (
                <>
                  <View accessibilityRole="radiogroup" style={styles.options}>
                    {[null, ...options].map((voice) => {
                      // Tapping a voice chooses it and reads a short sample with it straight away.
                      const id = voice?.identifier ?? 'auto';
                      const sampleOwner = `${owner}:${language.id}:${id}`;
                      const playing = speech.owner === sampleOwner && speech.status !== 'idle';
                      return (
                        <VoiceOption
                          key={id}
                          label={
                            voice
                              ? `${voice.name} · ${voice.language}${voice.quality === 'Enhanced' ? ' · enhanced' : ''}`
                              : 'Automatic (recommended)'
                          }
                          selected={voice ? chosen === voice.identifier : !chosen}
                          audio={playing ? (speech.status === 'starting' ? 'loading' : 'playing') : 'idle'}
                          onPress={() => {
                            void setPreferredVoice(language.id, voice?.identifier ?? null);
                            if (playing) {
                              speechController.stop();
                              return;
                            }
                            void speechController.speak(language.sample, language.id, sampleOwner, {
                              voiceIdentifier: voice?.identifier,
                            });
                          }}
                          testID={`voice-option-${language.id}-${id}`}
                        />
                      );
                    })}
                  </View>
                  {options.length === 1 ? (
                    <ThemedText type="small" style={styles.note}>
                      Only one {language.id === 'en' ? 'English' : 'Arabic'} voice is installed, so every choice sounds
                      the same.
                    </ThemedText>
                  ) : null}
                  {speech.messageOwner?.startsWith(`${owner}:${language.id}:`) && speech.message ? (
                    <ThemedText type="small" accessibilityRole="alert" style={styles.note}>
                      {speech.message}
                    </ThemedText>
                  ) : null}
                </>
              )}
            </View>
          );
        })
      )}
    </View>
  );
}

type OptionAudio = 'idle' | 'loading' | 'playing' | 'error';

/**
 * One choice in a list of voices or reciters. With `audio`, the option also shows its sample's
 * state: a speaker while idle, a playing indicator, or a warning when the sample failed.
 */
export function VoiceOption({
  label,
  detail,
  selected,
  onPress,
  audio,
  testID,
}: {
  label: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
  audio?: OptionAudio;
  testID: string;
}) {
  const audioText =
    audio === 'playing' ? 'Playing sample' : audio === 'loading' ? 'Loading sample' : audio === 'error' ? 'Sample failed' : undefined;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      accessibilityLabel={[label, detail, audioText].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.option, selected && styles.optionSelected, pressed && styles.pressed]}
      testID={testID}>
      <View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View>
      <View style={styles.optionCopy}>
        <ThemedText style={styles.optionText}>{label}</ThemedText>
        {detail ? <ThemedText style={styles.optionDetail}>{detail}</ThemedText> : null}
      </View>
      {audio ? (
        <View
          style={[styles.audio, audio === 'playing' && styles.audioPlaying, audio === 'error' && styles.audioError]}
          testID={`${testID}-audio-${audio}`}>
          {audio === 'error' ? (
            <ThemedText style={styles.audioErrorText}>!</ThemedText>
          ) : (
            <SymbolView
              name={
                audio === 'playing'
                  ? { ios: 'stop.fill', android: 'stop', web: 'stop' }
                  : audio === 'loading'
                    ? { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' }
                    : { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }
              }
              size={16}
              weight="bold"
              tintColor={audio === 'playing' ? Palette.textOnBark : Palette.barkBrown}
            />
          )}
        </View>
      ) : null}
    </Pressable>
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
  group: { gap: 8, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Palette.border },
  groupTitle: { color: Palette.textPrimary, fontSize: 14, fontWeight: '800' },
  options: { gap: 6 },
  option: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  optionSelected: { borderColor: Palette.barkBrown, backgroundColor: Palette.canvasSecondary },
  audio: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  // A filled brown circle while the sample plays: textOnBark on barkBrown is 7.8:1.
  audioPlaying: { backgroundColor: Palette.barkBrown, borderColor: Palette.barkBrown },
  audioError: { borderColor: Palette.feedbackError, backgroundColor: Palette.feedbackErrorSurface },
  audioErrorText: { color: Palette.feedbackErrorText, fontSize: 16, lineHeight: 20, fontWeight: '900' },
  pressed: { opacity: 0.85 },
  radio: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Palette.borderInput,
  },
  radioSelected: { borderColor: Palette.barkBrown },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Palette.barkBrown },
  optionCopy: { flex: 1, minWidth: 0 },
  optionText: { color: Palette.textPrimary, fontSize: 14, lineHeight: 19 },
  optionDetail: { color: Palette.textSecondary, fontSize: 12, lineHeight: 16 },
});
