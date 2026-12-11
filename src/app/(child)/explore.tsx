import { Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { DecorativeBackground } from '@/components/design/decorative-background';
import { LearningCategoryCard } from '@/components/design/learning-category-card';
import { ProgressIndicator } from '@/components/design/progress-indicator';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { Collapsible } from '@/components/ui/collapsible';
import { LearningCategories } from '@/constants/learning-categories';
import { Palette } from '@/constants/theme';

export default function ChildExploreScreen() {
  const { width } = useWindowDimensions();
  return (
    <DecorativeBackground>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.page}>
          <SectionHeader
            eyebrow="LITTLE DEEN"
            title="A garden of discoveries"
            description="Explore the places Little Deen is preparing for your family."
          />
          <View style={[styles.featureCard, width >= 600 && styles.featureCardWide]}>
            <Image
              source={require('../../assets/images/story-garden-wide.jpg')}
              resizeMode="cover"
              accessibilityLabel="A treehouse, open book, butterflies and flowers in a garden"
              style={styles.featureImage}
            />
            <View style={styles.featureLabel}>
              <ThemedText style={styles.featureKicker}>A GOOD PLACE TO START</ThemedText>
              <ThemedText style={styles.featureTitle}>Stories that stay in the heart.</ThemedText>
              <ThemedText type="small" style={styles.featureBody}>
                A little garden of stories about kindness, courage and caring.
              </ThemedText>
            </View>
          </View>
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
                Little Deen will only show progress after real activities are available. No
                learning results are currently recorded.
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
    color: Palette.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  featureCard: {
    minHeight: 220,
    overflow: 'hidden',
    borderRadius: 30,
    backgroundColor: Palette.surfaceMint,
    justifyContent: 'flex-end',
    shadowColor: Palette.textPrimary,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  featureCardWide: {
    minHeight: 290,
  },
  featureImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  featureLabel: {
    gap: 5,
    maxWidth: '76%',
    padding: 16,
    margin: 12,
    borderRadius: 22,
    backgroundColor: Palette.overlayCanvas,
  },
  featureKicker: {
    color: Palette.brandPrimary,
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '800',
  },
  featureTitle: {
    color: Palette.textPrimary,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
  },
  featureBody: {
    color: Palette.textSecondary,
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
    backgroundColor: Palette.surface,
    padding: 18,
  },
});
