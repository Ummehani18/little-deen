import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CategoryArt } from '@/components/azkar/category-art';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { VISIBLE_AZKAR_CATEGORIES, getAzkarItems } from '@/content/azkar';
import { categoryForRoute } from '@/content/azkar-content';
import { AZKAR } from '@/content/azkar-data';

export default function AzkarCategoriesScreen() {
  return (
    <ScreenShell
      title="Daily Azkar"
      eyebrow="LITTLE DEEN"
      description="Choose a time of day."
      backHref="/home"
      trailing={<DatesBadge />}
      testID="azkar-page">
      <View style={styles.list}>
        {VISIBLE_AZKAR_CATEGORIES.map((category) => {
          // The JSON content when the category has it; otherwise the older item list.
          const count = categoryForRoute(AZKAR, category.id)?.duas.length ?? getAzkarItems(category.id).length;
          return (
            <Pressable
              key={category.id}
              testID={`azkar-category-${category.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${category.title}. ${count === 0 ? 'Content coming soon.' : `${count} duas.`}`}
              onPress={() => router.push(`/azkar/${category.id}` as Href)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
              <CategoryArt category={category.id} size={72} testID={`azkar-category-art-${category.id}`} />
              <View style={styles.copy}>
                <ThemedText style={styles.title}>{category.title}</ThemedText>
                <ThemedText style={styles.description}>{category.description}</ThemedText>
                <ThemedText style={styles.count}>
                  {count === 0 ? 'Content coming soon' : `${count} duas`}
                </ThemedText>
              </View>
              <ThemedText aria-hidden style={styles.arrow}>
                ›
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  card: {
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  pressed: { opacity: 0.8 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  title: { color: Palette.textPrimary, fontSize: 17, lineHeight: 22, fontWeight: '900' },
  description: { color: Palette.textSecondary, fontSize: 13, lineHeight: 18 },
  count: { color: Palette.brandPrimary, fontSize: 12, fontWeight: '800' },
  arrow: { color: Palette.brandPrimary, fontSize: 28, fontWeight: '700' },
});
