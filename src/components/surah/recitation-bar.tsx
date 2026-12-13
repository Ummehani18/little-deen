import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import type { RecitationSession, RecitationState } from '@/services/quran/recitation-session';

type RecitationBarProps = {
  session: RecitationSession | null;
  state: RecitationState;
};

/**
 * A small player docked at the bottom of the Surah screen. It appears only while an ayah is
 * loading, playing, paused or could not be played, so the reading page has no idle controls.
 */
export function RecitationBar({ session, state }: RecitationBarProps) {
  const insets = useSafeAreaInsets();
  if (!session || state.status === 'idle' || state.ayah === null) return null;
  const ayah = state.ayah;

  const label =
    state.status === 'loading'
      ? `Getting ayah ${ayah} ready…`
      : state.status === 'playing'
        ? `Listening to ayah ${ayah}`
        : state.status === 'paused'
          ? `Paused on ayah ${ayah}`
          : (state.message ?? 'The recitation could not be played.');

  return (
    <View style={[styles.bar, { paddingBottom: 8 + insets.bottom }]} testID="recitation-bar" accessibilityLiveRegion="polite">
      <View style={styles.copy}>
        <ThemedText style={styles.kicker}>QURAN RECITATION</ThemedText>
        <ThemedText style={styles.label} numberOfLines={2} testID="recitation-status">
          {label}
        </ThemedText>
      </View>
      <View style={styles.actions}>
        {state.status === 'error' ? (
          <BarButton
            icon={{ ios: 'arrow.clockwise', android: 'refresh', web: 'refresh' }}
            label={`Try ayah ${ayah} again`}
            onPress={() => void session.playAyah(ayah)}
            testID="recitation-retry"
          />
        ) : (
          <>
            <BarButton
              icon={
                state.status === 'paused'
                  ? { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
                  : { ios: 'pause.fill', android: 'pause', web: 'pause' }
              }
              label={state.status === 'paused' ? 'Resume recitation' : 'Pause recitation'}
              disabled={state.status === 'loading'}
              onPress={() => (state.status === 'paused' ? session.resume() : session.pause())}
              testID="recitation-toggle"
            />
            <BarButton
              icon={{ ios: 'repeat', android: 'repeat', web: 'repeat' }}
              label="Repeat this ayah"
              selected={state.repeat}
              onPress={() => session.setRepeat(!state.repeat)}
              testID="recitation-repeat"
            />
          </>
        )}
        <BarButton
          icon={{ ios: 'stop.fill', android: 'stop', web: 'stop' }}
          label="Stop recitation"
          onPress={session.stop}
          testID="recitation-stop"
        />
      </View>
    </View>
  );
}

function BarButton({
  icon,
  label,
  onPress,
  selected,
  disabled = false,
  testID,
}: {
  icon: SymbolViewProps['name'];
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  testID: string;
}) {
  return (
    <Pressable
      accessibilityRole={selected === undefined ? 'button' : 'switch'}
      accessibilityLabel={label}
      accessibilityState={selected === undefined ? { disabled } : { checked: selected, disabled }}
      aria-checked={selected}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        selected && styles.buttonSelected,
        disabled && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}
      testID={testID}>
      <SymbolView name={icon} size={20} weight="bold" tintColor={selected ? Palette.barkBrown : Palette.textOnBark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingLeft: 18,
    paddingRight: 10,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    backgroundColor: Palette.barkBrown,
  },
  // textOnBark on barkBrown is 7.8:1.
  copy: { flex: 1, minWidth: 0 },
  // textOnBarkMuted on barkBrown is 5.6:1.
  kicker: { color: Palette.textOnBarkMuted, fontSize: 10, lineHeight: 13, fontWeight: '800', letterSpacing: 1 },
  label: { color: Palette.textOnBark, fontSize: 14, lineHeight: 19, fontWeight: '800' },
  actions: { flexDirection: 'row', gap: 6 },
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: Palette.barkBrownLight,
  },
  buttonSelected: { backgroundColor: Palette.textOnBark },
  buttonDisabled: { opacity: 0.5 },
  pressed: { opacity: 0.8 },
});
