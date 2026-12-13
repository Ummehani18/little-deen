import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AzkarSession } from '@/components/azkar/azkar-session';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { getAzkarCategory, getAzkarItems, type AzkarCategoryId } from '@/content/azkar';
import { categoryForRoute } from '@/content/azkar-content';
import { AZKAR } from '@/content/azkar-data';
import { useProgress } from '@/providers/progress-provider';
import { toDateKey } from '@/services/progress/date-keys';

export default function AzkarListScreen() {
  const { category: categoryParam } = useLocalSearchParams<{ category: string }>();
  const category = getAzkarCategory(String(categoryParam));
  const content = categoryForRoute(AZKAR, String(categoryParam));
  const { progress } = useProgress();

  // Morning, Evening and Before Sleep come from azkar.json: one dua at a time.
  if (category && content) {
    return (
      <ScreenShell
        title={content.title}
        eyebrow="DAILY AZKAR"
        backHref={'/azkar' as Href}
        trailing={<DatesBadge />}
        testID="azkar-session-page">
        <AzkarSession key={content.id} category={content} routeId={category.id} />
      </ScreenShell>
    );
  }

  if (!category) {
    return (
      <ScreenShell title="Daily Azkar" backHref={'/azkar' as Href} trailing={<DatesBadge />}>
        <ThemedText style={styles.empty}>This group of Azkar could not be found.</ThemedText>
      </ScreenShell>
    );
  }

  const items = getAzkarItems(category.id as AzkarCategoryId);
  const today = toDateKey(new Date());

  return (
    <ScreenShell
      title={category.title}
      eyebrow="DAILY AZKAR"
      description={category.description}
      backHref={'/azkar' as Href}
      trailing={<DatesBadge />}
      testID="azkar-list-page">
      {items.length === 0 ? (
        <View style={styles.emptyCard} testID="azkar-empty">
          <ThemedText style={styles.emptyTitle}>Coming soon</ThemedText>
          <ThemedText type="small" style={styles.emptyBody}>
            The Azkar for {category.title.toLowerCase()} will be added here. Each one is being checked
            carefully before it appears, so nothing is shown until it is ready.
          </ThemedText>
        </View>
      ) : (
        <View style={styles.list}>
          {items.map((item) => {
            const key = `${category.id}:${item.id}`;
            const doneToday = progress.dhikrSessions.some(
              (session) => session.dhikrKey === key && session.completed && session.dateKey === today,
            );
            return (
              <Pressable
                key={item.id}
                testID={`azkar-item-${item.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}. ${item.repetitions} times.${doneToday ? ' Done today.' : ''}`}
                onPress={() => router.push(`/azkar/${category.id}/${item.id}` as Href)}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <View style={styles.itemCopy}>
                  <ThemedText style={styles.itemTitle}>{item.title}</ThemedText>
                  <ThemedText style={styles.itemMeta}>
                    {item.repetitions} {item.repetitions === 1 ? 'time' : 'times'}
                    {doneToday ? '  ·  ✓ Done today' : ''}
                  </ThemedText>
                </View>
                <ThemedText aria-hidden style={styles.arrow}>
                  ›
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  item: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  pressed: { opacity: 0.8 },
  itemCopy: { flex: 1, minWidth: 0, gap: 2 },
  itemTitle: { color: Palette.textPrimary, fontSize: 16, fontWeight: '800' },
  itemMeta: { color: Palette.textSecondary, fontSize: 13 },
  arrow: { color: Palette.brandPrimary, fontSize: 26, fontWeight: '700' },
  emptyCard: {
    gap: 8,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  emptyTitle: { color: Palette.textPrimary, fontSize: 18, fontWeight: '900' },
  emptyBody: { color: Palette.textSecondary, lineHeight: 21 },
  empty: { color: Palette.textSecondary },
});
