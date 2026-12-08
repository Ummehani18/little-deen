import { ScrollView, StyleSheet, View } from 'react-native';

import { DecorativeBackground } from '@/components/design/decorative-background';
import { LearningCategoryCard } from '@/components/design/learning-category-card';
import { ProgressIndicator } from '@/components/design/progress-indicator';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { Collapsible } from '@/components/ui/collapsible';
import { LearningCategories } from '@/constants/learning-categories';
import { Palette } from '@/constants/theme';

export default function ChildExploreScreen() {
  return (
    <DecorativeBackground>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.page}>
          <SectionHeader
            eyebrow="LITTLE DEEN"
            title="A garden of discoveries"
            description="Explore the places Little Deen is preparing for your family."
          />
          <ThemedText type="small" style={styles.note}>
            These are planned learning areas, not activities you can open yet.
          </ThemedText>
          <View style={styles.categoryGrid}>
            {LearningCategories.map((category) => (
              <LearningCategoryCard
                key={category.id}
                testID={`explore-category-${category.id}`}
                title={category.title}
                description={category.description}
                color={category.color}
                mark={category.mark}
              />
            ))}
          </View>
          <ProgressIndicator completed={0} total={0} />
          <SectionHeader
            eyebrow="GOOD TO KNOW"
            title="A little about your garden"
            description="Your family’s learning space is still growing."
          />
          <View style={styles.infoSections}>
            <Collapsible title="Parents manage child profiles">
              <ThemedText type="small">
                A parent manages profiles and settings in the parent space. Child profiles use a
                display name, age, and decorative avatar, not an email address.
              </ThemedText>
            </Collapsible>
            <Collapsible title="Learning activities are not open yet">
              <ThemedText type="small">
                The garden cards show areas planned for Little Deen. They do not open lessons or
                learning modules yet.
              </ThemedText>
            </Collapsible>
            <Collapsible title="Progress is not being tracked yet">
              <ThemedText type="small">
                Little Deen will only show progress after real activities are available. This demo
                does not invent or store learning results.
              </ThemedText>
            </Collapsible>
          </View>
        </View>
      </ScrollView>
    </DecorativeBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 24,
    paddingBottom: 112,
  },
  page: {
    width: '100%',
    maxWidth: 760,
    gap: 20,
  },
  note: {
    color: Palette.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoSections: {
    gap: 16,
    borderRadius: 22,
    backgroundColor: Palette.white,
    padding: 18,
  },
});
