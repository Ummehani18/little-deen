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
  /** `brand` is the warm bark brown used in Quran Learning. The default is the orange action colour. */
  tone?: 'action' | 'brand';
  testID?: string;
}>;

export function PrimaryButton({
  children,
  onPress,
  disabled = false,
  loading = false,
  accessibilityLabel,
  style,
  tone = 'action',
  testID,
}: PrimaryButtonProps) {
  const unavailable = disabled || loading;
  const brand = tone === 'brand';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.button,
        brand && styles.brand,
        unavailable && styles.disabled,
        pressed && !unavailable && (brand ? styles.brandPressed : styles.pressed),
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={brand ? Palette.textOnBark : Palette.textOnAction} />
      ) : (
        <ThemedText style={[styles.label, brand && styles.brandLabel, disabled && styles.disabledLabel]}>{children}</ThemedText>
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
  // textOnBark on barkBrown is 7.8:1; on barkBrownLight (pressed) 5.1:1.
  brand: { backgroundColor: Palette.barkBrown },
  brandLabel: { color: Palette.textOnBark },
  brandPressed: { backgroundColor: Palette.barkBrownLight, transform: [{ scale: 0.99 }] },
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
