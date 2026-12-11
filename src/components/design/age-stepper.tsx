import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';

import { Palette } from '@/constants/theme';
import { MAX_CHILD_AGE, MIN_CHILD_AGE } from '@/types/journey';

import { ThemedText } from '../themed-text';

type AgeStepperProps = {
  value: number;
  onChange: (age: number) => void;
};

function clampAge(age: number) {
  return Math.min(MAX_CHILD_AGE, Math.max(MIN_CHILD_AGE, Math.round(age)));
}

/** A compact age card with a minus and a plus button. Ages stay between 4 and 12. */
export function AgeStepper({ value, onChange }: AgeStepperProps) {
  const age = clampAge(value);
  const canDecrease = age > MIN_CHILD_AGE;
  const canIncrease = age < MAX_CHILD_AGE;

  function handleAccessibilityAction(event: AccessibilityActionEvent) {
    if (event.nativeEvent.actionName === 'increment' && canIncrease) onChange(age + 1);
    if (event.nativeEvent.actionName === 'decrement' && canDecrease) onChange(age - 1);
  }

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Child's age"
      accessibilityValue={{ min: MIN_CHILD_AGE, max: MAX_CHILD_AGE, now: age, text: `${age} years old` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAccessibilityAction}
      style={styles.card}>
      <StepButton
        label="Decrease age"
        symbol="−"
        disabled={!canDecrease}
        onPress={() => onChange(clampAge(age - 1))}
      />
      <View style={styles.value} testID="age-value">
        <ThemedText style={styles.number}>{age}</ThemedText>
        <ThemedText type="small" style={styles.caption}>
          {age} years old
        </ThemedText>
      </View>
      <StepButton
        label="Increase age"
        symbol="+"
        disabled={!canIncrease}
        onPress={() => onChange(clampAge(age + 1))}
      />
    </View>
  );
}

type StepButtonProps = {
  label: string;
  symbol: string;
  disabled: boolean;
  onPress: () => void;
};

function StepButton({ label, symbol, disabled, onPress }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}>
      <ThemedText style={[styles.symbol, disabled && styles.symbolDisabled]}>{symbol}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: Palette.borderInput,
    borderRadius: 20,
    backgroundColor: Palette.surface,
  },
  value: {
    flex: 1,
    alignItems: 'center',
  },
  number: {
    color: Palette.textPrimary,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
  },
  caption: {
    color: Palette.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  button: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 26,
    backgroundColor: Palette.brandPrimary,
  },
  buttonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
  buttonDisabled: {
    backgroundColor: Palette.actionDisabled,
  },
  symbol: {
    color: Palette.textOnBrand,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '800',
  },
  symbolDisabled: {
    color: Palette.textSecondary,
  },
});
