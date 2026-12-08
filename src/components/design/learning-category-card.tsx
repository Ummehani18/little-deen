import { Pressable, StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';

import { ThemedText } from '../themed-text';

type LearningCategoryCardProps = {
  title: string;
  description: string;
  color: string;
  mark: string;
  onPress?: () => void;
  testID?: string;
};

export function LearningCategoryCard({
  title,
  description,
  color,
  mark,
  onPress,
  testID,
}: LearningCategoryCardProps) {
  const available = Boolean(onPress);

  return (
    <Pressable
      accessibilityRole={available ? 'button' : undefined}
      accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ disabled: !available }}
      disabled={!available}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: color },
        pressed && styles.pressed,
      ]}>
      <View style={styles.mark}>
        <ThemedText style={styles.markText}>{mark}</ThemedText>
      </View>
      <ThemedText style={styles.title} testID={testID ? `${testID}-title` : undefined}>
        {title}
      </ThemedText>
      <ThemedText
        type="small"
        style={styles.description}
        testID={testID ? `${testID}-description` : undefined}>
        {description}
      </ThemedText>
      {!available ? (
        <ThemedText
          type="smallBold"
          style={styles.status}
          testID={testID ? `${testID}-status` : undefined}>
          Coming in a future update
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    flexBasis: 150,
    minHeight: 158,
    borderRadius: 22,
    padding: 16,
    gap: 6,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.white,
    marginBottom: 5,
  },
  markText: {
    color: Palette.plum,
    fontSize: 17,
    fontWeight: '800',
  },
  title: {
    color: Palette.plum,
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    color: Palette.plum,
    opacity: 0.8,
    fontSize: 12,
    lineHeight: 17,
  },
  status: {
    color: Palette.plum,
    fontSize: 10,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.8,
  },
});
