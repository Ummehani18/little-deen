import { SymbolView } from 'expo-symbols';
import { useCallback, useId } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useSpeechState, useStopOnLeave } from '@/components/audio/speech-controls';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { isSpeechInBuild, speechController } from '@/services/audio/audio-service';

type MeaningSpeechProps = {
  ayah: number;
  /** The English translation shown on screen. Only this text is ever spoken. */
  translation: string;
};

/**
 * "Read English meaning": the device's English voice reads the translation of one ayah.
 *
 * This is kept apart from the Quran recitation on purpose:
 *  - only the English translation is passed in, never the Arabic, and the language is fixed to
 *    English, so the device voice can never be used for Quranic Arabic;
 *  - it is labelled as the device voice, next to a note that the Quran is a real reciter;
 *  - it uses the reading voice chosen for Learn and Azkar (`voice-preferences.ts`).
 * Starting it stops the recitation, and starting the recitation stops it, so they never overlap.
 */
export function MeaningSpeech({ ayah, translation }: MeaningSpeechProps) {
  const owner = useId();
  const speech = useSpeechState();
  const mine = speech.owner === owner;
  const active = mine && (speech.status === 'starting' || speech.status === 'speaking' || speech.status === 'paused');
  const message = speech.messageOwner === owner ? speech.message : null;

  useStopOnLeave(useCallback(() => speechController.getState().owner === owner, [owner]));

  if (!isSpeechInBuild()) return null;

  const label = active
    ? speech.status === 'starting'
      ? 'Getting the voice ready…'
      : 'Stop reading'
    : 'Read English meaning';

  return (
    <View style={styles.wrapper} testID="meaning-speech">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={active ? `Stop reading the English meaning of ayah ${ayah}` : `Read the English meaning of ayah ${ayah} with the device voice`}
        accessibilityState={{ selected: active }}
        onPress={() => (active ? speechController.stop() : void speechController.speak(translation, 'en', owner))}
        style={({ pressed }) => [styles.button, active && styles.buttonActive, pressed && styles.pressed]}
        testID="meaning-speech-button">
        <SymbolView
          name={
            active
              ? { ios: 'stop.fill', android: 'stop', web: 'stop' }
              : { ios: 'speaker.wave.2.fill', android: 'volume_up', web: 'volume_up' }
          }
          size={18}
          weight="bold"
          tintColor={Palette.brandPrimary}
        />
        <ThemedText style={styles.label}>{label}</ThemedText>
        <ThemedText style={styles.badge} testID="meaning-speech-badge">
          Device voice
        </ThemedText>
      </Pressable>
      {message ? (
        <ThemedText type="small" accessibilityRole="alert" style={styles.message} testID="meaning-speech-message">
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 6 },
  button: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.canvas,
  },
  buttonActive: { backgroundColor: Palette.surfaceMint },
  pressed: { opacity: 0.85 },
  // brandPrimary on canvas is 5.3:1.
  label: { color: Palette.brandPrimary, fontSize: 14, lineHeight: 19, fontWeight: '800' },
  badge: {
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: Palette.canvasSecondary,
    color: Palette.textSecondary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '800',
  },
  message: { color: Palette.textPrimary, lineHeight: 19 },
});
