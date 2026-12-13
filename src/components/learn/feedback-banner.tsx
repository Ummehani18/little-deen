import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { FeedbackColors, Palette } from '@/constants/theme';

type FeedbackBannerProps = {
  kind: 'correct' | 'retry' | 'hint';
  message: string;
  testID?: string;
};

/**
 * Feedback for activities. It always has an icon and words as well as a colour. A wrong answer
 * is a gentle amber "try again", never red.
 */
export function FeedbackBanner({ kind, message, testID }: FeedbackBannerProps) {
  const colors = FeedbackColors[kind];
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      testID={testID}
      style={[styles.banner, { backgroundColor: colors.background }]}>
      <ThemedText aria-hidden style={styles.icon}>
        {colors.icon}
      </ThemedText>
      <ThemedText style={[styles.message, { color: colors.text }]}>{message}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  icon: {
    color: Palette.textPrimary,
    fontSize: 20,
    fontWeight: '900',
  },
  message: {
    flex: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
  },
});
