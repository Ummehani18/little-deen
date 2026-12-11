import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Palette } from '@/constants/theme';

import { ThemedText } from '../themed-text';

type SectionHeaderProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
};

export function SectionHeader({ title, eyebrow, description, style }: SectionHeaderProps) {
  return (
    <View style={[styles.container, style]}>
      {eyebrow ? <ThemedText style={styles.eyebrow}>{eyebrow}</ThemedText> : null}
      <ThemedText type="subtitle" style={styles.title}>
        {title}
      </ThemedText>
      {description ? (
        <ThemedText type="small" style={styles.description}>
          {description}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  eyebrow: {
    color: Palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: Palette.textPrimary,
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '800',
  },
  description: {
    color: Palette.textSecondary,
    lineHeight: 21,
  },
});
