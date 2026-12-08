import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';

import { AvatarBadge } from '@/components/design/avatar-selector';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { ProgressIndicator } from '@/components/design/progress-indicator';
import { ThemedText } from '@/components/themed-text';
import { CategoryColors, Palette } from '@/constants/theme';
import type { ChildProfile } from '@/types/journey';

const lessons = [
  {
    id: 'stories',
    title: 'Story Garden',
    subtitle: 'Tales with beautiful lessons',
    mark: 'S',
    tint: CategoryColors.storyGarden,
    note: 'Meet inspiring people and discover the kindness in every story.',
  },
  {
    id: 'quran',
    title: 'Quran Corner',
    subtitle: 'Take a gentle first step',
    mark: 'Q',
    tint: CategoryColors.quranCorner,
    note: 'A thoughtful space for discovering Quran learning, one small step at a time.',
  },
  {
    id: 'duas',
    title: 'Dua Garden',
    subtitle: 'Little words for every day',
    mark: 'D',
    tint: CategoryColors.duaGarden,
    note: 'Explore everyday duas and what their meanings bring to our day.',
  },
  {
    id: 'adab',
    title: 'Adab Adventures',
    subtitle: 'Kindness in the little things',
    mark: 'A',
    tint: CategoryColors.islamicKnowledge,
    note: 'Grow good manners through caring choices at home and with friends.',
  },
] as const;

type ChildHomeProps = {
  profile: ChildProfile;
};

