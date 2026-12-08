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
      <View style={[styles.artScene, { backgroundColor: color }]}>
        <View style={styles.artSun} />
        <View style={styles.artHill} />
        <View style={styles.artBook}>
          <View style={styles.artSpine} />
        </View>
        <View style={[styles.mark, { backgroundColor: Palette.cream }]}>
          <ThemedText style={styles.markText}>{mark}</ThemedText>
        </View>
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
    overflow: 'hidden',
    backgroundColor: Palette.white,
    padding: 12,
    shadowColor: Palette.ocean,
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  artScene: {
    height: 82,
    marginHorizontal: -12,
    marginTop: -12,
    marginBottom: 5,
    overflow: 'hidden',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  artSun: {
    position: 'absolute',
    top: 10,
    right: 17,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: Palette.sunshine,
  },
  artHill: {
    position: 'absolute',
    left: -12,
    right: -12,
    bottom: -30,
    height: 58,
    borderRadius: 36,
    backgroundColor: Palette.garden,
  },
  artBook: {
    position: 'absolute',
    left: '42%',
    bottom: 12,
    width: 42,
    height: 28,
    borderRadius: 5,
    backgroundColor: Palette.cream,
    borderBottomWidth: 3,
    borderColor: Palette.peach,
  },
  artSpine: {
    position: 'absolute',
    left: '50%',
    top: 1,
    height: 22,
    width: 1,
    backgroundColor: Palette.coral,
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
    color: Palette.ocean,
    fontSize: 17,
    fontWeight: '800',
  },
  title: {
    color: Palette.ocean,
    fontSize: 16,
    fontWeight: '800',
  },
  description: {
    color: Palette.ocean,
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
