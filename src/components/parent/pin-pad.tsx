import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { PIN_LENGTH } from '@/services/parent-pin';

type PinPadProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'delete'] as const;

/** Dots and a number pad. It does not use the phone keyboard, so it fits small screens. */
export function PinPad({ value, onChange, disabled = false }: PinPadProps) {
  function press(key: string) {
    if (disabled) return;
    if (key === 'delete') onChange(value.slice(0, -1));
    else if (value.length < PIN_LENGTH) onChange(value + key);
  }

  return (
    <View style={styles.wrapper}>
      <View
        accessible
        accessibilityLabel={`${value.length} of ${PIN_LENGTH} digits entered`}
        style={styles.dots}
        testID="pin-dots">
        {Array.from({ length: PIN_LENGTH }, (_, index) => (
          <View key={index} style={[styles.dot, index < value.length && styles.dotFilled]} />
        ))}
      </View>
      <View style={styles.grid}>
        {KEYS.map((key, index) =>
          key === '' ? (
            <View key={index} style={styles.keyWrap} />
          ) : (
            <View key={index} style={styles.keyWrap}>
              <Pressable
                testID={`pin-key-${key}`}
                accessibilityRole="button"
                accessibilityLabel={key === 'delete' ? 'Delete last digit' : key}
                disabled={disabled}
                onPress={() => press(key)}
                style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}>
                <ThemedText style={styles.keyText}>{key === 'delete' ? '⌫' : key}</ThemedText>
              </Pressable>
            </View>
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', gap: 18 },
  dots: { flexDirection: 'row', gap: 14 },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: Palette.brandPrimary,
    backgroundColor: 'transparent',
  },
  dotFilled: { backgroundColor: Palette.brandPrimary },
  grid: { width: 264, flexDirection: 'row', flexWrap: 'wrap' },
  keyWrap: { width: '33.333%', padding: 5 },
  key: {
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  keyPressed: { backgroundColor: Palette.surfaceMint },
  keyText: { color: Palette.textPrimary, fontSize: 22, lineHeight: 28, fontWeight: '800' },
});
