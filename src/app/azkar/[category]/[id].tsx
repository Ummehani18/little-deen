import { router, useLocalSearchParams, type Href } from 'expo-router';
import { StyleSheet } from 'react-native';

import { DhikrPractice } from '@/components/azkar/dhikr-practice';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import type { SceneKind } from '@/components/azkar/scene-spec';
import { getAzkarCategory, getAzkarItem, type AzkarCategoryId } from '@/content/azkar';

/** Morning and Evening have a recitation scene. After Salah and Before Sleeping stay as they are. */
const SCENES: Partial<Record<AzkarCategoryId, SceneKind>> = {
  morning: 'morning-bird',
  evening: 'evening-ride',
};

export default function DhikrScreen() {
  const { category: categoryParam, id } = useLocalSearchParams<{ category: string; id: string }>();
  const category = getAzkarCategory(String(categoryParam));
  const item = category ? getAzkarItem(category.id as AzkarCategoryId, String(id)) : undefined;
  const backHref = (category ? `/azkar/${category.id}` : '/azkar') as Href;

  if (!category || !item) {
    return (
      <ScreenShell title="Daily Azkar" backHref={backHref} trailing={<DatesBadge />} testID="dhikr-unavailable">
        <ThemedText style={styles.text}>
          This Dhikr is not available. Its content has not been added yet.
        </ThemedText>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell
      title={item.title}
      eyebrow={category.title.toUpperCase()}
      backHref={backHref}
      trailing={<DatesBadge />}>
      <DhikrPractice
        key={`${category.id}:${item.id}`}
        dhikrKey={`${category.id}:${item.id}`}
        item={item}
        scene={SCENES[category.id as AzkarCategoryId]}
        onDone={() => router.dismissTo(backHref)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  text: { color: Palette.textSecondary, lineHeight: 22 },
});
