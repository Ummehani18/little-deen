import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

type GoogleSignInButtonProps = {
  disabled: boolean;
  loading: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

const GOOGLE_MARK = require('../../assets/images/brand/google-g.webp');

/**
 * "Sign in with Google", styled for Little Deen: a cream button with an emerald outline, the
 * four-colour Google "G" and Deep Ink text. It looks muted when sign-in is unavailable.
 */
export function GoogleSignInButton({ disabled, loading, onPress, style }: GoogleSignInButtonProps) {
  const unavailable = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Sign in with Google"
      accessibilityState={{ disabled: unavailable, busy: loading }}
      disabled={unavailable}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.disabled,
        pressed && !unavailable && styles.pressed,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={Palette.brandPrimary} />
      ) : (
        <View style={styles.content}>
          <Image
            source={GOOGLE_MARK}
            resizeMode="contain"
            fadeDuration={0}
            style={[styles.mark, disabled && styles.markDisabled]}
          />
          <ThemedText style={[styles.label, disabled && styles.labelDisabled]}>
            Sign in with Google
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: Palette.brandPrimary,
    borderRadius: 18,
    backgroundColor: Palette.canvas,
  },
  pressed: {
    backgroundColor: Palette.surfaceMint,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.canvasSecondary,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  mark: {
    width: 22,
    height: 22,
  },
  markDisabled: {
    opacity: 0.55,
  },
  label: {
    color: Palette.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  labelDisabled: {
    color: Palette.textSecondary,
  },
});