export function ChildHome({ profile }: ChildHomeProps) {
  const { width } = useWindowDimensions();
  const isNarrow = width < 380;
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);

  return (
    <DecorativeBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.page} testID="home-page">
            <View style={styles.topBar}>
              <View style={styles.brandLockup}>
                <View style={styles.brandMark} accessible={false}>
                  <View style={styles.brandMoon} />
                  <View style={styles.brandMoonCutout} />
                </View>
                <View style={styles.brandCopy}>
                  <ThemedText style={styles.brandName}>Little Deen</ThemedText>
                  <ThemedText style={styles.brandCaption}>GROWING WITH GOODNESS</ThemedText>
                </View>
              </View>
              <View style={styles.profileTools}>
                <View style={styles.profileBadge}>
                  <AvatarBadge avatar={profile.avatarId} size={36} />
                  <View style={styles.profileCopy}>
                    <ThemedText style={styles.profileName} numberOfLines={1}>
                      {profile.displayName}
                    </ThemedText>
                    <ThemedText style={styles.profileAge}>Age {profile.age}</ThemedText>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Switch child profile"
                  onPress={() => router.replace('/switch-profile' as Href)}
                  style={({ pressed }) => [styles.switchButton, pressed && styles.pressed]}>
                  <ThemedText style={styles.switchText}>Switch</ThemedText>
                </Pressable>
              </View>
            </View>

            <View style={styles.welcomeCard} testID="home-hero">
              <View style={[styles.welcomeCopy, isNarrow && styles.welcomeCopyNarrow]}>
                <View style={styles.welcomeEyebrow}>
                  <View style={styles.welcomeDot} />
                  <ThemedText style={styles.welcomeEyebrowText}>YOUR LITTLE DEEN DAY</ThemedText>
                </View>
                <ThemedText
                  style={[styles.welcomeTitle, isNarrow && styles.welcomeTitleNarrow]}
                  testID="home-hero-title">
                  Assalamu alaikum, {profile.displayName}!
                </ThemedText>
                <ThemedText style={styles.welcomeBody} testID="home-hero-body">
                  A gentle place for little hearts to discover their deen.
                </ThemedText>
                <View style={styles.welcomeFootnote}>
                  <ThemedText type="arabic" style={styles.arabicGreeting}>
                    بِسْمِ اللَّهِ
                  </ThemedText>
                  <View style={styles.footnoteDivider} />
                  <ThemedText style={styles.footnoteText}>Small steps, beautiful beginnings</ThemedText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Preview Story Garden"
                  onPress={() => setExpandedLesson((current) => (current === 'stories' ? null : 'stories'))}
                  style={({ pressed }) => [styles.welcomeAction, pressed && styles.pressed]}>
                  <ThemedText style={styles.welcomeActionText}>Wander into Story Garden</ThemedText>
                  <ThemedText aria-hidden style={styles.welcomeActionArrow}>→</ThemedText>
                </Pressable>
              </View>
              <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={styles.welcomeArt}>
                <Image
                  source={require('../assets/images/storybook-garden-hero.jpg')}
                  resizeMode="cover"
                  style={styles.welcomeIllustration}
                />
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <View style={styles.sectionText}>
                <ThemedText style={styles.sectionKicker}>CHOOSE A LITTLE PATH</ThemedText>
                <ThemedText style={styles.sectionTitle}>Where shall we wander?</ThemedText>
                <ThemedText style={styles.sectionSubtitle}>
                  Explore at your own pace. There’s no rush.
                </ThemedText>
              </View>
              <View style={styles.pathSeal} accessible={false}>
                <View style={styles.pathSealCenter} />
              </View>
            </View>

            <View style={styles.lessonGrid} testID="home-lesson-grid">
              {lessons.map((lesson, index) => {
                const expanded = expandedLesson === lesson.id;
                return (
                  <Pressable
                    key={lesson.id}
                    testID={`home-lesson-card-${lesson.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${lesson.title}: ${lesson.subtitle}`}
                    accessibilityState={{ expanded }}
                    accessibilityHint={expanded ? 'Collapse preview' : 'Expand preview'}
                    aria-expanded={expanded}
                    onPress={() => setExpandedLesson(expanded ? null : lesson.id)}
                    style={({ pressed }) => [
                      styles.lessonCard,
                      isNarrow && styles.lessonCardNarrow,
                      pressed && styles.pressed,
                    ]}>
                    <View style={styles.lessonTop}>
                      <View style={[styles.lessonMark, { backgroundColor: lesson.tint }]}>
                        <ThemedText style={styles.lessonGlyph}>{lesson.mark}</ThemedText>
                      </View>
                      <ThemedText style={styles.lessonIndex}>
                        0{index + 1}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.lessonTitle} testID={`home-lesson-title-${lesson.id}`}>
                      {lesson.title}
                    </ThemedText>
                    <ThemedText
                      style={styles.lessonSubtitle}
                      testID={`home-lesson-subtitle-${lesson.id}`}>
                      {lesson.subtitle}
                    </ThemedText>
                    {expanded ? (
                      <ThemedText style={styles.lessonNote} testID={`home-lesson-note-${lesson.id}`}>
                        {lesson.note}
                      </ThemedText>
                    ) : null}
                    <View style={styles.lessonFooter}>
                      <View style={styles.previewDot} />
                      <ThemedText style={styles.lessonStatus}>Preview only</ThemedText>
                      <ThemedText style={styles.lessonArrow} aria-hidden>
                        {expanded ? '−' : '↗'}
                      </ThemedText>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.featureCard, isNarrow && styles.featureCardNarrow]}>
              <View style={styles.featureArt} pointerEvents="none" accessibilityElementsHidden>
                <View style={styles.featureOrbit} />
                <View style={styles.featureSun} />
                <View style={styles.featureLeafOne} />
                <View style={styles.featureLeafTwo} />
                <View style={styles.featureBook}>
                  <View style={styles.featureBookSpine} />
                  <View style={styles.featureBookPage} />
                </View>
              </View>
              <View style={styles.featureCopy}>
                <ThemedText style={styles.featureTag}>A GOOD PLACE TO START</ThemedText>
                <ThemedText style={styles.featureTitle}>Stories that stay in the heart.</ThemedText>
                <ThemedText style={styles.featureDescription}>
                  Meet inspiring characters, discover meaningful lessons, and let curiosity lead.
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Show Story Garden preview"
                  accessibilityHint="Expands the Story Garden preview below; it does not open a lesson."
                  accessibilityState={{ expanded: expandedLesson === 'stories' }}
                  aria-expanded={expandedLesson === 'stories'}
                  onPress={() =>
                    setExpandedLesson((current) => (current === 'stories' ? null : 'stories'))
                  }
                  style={({ pressed }) => [styles.featureAction, pressed && styles.pressed]}>
                  <ThemedText style={styles.featureActionText}>
                    {expandedLesson === 'stories' ? 'Close Story Garden preview' : 'Preview Story Garden'}
                  </ThemedText>
                  <ThemedText aria-hidden style={styles.featureActionArrow}>→</ThemedText>
                </Pressable>
              </View>
            </View>

            <View style={styles.questCard}>
              <View style={styles.questMark}>
                <View style={styles.questSpark} />
              </View>
              <View style={styles.questCopy}>
                <ThemedText style={styles.questKicker}>WHEN YOU FEEL CURIOUS</ThemedText>
                <ThemedText style={styles.questTitle}>Knowledge Quest</ThemedText>
                <ThemedText style={styles.questBody}>
                  Little questions can lead to wonderful discoveries. Coming in a future update.
                </ThemedText>
              </View>
              <View style={styles.questArrow} accessible={false}>
                <ThemedText style={styles.questArrowGlyph}>→</ThemedText>
              </View>
            </View>

            <View style={styles.journeyPanel}>
              <View style={styles.journeyText}>
                <ThemedText style={styles.journeyKicker}>A JOURNEY, NOT A RACE</ThemedText>
                <ThemedText style={styles.journeyTitle}>Every kind choice helps you grow.</ThemedText>
                <ThemedText style={styles.journeyBody}>
                  Learn a little, reflect a little, and celebrate the good you bring into the world.
                </ThemedText>
                <View style={styles.pathRow} accessibilityElementsHidden>
                  <View style={[styles.pathNode, styles.pathNodeFilled]} />
                  <View style={styles.pathLine} />
                  <View style={styles.pathNode} />
                  <View style={styles.pathLine} />
                  <View style={styles.pathNode} />
                </View>
              </View>
              <View style={styles.journeyBadge} accessible={false}>
                <View style={styles.journeyBadgeInner} />
              </View>
            </View>

            <ProgressIndicator completed={0} total={0} />

            <View style={styles.parentNote} testID="home-parent-note">
              <View style={styles.parentMark} accessible={false}>
                <View style={styles.parentMarkCenter} />
              </View>
              <View style={styles.parentCopy}>
                <ThemedText style={styles.parentTitle} testID="home-parent-title">
                  Made with families in mind
                </ThemedText>
                <ThemedText style={styles.parentBody} testID="home-parent-body">
                  A gentle, age-aware start to meaningful learning—at your family’s pace.
                </ThemedText>
              </View>
              <ThemedText style={styles.parentMonogram}>L.D.</ThemedText>
            </View>

            <View style={styles.footer}>
              <View style={styles.footerRule} />
              <ThemedText style={styles.footerText}>
                Little Deen · Small steps towards a meaningful journey
              </ThemedText>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </DecorativeBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 112,
  },
  page: {
    width: '100%',
    maxWidth: 800,
    paddingHorizontal: 18,
    gap: 15,
  },
  topBar: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandLockup: {
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.plum,
  },
  brandMoon: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Palette.sunshine,
  },
  brandMoonCutout: {
    position: 'absolute',
    top: 7,
    left: 17,
    width: 16,
    height: 16,
    borderRadius: 9,
    backgroundColor: Palette.plum,
  },
  brandCopy: { minWidth: 0 },
  brandName: {
    color: Palette.plum,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  brandCaption: {
    color: Palette.muted,
    fontSize: 7,
    lineHeight: 11,
    letterSpacing: 1.05,
    fontWeight: '800',
  },
  profileTools: {
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  profileBadge: {
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileCopy: { minWidth: 0, maxWidth: 90 },
  profileName: {
    color: Palette.plum,
    fontSize: 11,
    fontWeight: '800',
  },
  profileAge: {
    color: Palette.muted,
    fontSize: 9,
  },
  switchButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 13,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  switchText: {
    color: Palette.plum,
    fontSize: 10,
    fontWeight: '800',
  },
  welcomeCard: {
    minHeight: 254,
    justifyContent: 'flex-start',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    borderRadius: 30,
    backgroundColor: Palette.sky,
    overflow: 'hidden',
  },
  welcomeCopy: {
    zIndex: 2,
    maxWidth: '62%',
  },
  welcomeEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 11,
  },
  welcomeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.coral,
  },
  welcomeEyebrowText: {
    color: '#4B7D83',
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: '900',
  },
  welcomeTitle: {
    maxWidth: 290,
    color: Palette.plum,
    fontSize: 29,
    lineHeight: 34,
    fontWeight: '900',
  },
  welcomeCopyNarrow: {
    maxWidth: '72%',
  },
  welcomeTitleNarrow: {
    fontSize: 23,
    lineHeight: 29,
  },
  welcomeBody: {
    maxWidth: 230,
    marginTop: 7,
    color: '#536A75',
    fontSize: 11,
    lineHeight: 16,
  },
  welcomeFootnote: {
    marginTop: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  welcomeAction: {
    alignSelf: 'flex-start',
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Palette.teal,
  },
  welcomeActionText: {
    color: Palette.cream,
    fontSize: 10,
    fontWeight: '800',
  },
  welcomeActionArrow: {
    color: Palette.sunshine,
    fontSize: 16,
    fontWeight: '900',
  },
  arabicGreeting: {
    color: Palette.plum,
    fontSize: 15,
  },
  footnoteDivider: {
    width: 20,
    height: 1,
    backgroundColor: '#88AEB7',
  },
  footnoteText: {
    color: '#536A75',
    fontSize: 7,
    fontWeight: '700',
  },
  welcomeArt: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: '58%',
    height: '100%',
    overflow: 'hidden',
    borderTopLeftRadius: 100,
  },
  welcomeIllustration: {
    width: '100%',
    height: '100%',
    opacity: 0.94,
  },
  welcomeSun: {
    position: 'absolute',
    top: 4,
    right: 42,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Palette.sunshine,
  },
  welcomeHillBack: {
    position: 'absolute',
    left: -10,
    right: -30,
    bottom: -62,
    height: 115,
    borderRadius: 90,
    backgroundColor: '#A7D9C1',
  },
  welcomeHillFront: {
    position: 'absolute',
    left: 79,
    right: -42,
    bottom: -70,
    height: 114,
    borderRadius: 90,
    backgroundColor: Palette.garden,
  },
  welcomeArch: {
    position: 'absolute',
    left: 39,
    bottom: 23,
    width: 48,
    height: 65,
    justifyContent: 'flex-end',
    alignItems: 'center',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    borderBottomWidth: 0,
    borderWidth: 4,
    borderColor: '#FFF8E9',
  },
  welcomeArchOpening: {
    width: 21,
    height: 37,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: Palette.coral,
  },
  welcomeBook: {
    position: 'absolute',
    right: 41,
    bottom: 29,
    width: 42,
    height: 31,
    flexDirection: 'row',
    transform: [{ rotate: '-9deg' }],
    borderRadius: 5,
    backgroundColor: '#FFF8E9',
    borderBottomWidth: 3,
    borderColor: '#D4B77A',
  },
  welcomeBookSpine: {
    width: 1,
    height: 25,
    marginLeft: 20,
    backgroundColor: '#D4B77A',
  },
  welcomeBookLine: {
    position: 'absolute',
    left: 5,
    top: 9,
    width: 10,
    height: 1,
    backgroundColor: '#B9AA8B',
  },
  welcomeStar: {
    position: 'absolute',
    top: 21,
    left: 24,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.white,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionText: { flex: 1, minWidth: 0 },
  sectionKicker: {
    marginBottom: 5,
    color: Palette.garden,
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 1.15,
  },
  sectionTitle: {
    color: Palette.plum,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  sectionSubtitle: {
    marginTop: 4,
    color: Palette.muted,
    fontSize: 11,
    lineHeight: 17,
  },
  pathSeal: {
    width: 43,
    height: 43,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF0CA',
    transform: [{ rotate: '12deg' }],
  },
  pathSealCenter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Palette.coral,
    borderWidth: 4,
    borderColor: '#FFF8E9',
  },
  lessonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
  },
  lessonCard: {
    flexBasis: 145,
    flexGrow: 1,
    minWidth: 0,
    minHeight: 145,
    justifyContent: 'flex-start',
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F0E8DC',
    backgroundColor: '#FFFDF8',
  },
  lessonCardNarrow: {
    flexBasis: 122,
    padding: 12,
  },
  lessonTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 13,
  },
  lessonMark: {
    width: 39,
    height: 39,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonGlyph: {
    color: Palette.plum,
    fontSize: 15,
    fontWeight: '900',
  },
  lessonIndex: {
    color: '#B5AEBB',
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: '900',
  },
  lessonTitle: {
    color: Palette.plum,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
  },
  lessonSubtitle: {
    marginTop: 3,
    color: Palette.muted,
    fontSize: 10,
    lineHeight: 15,
  },
  lessonNote: {
    marginTop: 9,
    paddingTop: 8,
    color: '#5D5865',
    fontSize: 10,
    lineHeight: 15,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Palette.border,
  },
  lessonFooter: {
    marginTop: 'auto',
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.garden,
  },
  lessonStatus: {
    flex: 1,
    color: '#77717E',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '700',
  },
  lessonArrow: {
    color: Palette.plum,
    fontSize: 16,
    fontWeight: '800',
  },
  featureCard: {
    minHeight: 230,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    padding: 20,
    borderRadius: 26,
    backgroundColor: Palette.plum,
  },
  featureCardNarrow: {
    minHeight: 300,
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'flex-end',
    padding: 18,
  },
  featureCopy: {
    zIndex: 2,
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  featureTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#56496C',
    color: '#F5D97D',
    fontSize: 8,
    lineHeight: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  featureTitle: {
    maxWidth: 280,
    color: Palette.white,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '900',
  },
  featureDescription: {
    maxWidth: 310,
    color: '#DED7E9',
    fontSize: 11,
    lineHeight: 17,
  },
  featureAction: {
    alignSelf: 'flex-start',
    minHeight: 44,
    marginTop: 2,
    paddingVertical: 9,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 14,
    backgroundColor: Palette.sunshine,
  },
  featureActionText: {
    color: Palette.plum,
    fontSize: 10,
    fontWeight: '900',
  },
  featureActionArrow: {
    color: Palette.plum,
    fontSize: 17,
    fontWeight: '900',
  },
  featureArt: {
    width: 148,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureOrbit: {
    position: 'absolute',
    width: 134,
    height: 134,
    borderWidth: 1,
    borderColor: 'rgba(255,248,233,0.24)',
    borderRadius: 67,
  },
  featureSun: {
    position: 'absolute',
    top: 18,
    right: 16,
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: Palette.sunshine,
  },
  featureLeafOne: {
    position: 'absolute',
    left: 14,
    bottom: 35,
    width: 35,
    height: 57,
    borderTopLeftRadius: 35,
    borderBottomRightRadius: 35,
    backgroundColor: Palette.garden,
    transform: [{ rotate: '-25deg' }],
  },
  featureLeafTwo: {
    position: 'absolute',
    right: 12,
    bottom: 27,
    width: 30,
    height: 48,
    borderTopRightRadius: 30,
    borderBottomLeftRadius: 30,
    backgroundColor: Palette.coral,
    transform: [{ rotate: '23deg' }],
  },
  featureBook: {
    width: 69,
    height: 51,
    borderRadius: 8,
    transform: [{ rotate: '-8deg' }],
    backgroundColor: '#FFF8E9',
    borderBottomWidth: 4,
    borderColor: '#D1B579',
  },
  featureBookSpine: {
    position: 'absolute',
    left: 33,
    top: 3,
    width: 1,
    height: 42,
    backgroundColor: '#D1B579',
  },
  featureBookPage: {
    position: 'absolute',
    left: 9,
    top: 14,
    width: 15,
    height: 1,
    backgroundColor: '#B9AA8B',
  },
  questCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 16,
    paddingHorizontal: 15,
    borderRadius: 22,
    backgroundColor: '#FFF0CA',
  },
  questMark: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#FFF8E9',
  },
  questSpark: {
    width: 14,
    height: 14,
    borderWidth: 3,
    borderRadius: 4,
    borderColor: Palette.coral,
    transform: [{ rotate: '45deg' }],
  },
  questCopy: { flex: 1, minWidth: 0 },
  questKicker: {
    color: '#8B744A',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  questTitle: {
    marginTop: 2,
    color: Palette.plum,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  questBody: {
    marginTop: 2,
    color: '#756C5B',
    fontSize: 10,
    lineHeight: 15,
  },
  questArrow: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#E7E9D9',
  },
  questArrowGlyph: {
    color: Palette.garden,
    fontSize: 18,
    fontWeight: '800',
  },
  journeyPanel: {
    minHeight: 182,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    padding: 20,
    borderRadius: 25,
    backgroundColor: '#DFF0E6',
  },
  journeyText: { flex: 1, minWidth: 0 },
  journeyKicker: {
    marginBottom: 7,
    color: '#638279',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  journeyTitle: {
    color: Palette.plum,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  journeyBody: {
    marginTop: 7,
    color: '#59746A',
    fontSize: 11,
    lineHeight: 17,
  },
  journeyBadge: {
    width: 55,
    height: 55,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: '#C7DDD0',
  },
  journeyBadgeInner: {
    width: 22,
    height: 22,
    borderWidth: 5,
    borderColor: Palette.garden,
    borderRadius: 11,
    backgroundColor: '#DFF0E6',
  },
  pathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  pathNode: {
    width: 23,
    height: 23,
    borderWidth: 2,
    borderColor: '#A6C2B0',
    borderRadius: 9,
    backgroundColor: Palette.white,
  },
  pathNodeFilled: {
    borderColor: Palette.garden,
    backgroundColor: Palette.garden,
  },
  pathLine: {
    width: 23,
    height: 1,
    backgroundColor: '#A6C2B0',
  },
  parentNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 20,
    backgroundColor: '#FFFDF7',
  },
  parentMark: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#E8F4E9',
  },
  parentMarkCenter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Palette.garden,
    borderWidth: 4,
    borderColor: '#FFFDF7',
  },
  parentCopy: { flex: 1, minWidth: 0 },
  parentTitle: {
    color: Palette.plum,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
  },
  parentBody: {
    marginTop: 3,
    color: Palette.muted,
    fontSize: 9,
    lineHeight: 14,
  },
  parentMonogram: {
    color: '#A6B5A3',
    fontSize: 9,
    fontWeight: '900',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 4,
    paddingBottom: 7,
  },
  footerRule: {
    width: 29,
    height: 2,
    marginBottom: 8,
    borderRadius: 2,
    backgroundColor: Palette.sunshine,
  },
  footerText: {
    color: Palette.muted,
    fontSize: 8,
    lineHeight: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
