import type { ReactNode } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { Fonts, Palette } from '@/constants/theme';

import { ThemedText } from '../themed-text';

type InputFieldProps = TextInputProps & {
  label: string;
  error?: string;
  helperText?: string;
  trailingAction?: ReactNode;
  containerStyle?: ViewStyle;
};

export function InputField({
  label,
  error,
  helperText,
  trailingAction,
  containerStyle,
  style,
  accessibilityLabel,
  ...inputProps
}: InputFieldProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <ThemedText type="smallBold" style={styles.label}>
        {label}
      </ThemedText>
      <View style={[styles.inputFrame, error && styles.inputError]}>
        <TextInput
          {...inputProps}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityHint={error || helperText}
          placeholderTextColor={Palette.textPlaceholder}
          selectionColor={Palette.brandPrimary}
          style={[styles.input, style]}
        />
        {trailingAction}
      </View>
      {error ? (
        <ThemedText accessibilityRole="alert" style={styles.errorText}>
          {error}
        </ThemedText>
      ) : helperText ? (
        <ThemedText type="small" style={styles.helperText}>
          {helperText}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  label: {
    color: Palette.textPrimary,
  },
  inputFrame: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Palette.borderInput,
    borderRadius: 16,
    backgroundColor: Palette.surface,
    shadowColor: Palette.textPrimary,
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    paddingHorizontal: 14,
  },
  inputError: {
    borderColor: Palette.feedbackError,
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: Palette.textPrimary,
    fontFamily: Fonts.sans,
    fontSize: 16,
    paddingVertical: 12,
  },
  helperText: {
    color: Palette.textSecondary,
  },
  errorText: {
    color: Palette.feedbackErrorText,
    fontSize: 12,
    lineHeight: 16,
  },
});
