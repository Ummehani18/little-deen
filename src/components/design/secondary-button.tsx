import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Palette } from '@/constants/theme';

import { ThemedText } from '../themed-text';

type SecondaryButtonProps = PropsWithChildren<{
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** Optional label style, for compact rows of buttons. */
  labelStyle?: StyleProp<TextStyle>;
}>;

export function SecondaryButton({
  children,
  onPress,
  disabled = false,
  accessibilityLabel,
  style,
  labelStyle,
}: SecondaryButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}>
      <ThemedText style={[styles.label, labelStyle, disabled && styles.disabledLabel]}>{children}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderWidth: 2,
    borderColor: Palette.borderStrong,
    borderRadius: 18,
    backgroundColor: Palette.canvasSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  label: {
    color: Palette.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    backgroundColor: Palette.actionDisabled,
    borderColor: Palette.actionDisabled,
  },
  disabledLabel: {
    color: Palette.textSecondary,
  },
  pressed: {
    opacity: 0.82,
  },
});
