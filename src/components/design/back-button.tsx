import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Palette } from '@/constants/theme';

type BackButtonProps = {
  onPress: () => void;
  accessibilityLabel?: string;
};

/** A plain back arrow for the top-left of a screen, with a 48 px touch target. */
export function BackButton({ onPress, accessibilityLabel = 'Back to profiles' }: BackButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <SymbolView
        name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
        size={24}
        weight="bold"
        tintColor={Palette.brandPrimary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  pressed: {
    backgroundColor: Palette.surfaceMint,
  },
});
