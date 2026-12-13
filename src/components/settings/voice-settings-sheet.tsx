import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VoiceSettings } from '@/components/parent/voice-settings';
import { ReciterSettings } from '@/components/settings/reciter-settings';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

type VoiceSettingsSheetProps = {
  visible: boolean;
  onClose: () => void;
};

/**
 * The one place to change voices, opened from the Surah screen and from the Parent Dashboard.
 * Both open this same sheet, which reads and saves the same preferences:
 *  - the Quran reciter (`reciter-preference.ts`), and
 *  - the reading voice for Learn and Azkar (`voice-preferences.ts`).
 * There is no English translation audio from the Quran service, so no option is shown for it.
 */
export function VoiceSettingsSheet({ visible, onClose }: VoiceSettingsSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close voice settings" style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView edges={['bottom']} style={styles.sheet} testID="voice-settings-sheet">
          <View style={styles.header}>
            <ThemedText accessibilityRole="header" style={styles.title}>
              Voices
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close voice settings"
              onPress={onClose}
              hitSlop={6}
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
              testID="voice-settings-close">
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={20}
                weight="bold"
                tintColor={Palette.barkBrown}
              />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <ReciterSettings />
            <VoiceSettings />
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: Palette.scrim },
  sheet: {
    width: '100%',
    maxWidth: 720,
    maxHeight: '88%',
    alignSelf: 'center',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: Palette.canvas,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 8,
  },
  title: { color: Palette.textPrimary, fontSize: 22, fontWeight: '900' },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  pressed: { backgroundColor: Palette.canvasSecondary },
  body: { gap: 12, paddingHorizontal: 18, paddingBottom: 24 },
});
