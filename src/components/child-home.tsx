import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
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
  const isNarrow = width < 420;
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
                <View style={styles.brandMark}>
                  <View style={styles.brandCrescent} />
                  <View style={styles.brandCutout} />
                </View>
                <View style={styles.brandCopy}>
                  <ThemedText style={styles.brandName}>Little Deen</ThemedText>
                  <ThemedText style={styles.brandCaption}>GROWING WITH GOODNESS</ThemedText>
                </View>
              </View>
              <View style={styles.profileTools}>
                <View style={styles.profileBadge}>
                  <AvatarBadge avatar={profile.avatarId} size={34} />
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

            <View style={styles.hero} testID="home-hero">
              <View style={styles.heroCopy}>
                <View style={styles.eyebrow}>
                  <View style={styles.eyebrowDot} />
                  <ThemedText style={styles.eyebrowText}>A little light for every day</ThemedText>
                </View>
                <ThemedText style={styles.heroTitle} testID="home-hero-title">
                  Assalamu alaikum, {profile.displayName}!
                </ThemedText>
                <ThemedText style={styles.heroBody} testID="home-hero-body">
                  A gentle place for little hearts to discover their deen.
                </ThemedText>
                <View style={styles.heroFooter}>
                  <View style={styles.heroRule} />
                  <ThemedText style={styles.heroFootnote}>Small steps. Beautiful beginnings.</ThemedText>
                </View>
              </View>
              <View style={[styles.orbitArt, isNarrow && styles.orbitArtNarrow]} pointerEvents="none">
                <View style={styles.orbitOuter} />
                <View style={styles.orbitMiddle} />
                <View style={styles.moonShape} />
                <View style={[styles.starDot, styles.starOne]} />
                <View style={[styles.starDot, styles.starTwo]} />
                <View style={[styles.starDot, styles.starThree]} />
                <View style={[styles.sparkle, styles.sparkleOne]} />
              </View>
              <View style={styles.heroCornerLabel}>
                <ThemedText type="arabic" style={styles.heroCornerText}>
                  بِسْمِ اللَّهِ
                </ThemedText>
              </View>
            </View>

            <View style={styles.welcomeLine}>
              <View style={styles.sectionIntro}>
                <ThemedText style={styles.kicker}>YOUR LITTLE DEEN DAY</ThemedText>
                <ThemedText style={styles.sectionTitle}>Where would you like to begin?</ThemedText>
                <ThemedText style={styles.sectionSub}>
                  Explore at your own pace. There’s no rush.
                </ThemedText>
              </View>
              <View style={styles.todaySeal}>
                <ThemedText style={styles.todaySealGlyph}>✦</ThemedText>
                <ThemedText style={styles.todaySealText}>TODAY</ThemedText>
              </View>
            </View>

            <View style={[styles.featureCard, isNarrow && styles.featureCardNarrow]}>
              <View style={[styles.featureIllustration, isNarrow && styles.featureIllustrationNarrow]}>
                <View style={styles.featureSun} />
                <View style={styles.featureHillBack} />
                <View style={styles.featureHillFront} />
                <View style={styles.featureBook}>
                  <View style={styles.bookSpine} />
                  <View style={styles.bookLine} />
                  <View style={[styles.bookLine, styles.bookLineShort]} />
                </View>
                <View style={styles.featureFlower}>
                  <View style={styles.flowerPetal} />
                  <View style={[styles.flowerPetal, styles.flowerPetalRight]} />
                  <View style={[styles.flowerPetal, styles.flowerPetalTop]} />
                  <View style={styles.flowerCenter} />
                </View>
              </View>
              <View style={styles.featureText}>
                <View style={styles.featureTag}>
                  <ThemedText style={styles.featureTagText}>A GOOD PLACE TO START</ThemedText>
                </View>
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

            <View style={styles.exploreHeader}>
              <View>
                <ThemedText style={styles.kicker}>A WORLD OF LITTLE DISCOVERIES</ThemedText>
                <ThemedText style={styles.sectionTitle}>Explore the garden</ThemedText>
              </View>
              <View style={styles.doodleMark}>
                <ThemedText style={styles.doodleGlyph}>✧</ThemedText>
              </View>
            </View>

            <View style={styles.lessonGrid} testID="home-lesson-grid">
              {lessons.map((lesson) => {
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
                      { backgroundColor: lesson.tint },
                      pressed && styles.pressed,
                    ]}>
                    <View style={styles.lessonCardTop}>
                      <View style={styles.lessonIcon}>
                        <ThemedText style={styles.lessonGlyph}>{lesson.mark}</ThemedText>
                      </View>
                      <ThemedText style={styles.lessonArrow}>{expanded ? '−' : '↗'}</ThemedText>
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
                    <ThemedText style={styles.lessonStatus}>Preview only · no lesson opens yet</ThemedText>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.questRow}>
              <View style={styles.questIcon}>
                <ThemedText style={styles.questGlyph}>?</ThemedText>
              </View>
              <View style={styles.questCopy}>
                <ThemedText style={styles.questKicker}>WHEN YOU FEEL CURIOUS</ThemedText>
                <ThemedText style={styles.questTitle}>Knowledge Quest</ThemedText>
                <ThemedText style={styles.questBody}>
                  Little questions can lead to wonderful discoveries. Coming in a future update.
                </ThemedText>
              </View>
              <View style={styles.questArrow}>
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
                <View style={styles.pathRow}>
                  <View style={styles.pathNode}><ThemedText style={styles.pathGlyph}>✦</ThemedText></View>
                  <View style={styles.pathLine} />
                  <View style={styles.pathNode}><ThemedText style={styles.pathGlyph}>❧</ThemedText></View>
                  <View style={styles.pathLine} />
                  <View style={styles.pathNode}><ThemedText style={styles.pathGlyph}>♡</ThemedText></View>
                </View>
              </View>
              <View style={styles.journeyBadge}>
                <ThemedText style={styles.journeyBadgeGlyph}>↗</ThemedText>
              </View>
            </View>

            <ProgressIndicator completed={0} total={0} />

            <View style={styles.parentNote} testID="home-parent-note">
              <View style={styles.parentIcon}>
                <ThemedText style={styles.parentGlyph}>♡</ThemedText>
              </View>
              <View style={styles.parentCopy}>
                <ThemedText style={styles.parentTitle} testID="home-parent-title">
                  Made with families in mind
                </ThemedText>
                <ThemedText style={styles.parentBody} testID="home-parent-body">
                  A gentle, age-aware start to meaningful learning—at your family’s pace.
                </ThemedText>
              </View>
              <ThemedText style={styles.parentMark}>L.D.</ThemedText>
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
    gap: 20,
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
  brandCrescent: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Palette.sunshine,
  },
  brandCutout: {
    position: 'absolute',
    top: 7,
    left: 17,
    width: 16,
    height: 16,
    borderRadius: 9,
    backgroundColor: Palette.plum,
  },
  brandCopy: {
    minWidth: 0,
  },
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
  profileCopy: {
    minWidth: 0,
    maxWidth: 90,
  },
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
  hero: {
    minHeight: 250,
    borderRadius: 27,
    backgroundColor: Palette.plum,
    paddingHorizontal: 22,
    paddingVertical: 25,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  heroCopy: {
    zIndex: 2,
    maxWidth: 410,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 13,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    backgroundColor: Palette.sunshine,
    borderRadius: 4,
  },
  eyebrowText: {
    color: '#F4DFB2',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  heroTitle: {
    maxWidth: 360,
    color: Palette.white,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
  },
  heroBody: {
    maxWidth: 260,
    color: '#E4DFF0',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 9,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  heroRule: {
    width: 22,
    height: 2,
    backgroundColor: Palette.sunshine,
  },
  heroFootnote: {
    color: '#D1C7E2',
    fontSize: 9,
  },
  orbitArt: {
    position: 'absolute',
    width: 220,
    height: 220,
    right: -12,
    top: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitArtNarrow: {
    width: 120,
    height: 120,
    right: -18,
    top: 9,
    opacity: 0.75,
  },
  orbitOuter: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 233, 0.24)',
    borderRadius: 100,
  },
  orbitMiddle: {
    position: 'absolute',
    width: 145,
    height: 145,
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 233, 0.30)',
    borderRadius: 75,
  },
  moonShape: {
    width: 76,
    height: 76,
    borderRadius: 40,
    backgroundColor: Palette.sunshine,
    transform: [{ rotate: '-35deg' }],
  },
  starDot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.white,
  },
  starOne: { top: 29, right: 49 },
  starTwo: { bottom: 37, left: 31, width: 5, height: 5 },
  starThree: { top: 72, left: 17, width: 4, height: 4 },
  sparkle: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: Palette.white,
  },
  sparkleOne: { right: 26, bottom: 34, transform: [{ rotate: '45deg' }] },
  heroCornerLabel: {
    position: 'absolute',
    right: 17,
    bottom: 15,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroCornerText: {
    color: Palette.sunshine,
    fontSize: 14,
  },
  welcomeLine: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionIntro: {
    flex: 1,
  },
  kicker: {
    color: Palette.garden,
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  sectionTitle: {
    color: Palette.plum,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '900',
  },
  sectionSub: {
    color: Palette.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },
  todaySeal: {
    marginBottom: 3,
    borderRadius: 15,
    backgroundColor: '#FFF0CA',
    paddingHorizontal: 9,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  todaySealText: {
    color: Palette.plum,
    fontSize: 8,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  todaySealGlyph: {
    color: Palette.coral,
    fontSize: 14,
  },
  featureCard: {
    overflow: 'hidden',
    backgroundColor: '#E8F4E9',
    borderRadius: 24,
    flexDirection: 'row',
    minHeight: 205,
  },
  featureCardNarrow: {
    flexDirection: 'column',
  },
  featureIllustration: {
    flex: 0.85,
    minHeight: 205,
    overflow: 'hidden',
    backgroundColor: '#D4EBD4',
  },
  featureIllustrationNarrow: {
    flex: undefined,
    minHeight: 130,
  },
  featureSun: {
    width: 54,
    height: 54,
    borderRadius: 28,
    position: 'absolute',
    top: 23,
    left: 25,
    backgroundColor: Palette.sunshine,
  },
  featureHillBack: {
    position: 'absolute',
    width: 220,
    height: 122,
    borderRadius: 115,
    backgroundColor: '#B6CEB4',
    bottom: -61,
    left: -51,
  },
  featureHillFront: {
    position: 'absolute',
    width: 185,
    height: 92,
    borderRadius: 100,
    backgroundColor: Palette.garden,
    bottom: -50,
    left: 28,
  },
  featureBook: {
    position: 'absolute',
    width: 67,
    height: 48,
    left: '43%',
    top: 67,
    transform: [{ rotate: '-9deg' }],
    borderRadius: 8,
    backgroundColor: Palette.cream,
    borderBottomWidth: 5,
    borderColor: '#BD8E4C',
  },
  bookSpine: {
    position: 'absolute',
    width: 1,
    height: 39,
    left: 33,
    top: 2,
    backgroundColor: '#D6C8A6',
  },
  bookLine: {
    position: 'absolute',
    left: 8,
    top: 13,
    height: 1,
    width: 17,
    backgroundColor: '#D9CDAE',
  },
  bookLineShort: {
    top: 21,
    width: 13,
  },
  featureFlower: {
    position: 'absolute',
    right: 19,
    top: 34,
    width: 27,
    height: 27,
  },
  flowerPetal: {
    position: 'absolute',
    width: 12,
    height: 17,
    borderRadius: 9,
    backgroundColor: Palette.white,
    left: 7,
    top: 0,
  },
  flowerPetalRight: { transform: [{ rotate: '70deg' }], left: 13, top: 8 },
  flowerPetalTop: { transform: [{ rotate: '-70deg' }], left: 1, top: 8 },
  flowerCenter: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 5,
    left: 10,
    top: 10,
    backgroundColor: Palette.coral,
  },
  featureText: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 18,
    gap: 8,
  },
  featureTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#D1E8D3',
  },
  featureTagText: {
    color: Palette.garden,
    fontSize: 7,
    lineHeight: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  featureTitle: {
    color: Palette.plum,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  featureDescription: {
    color: '#56675B',
    fontSize: 11,
    lineHeight: 17,
  },
  featureAction: {
    alignSelf: 'flex-start',
    minHeight: 44,
    marginTop: 4,
    borderRadius: 15,
    backgroundColor: Palette.garden,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 8,
    paddingHorizontal: 13,
  },
  featureActionText: {
    color: Palette.white,
    fontSize: 10,
    fontWeight: '900',
  },
  featureActionArrow: {
    color: Palette.white,
    fontSize: 17,
    fontWeight: '900',
  },
  pressed: {
    opacity: 0.75,
  },
  exploreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  doodleMark: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: '#FFF0CA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doodleGlyph: {
    color: Palette.coral,
    fontSize: 23,
  },
  lessonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  lessonCard: {
    flexBasis: 146,
    flexGrow: 1,
    minWidth: 0,
    minHeight: 158,
    borderRadius: 21,
    padding: 14,
  },
  lessonCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lessonIcon: {
    width: 36,
    height: 36,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.white,
  },
  lessonGlyph: {
    color: Palette.plum,
    fontSize: 16,
    fontWeight: '900',
  },
  lessonArrow: {
    color: Palette.plum,
    fontSize: 17,
    fontWeight: '800',
  },
  lessonTitle: {
    color: Palette.plum,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  lessonSubtitle: {
    color: Palette.plum,
    opacity: 0.8,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  lessonNote: {
    color: Palette.plum,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(64, 52, 83, 0.25)',
  },
  lessonStatus: {
    color: Palette.plum,
    fontSize: 8,
    lineHeight: 12,
    marginTop: 9,
    opacity: 0.7,
  },
  questRow: {
    backgroundColor: '#FFF0CA',
    borderRadius: 21,
    paddingVertical: 16,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  questIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#FFF8E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questGlyph: {
    color: Palette.plum,
    fontSize: 22,
    fontWeight: '900',
  },
  questCopy: { flex: 1 },
  questKicker: {
    color: '#8B744A',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  questTitle: {
    color: Palette.plum,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
    marginTop: 2,
  },
  questBody: {
    color: '#756C5B',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  questArrow: {
    width: 30,
    height: 30,
    borderRadius: 12,
    backgroundColor: '#E7E9D9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questArrowGlyph: {
    color: Palette.garden,
    fontSize: 18,
    fontWeight: '800',
  },
  journeyPanel: {
    minHeight: 180,
    borderRadius: 23,
    padding: 20,
    backgroundColor: '#DFF0E6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
  },
  journeyText: { flex: 1 },
  journeyKicker: {
    color: '#638279',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 7,
  },
  journeyTitle: {
    color: Palette.plum,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  journeyBody: {
    color: '#59746A',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7,
  },
  journeyBadge: {
    width: 58,
    height: 58,
    borderRadius: 22,
    backgroundColor: '#C7DDD0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  journeyBadgeGlyph: {
    color: Palette.garden,
    fontSize: 27,
    fontWeight: '900',
  },
  pathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  pathNode: {
    width: 24,
    height: 24,
    borderRadius: 9,
    backgroundColor: Palette.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pathGlyph: {
    color: Palette.garden,
    fontSize: 14,
  },
  pathLine: {
    width: 24,
    height: 1,
    backgroundColor: '#A6C2B0',
  },
  parentNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: '#FFFDF7',
    borderRadius: 20,
  },
  parentIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#E8F4E9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentGlyph: {
    color: Palette.garden,
    fontSize: 21,
    fontWeight: '800',
  },
  parentCopy: { flex: 1 },
  parentTitle: {
    color: Palette.plum,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
  },
  parentBody: {
    color: Palette.muted,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 3,
  },
  parentMark: {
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
    backgroundColor: Palette.sunshine,
    borderRadius: 2,
    marginBottom: 8,
  },
  footerText: {
    color: Palette.muted,
    fontSize: 8,
    lineHeight: 13,
    textAlign: 'center',
  },
});
