import type { PropsWithChildren } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Palette } from '@/constants/theme';

import { ThemedText } from '../themed-text';

type PrimaryButtonProps = PropsWithChildren<{
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}>;

export function PrimaryButton({
  children,
  onPress,
  disabled = false,
  loading = false,
  accessibilityLabel,
  style,
}: PrimaryButtonProps) {
  const unavailable = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        unavailable && styles.disabled,
        pressed && !unavailable && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={Palette.textOnAction} />
      ) : (
        <ThemedText style={[styles.label, disabled && styles.disabledLabel]}>{children}</ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: 18,
    backgroundColor: Palette.actionPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  label: {
    color: Palette.textOnAction,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  disabled: {
    backgroundColor: Palette.actionDisabled,
  },
  disabledLabel: {
    color: Palette.textSecondary,
  },
  pressed: {
    backgroundColor: Palette.actionPressed,
    transform: [{ scale: 0.99 }],
  },
});
