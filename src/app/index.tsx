import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BrandColors as palette, MaxContentWidth } from '@/constants/theme';

const lessons = [
  {
    id: 'stories',
    title: 'Story Garden',
    subtitle: 'Tales with beautiful lessons',
    mark: 'S',
    tint: '#E4EEDC',
    accent: palette.teal,
    note: 'Meet inspiring people and discover the kindness in every story.',
  },
  {
    id: 'quran',
    title: 'Quran Corner',
    subtitle: 'Take a gentle first step',
    mark: 'Q',
    tint: '#F7E9C8',
    accent: '#9A6D25',
    note: 'A thoughtful space for discovering Quran learning, one small step at a time.',
  },
  {
    id: 'duas',
    title: 'Dua Garden',
    subtitle: 'Little words for every day',
    mark: 'D',
    tint: '#F5DFD7',
    accent: '#A85F4B',
    note: 'Explore everyday duas and what their meanings bring to our day.',
  },
  {
    id: 'adab',
    title: 'Adab Adventures',
    subtitle: 'Kindness in the little things',
    mark: 'A',
    tint: '#E6E1F0',
    accent: '#77648D',
    note: 'Grow good manners through caring choices at home and with friends.',
  },
] as const;

export default function HomeScreen() {
  const [selectedLesson, setSelectedLesson] = useState<string | null>(null);

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.page} testID="home-page">
            <View style={styles.topBar}>
              <View style={styles.brandLockup}>
                <View style={styles.brandMark}>
                  <ThemedText style={styles.brandMarkGlyph}>☾</ThemedText>
                </View>
                <View>
                  <ThemedText style={styles.brandName}>little deen</ThemedText>
                  <ThemedText style={styles.brandCaption}>GROWING WITH GOODNESS</ThemedText>
                </View>
              </View>
              <View style={styles.familyBadge}>
                <ThemedText style={styles.familyBadgeGlyph}>♡</ThemedText>
                <ThemedText style={styles.familyBadgeText}>For families</ThemedText>
              </View>
            </View>

            <View style={styles.hero} testID="home-hero">
              <View style={styles.heroCopy}>
                <View style={styles.eyebrow}>
                  <View style={styles.eyebrowDot} />
                  <ThemedText style={styles.eyebrowText}>A little light for every day</ThemedText>
                </View>
                <ThemedText style={styles.heroTitle} testID="home-hero-title">
                  Learn, wonder,{"\n"}and grow.
                </ThemedText>
                <ThemedText style={styles.heroBody} testID="home-hero-body">
                  A gentle place for little hearts to discover their deen.
                </ThemedText>
                <View style={styles.heroFooter}>
                  <View style={styles.heroRule} />
                  <ThemedText style={styles.heroFootnote}>Small steps. Beautiful beginnings.</ThemedText>
                </View>
              </View>
              <View style={styles.orbitArt} pointerEvents="none">
                <View style={styles.orbitOuter} />
                <View style={styles.orbitMiddle} />
                <View style={styles.moonShape} />
                <View style={[styles.starDot, styles.starOne]} />
                <View style={[styles.starDot, styles.starTwo]} />
                <View style={[styles.starDot, styles.starThree]} />
                <View style={[styles.sparkle, styles.sparkleOne]} />
              </View>
              <View style={styles.heroCornerLabel}>
                <ThemedText style={styles.heroCornerText}>بِسْمِ اللَّهِ</ThemedText>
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

            <View style={styles.featureCard}>
              <View style={styles.featureIllustration}>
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
                <ThemedText style={styles.featureTitle}>Stories that stay{'\n'}in the heart.</ThemedText>
                <ThemedText style={styles.featureDescription}>
                  Meet inspiring characters, discover meaningful lessons, and let curiosity lead.
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open Story Garden introduction"
                  onPress={() => setSelectedLesson(selectedLesson === 'stories' ? null : 'stories')}
                  style={({ pressed }) => [styles.featureAction, pressed && styles.pressed]}>
                  <ThemedText style={styles.featureActionText}>Visit Story Garden</ThemedText>
                  <ThemedText style={styles.featureActionArrow}>→</ThemedText>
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
                const expanded = selectedLesson === lesson.id;
                return (
                  <Pressable
                    key={lesson.id}
                    testID={`home-lesson-card-${lesson.id}`}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    onPress={() => setSelectedLesson(expanded ? null : lesson.id)}
                    style={({ pressed }) => [
                      styles.lessonCard,
                      { backgroundColor: lesson.tint },
                      pressed && styles.pressed,
                    ]}>
                    <View style={styles.lessonCardTop}>
                      <View style={[styles.lessonIcon, { backgroundColor: palette.white }]}>
                        <ThemedText style={[styles.lessonGlyph, { color: lesson.accent }]}>
                          {lesson.mark}
                        </ThemedText>
                      </View>
                      <ThemedText style={[styles.lessonArrow, { color: lesson.accent }]}>
                        {expanded ? '−' : '↗'}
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
                    {expanded && (
                      <ThemedText style={styles.lessonNote}>{lesson.note}</ThemedText>
                    )}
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
                  Little questions can lead to wonderful discoveries.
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
                  <View style={styles.pathNode}><ThemedText style={[styles.pathGlyph, { color: '#B17E34' }]}>❧</ThemedText></View>
                  <View style={styles.pathLine} />
                  <View style={styles.pathNode}><ThemedText style={[styles.pathGlyph, { color: palette.coral }]}>♡</ThemedText></View>
                </View>
              </View>
              <View style={styles.journeyBadge}>
                <ThemedText style={styles.journeyBadgeGlyph}>↗</ThemedText>
              </View>
            </View>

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
              <ThemedText style={styles.footerText}>Little Deen · Small steps towards a meaningful journey</ThemedText>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: palette.paper,
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: palette.paper,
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
    maxWidth: MaxContentWidth,
    paddingHorizontal: 22,
  },
  topBar: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.teal,
  },
  brandMarkGlyph: {
    color: palette.white,
    fontSize: 25,
    lineHeight: 29,
    fontWeight: '600',
  },
  brandName: {
    color: palette.ink,
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  brandCaption: {
    color: palette.muted,
    fontSize: 8,
    lineHeight: 13,
    letterSpacing: 1.45,
    fontWeight: '700',
  },
  familyBadge: {
    borderWidth: 1,
    borderColor: '#D9E2D7',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F0F3E9',
  },
  familyBadgeText: {
    color: palette.teal,
    fontSize: 11,
    fontWeight: '700',
  },
  familyBadgeGlyph: {
    color: palette.teal,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '700',
  },
  hero: {
    minHeight: 260,
    borderRadius: 28,
    backgroundColor: palette.teal,
    paddingHorizontal: 26,
    paddingVertical: 29,
    overflow: 'hidden',
    justifyContent: 'center',
    marginTop: 5,
    marginBottom: 32,
  },
  heroCopy: {
    zIndex: 2,
    maxWidth: 370,
  },
  eyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 17,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    backgroundColor: palette.yellow,
    borderRadius: 4,
  },
  eyebrowText: {
    color: '#D3E5D9',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  heroTitle: {
    color: palette.white,
    fontSize: 38,
    lineHeight: 41,
    fontWeight: '800',
    letterSpacing: -1.15,
  },
  heroBody: {
    maxWidth: 250,
    color: '#E0EEE3',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 19,
  },
  heroRule: {
    width: 22,
    height: 1,
    backgroundColor: palette.yellow,
  },
  heroFootnote: {
    color: '#C3D9CE',
    fontSize: 10,
    letterSpacing: 0.35,
  },
  orbitArt: {
    position: 'absolute',
    width: 230,
    height: 230,
    right: -11,
    top: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitOuter: {
    position: 'absolute',
    width: 205,
    height: 205,
    borderWidth: 1,
    borderColor: 'rgba(235, 227, 190, 0.18)',
    borderRadius: 110,
  },
  orbitMiddle: {
    position: 'absolute',
    width: 158,
    height: 158,
    borderWidth: 1,
    borderColor: 'rgba(235, 227, 190, 0.21)',
    borderRadius: 85,
  },
  moonShape: {
    width: 83,
    height: 83,
    borderRadius: 45,
    backgroundColor: palette.yellow,
    transform: [{ rotate: '-35deg' }],
  },
  starDot: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F8F0D9',
  },
  starOne: { top: 30, right: 57 },
  starTwo: { bottom: 43, left: 36, width: 5, height: 5 },
  starThree: { top: 78, left: 20, width: 4, height: 4 },
  sparkle: {
    position: 'absolute',
    width: 17,
    height: 17,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#F8F0D9',
  },
  sparkleOne: { right: 31, bottom: 39, transform: [{ rotate: '45deg' }] },
  heroCornerLabel: {
    position: 'absolute',
    right: 22,
    bottom: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 13,
    backgroundColor: 'rgba(10, 48, 44, 0.26)',
  },
  heroCornerText: {
    color: '#E5E7CB',
    fontSize: 12,
    fontWeight: '600',
  },
  welcomeLine: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  sectionIntro: {
    flex: 1,
  },
  kicker: {
    color: '#789087',
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '800',
    letterSpacing: 1.45,
    marginBottom: 6,
  },
  sectionTitle: {
    color: palette.ink,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.45,
  },
  sectionSub: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  todaySeal: {
    marginBottom: 3,
    borderRadius: 16,
    backgroundColor: '#F2E9D3',
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todaySealText: {
    color: '#94703B',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 1,
  },
  todaySealGlyph: {
    color: '#B98134',
    fontSize: 15,
    lineHeight: 16,
  },
  featureCard: {
    overflow: 'hidden',
    backgroundColor: '#E7EDDD',
    borderRadius: 24,
    marginBottom: 36,
    flexDirection: 'row',
    minHeight: 218,
  },
  featureIllustration: {
    flex: 0.82,
    minHeight: 218,
    overflow: 'hidden',
    backgroundColor: '#D9E6D2',
  },
  featureSun: {
    width: 57,
    height: 57,
    borderRadius: 31,
    position: 'absolute',
    top: 28,
    left: 27,
    backgroundColor: '#F0C96C',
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
    backgroundColor: '#8EBA9F',
    bottom: -50,
    left: 28,
  },
  featureBook: {
    position: 'absolute',
    width: 67,
    height: 48,
    left: '43%',
    top: 88,
    transform: [{ rotate: '-9deg' }],
    borderTopLeftRadius: 9,
    borderBottomLeftRadius: 6,
    borderTopRightRadius: 9,
    borderBottomRightRadius: 6,
    backgroundColor: '#FFF8E8',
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
    top: 53,
    width: 27,
    height: 27,
  },
  flowerPetal: {
    position: 'absolute',
    width: 12,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#F5E8C3',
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
    backgroundColor: '#D78B5F',
  },
  featureText: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingVertical: 21,
    paddingHorizontal: 20,
  },
  featureTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#D4E2D0',
    marginBottom: 9,
  },
  featureTagText: {
    color: palette.teal,
    fontSize: 7,
    lineHeight: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  featureTitle: {
    color: palette.ink,
    fontSize: 22,
    lineHeight: 25,
    fontWeight: '800',
    letterSpacing: -0.55,
  },
  featureDescription: {
    color: '#5F756B',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 8,
    maxWidth: 260,
  },
  featureAction: {
    alignSelf: 'flex-start',
    marginTop: 14,
    borderRadius: 15,
    backgroundColor: palette.teal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 9,
    paddingHorizontal: 13,
  },
  featureActionText: {
    color: palette.white,
    fontSize: 10,
    fontWeight: '700',
  },
  featureActionArrow: {
    color: palette.white,
    fontSize: 17,
    lineHeight: 18,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  exploreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  doodleMark: {
    width: 37,
    height: 37,
    borderRadius: 13,
    backgroundColor: '#F1E7CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doodleGlyph: {
    color: '#B98C47',
    fontSize: 24,
    lineHeight: 27,
  },
  lessonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 26,
  },
  lessonCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 148,
    borderRadius: 21,
    padding: 15,
    justifyContent: 'flex-start',
  },
  lessonCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  lessonIcon: {
    width: 37,
    height: 37,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonGlyph: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
  },
  lessonArrow: {
    fontSize: 17,
    lineHeight: 20,
    fontWeight: '700',
  },
  lessonTitle: {
    color: palette.ink,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  lessonSubtitle: {
    color: '#65796F',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  lessonNote: {
    color: '#476258',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(40, 70, 59, 0.2)',
  },
  questRow: {
    backgroundColor: '#F2E9D5',
    borderRadius: 22,
    paddingVertical: 17,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 25,
  },
  questIcon: {
    width: 43,
    height: 43,
    borderRadius: 16,
    backgroundColor: '#FAF2DF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questGlyph: {
    color: '#9B7236',
    fontSize: 23,
    lineHeight: 26,
    fontWeight: '800',
  },
  questCopy: { flex: 1 },
  questKicker: {
    color: '#9A825B',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  questTitle: {
    color: palette.ink,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    marginTop: 2,
  },
  questBody: {
    color: '#756C5B',
    fontSize: 10,
    lineHeight: 15,
    marginTop: 2,
  },
  questArrow: {
    width: 31,
    height: 31,
    borderRadius: 12,
    backgroundColor: '#E7E9D9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questArrowGlyph: {
    color: palette.teal,
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '700',
  },
  journeyPanel: {
    minHeight: 196,
    borderRadius: 24,
    padding: 21,
    backgroundColor: '#DDEBE4',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    marginBottom: 23,
  },
  journeyText: { flex: 1, zIndex: 1 },
  journeyKicker: {
    color: '#638279',
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 7,
  },
  journeyTitle: {
    color: palette.ink,
    fontSize: 21,
    lineHeight: 24,
    fontWeight: '800',
    maxWidth: 340,
    letterSpacing: -0.45,
  },
  journeyBody: {
    color: '#59746A',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 7,
    maxWidth: 330,
  },
  journeyBadge: {
    width: 62,
    height: 62,
    borderRadius: 24,
    backgroundColor: '#C7DDD0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  journeyBadgeGlyph: {
    color: palette.teal,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
  },
  pathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  pathNode: {
    width: 25,
    height: 25,
    borderRadius: 10,
    backgroundColor: '#EFF5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pathGlyph: {
    color: palette.teal,
    fontSize: 15,
    lineHeight: 17,
  },
  pathLine: {
    width: 27,
    height: 1,
    backgroundColor: '#A6C2B0',
  },
  parentNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#DFE5D9',
    backgroundColor: '#F3F1E6',
    borderRadius: 21,
  },
  parentIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#E3EADF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentGlyph: {
    color: palette.teal,
    fontSize: 22,
    lineHeight: 25,
    fontWeight: '700',
  },
  parentCopy: { flex: 1 },
  parentTitle: {
    color: palette.ink,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  parentBody: {
    color: palette.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 3,
  },
  parentMark: {
    color: '#A6B5A3',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 25,
    paddingBottom: 7,
  },
  footerRule: {
    width: 29,
    height: 2,
    backgroundColor: '#D6B979',
    borderRadius: 2,
    marginBottom: 9,
  },
  footerText: {
    color: '#87948A',
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
  },
});
