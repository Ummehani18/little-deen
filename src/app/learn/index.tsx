import { router, type Href } from 'expo-router';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { ScreenShell } from '@/components/screen/screen-shell';
import { DatesBadge } from '@/components/progress/dates-badge';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useProgress } from '@/providers/progress-provider';
import type { LearnActivityId } from '@/services/progress/progress-model';

const ACTIVITIES: readonly {
  id: LearnActivityId;
  title: string;
  description: string;
  href: string;
  image: ImageSourcePropType;
  tint: string;
}[] = [
  {
    id: 'match',
    title: 'Match the Object',
    description: 'Match each picture with its name.',
    href: '/learn/match',
    image: require('../../assets/images/learn/objects/kaaba.webp'),
    tint: Palette.surfaceLavender,
  },
  {
    id: 'listen',
    title: 'Listen and Identify',
    description: 'Listen to a word and pick the right one.',
    href: '/learn/listen',
    image: require('../../assets/images/learn/objects/tasbeeh.webp'),
    tint: Palette.surfaceSky,
  },
  {
    id: 'wudu',
    title: 'Arrange Pictures in Order',
    description: 'Put the steps of wudu in the right order.',
    href: '/learn/wudu',
    image: require('../../assets/images/learn/wudu/step-2.webp'),
    tint: Palette.surfaceMint,
  },
];

export default function LearnScreen() {
  const { progress } = useProgress();

  return (
    <ScreenShell
      title="Learn"
      eyebrow="LITTLE DEEN"
      description="Pick an activity. Finish one to earn Dates."
      backHref="/home"
      trailing={<DatesBadge />}
      testID="learn-page">
      <View style={styles.list}>
        {ACTIVITIES.map((activity) => {
          const result = progress.learn[activity.id];
          return (
            <Pressable
              key={activity.id}
              testID={`learn-activity-${activity.id}`}
              accessibilityRole="button"
              accessibilityLabel={`${activity.title}. ${activity.description}${result ? ' Completed.' : ''}`}
              onPress={() => router.push(activity.href as Href)}
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
              <View style={[styles.art, { backgroundColor: activity.tint }]}>
                <Image source={activity.image} resizeMode="contain" fadeDuration={0} style={styles.image} />
              </View>
              <View style={styles.copy}>
                <ThemedText style={styles.title}>{activity.title}</ThemedText>
                <ThemedText style={styles.description}>{activity.description}</ThemedText>
                {result ? (
                  <ThemedText style={styles.done}>✓ Completed</ThemedText>
                ) : null}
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
    minHeight: 104,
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
  art: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  image: { width: 72, height: 72 },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { color: Palette.textPrimary, fontSize: 17, lineHeight: 22, fontWeight: '900' },
  description: { color: Palette.textSecondary, fontSize: 13, lineHeight: 18 },
  done: { color: Palette.brandPrimary, fontSize: 13, fontWeight: '800' },
  arrow: { color: Palette.brandPrimary, fontSize: 28, fontWeight: '700' },
});
