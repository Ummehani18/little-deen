import { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, type Href } from 'expo-router';

import { BrandMark } from '@/components/brand/brand-mark';
import { AvatarBadge } from '@/components/design/avatar-selector';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { ProgressIndicator } from '@/components/design/progress-indicator';
import { ThemedText } from '@/components/themed-text';
import { CategoryColors, Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';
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
  const { journey } = useJourney();
  const insets = useSafeAreaInsets();
  const isNarrow = width < 380;
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  // Children have no accounts of their own. The parent's Google email is shown when there is
  // one; demo mode shows a plain label instead of any address.
  const session = journey.session;
  const parentAccount =
    session?.mode === 'google' ? (session.email ?? 'Google account') : 'Demo account';

  return (
    <DecorativeBackground showSun={false}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.headerWrap} testID="home-header">
          <View style={styles.topBar}>
            <View style={styles.brandLockup}>
              <BrandMark size={40} />
              <View style={styles.brandCopy}>
                <ThemedText style={styles.brandName}>Little Deen</ThemedText>
                <ThemedText style={styles.brandCaption}>GROWING WITH GOODNESS</ThemedText>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Profile menu for ${profile.displayName}`}
              accessibilityState={{ expanded: menuOpen }}
              aria-expanded={menuOpen}
              onPress={() => setMenuOpen((open) => !open)}
              style={({ pressed }) => [styles.profileTrigger, pressed && styles.pressed]}>
              <AvatarBadge avatar={profile.avatarId} size={36} />
              <View style={[styles.profileCopy, isNarrow && styles.profileCopyNarrow]}>
                <ThemedText style={styles.profileName} numberOfLines={1}>
                  {profile.displayName}
                </ThemedText>
                <ThemedText style={styles.profileAge}>Age {profile.age}</ThemedText>
              </View>
              <ThemedText aria-hidden style={styles.profileChevron}>
                {menuOpen ? '\u25B4' : '\u25BE'}
              </ThemedText>
            </Pressable>
          </View>

        </View>

        {menuOpen ? (
          <Pressable
            accessibilityLabel="Close profile menu"
            onPress={() => setMenuOpen(false)}
            style={styles.menuBackdrop}
          />
        ) : null}

        {menuOpen ? (
          <View pointerEvents="box-none" style={[styles.menuLayer, { top: insets.top + 60 }]}>
            <View pointerEvents="box-none" style={styles.menuColumn}>
              <View accessibilityRole="menu" style={styles.menu} testID="profile-menu">
                <Pressable
                  accessibilityRole="menuitem"
                  accessibilityLabel="Switch profile"
                  onPress={() => {
                    setMenuOpen(false);
                    router.replace('/switch-profile' as Href);
                  }}
                  style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}>
                  <ThemedText style={styles.menuItemText}>Switch profile</ThemedText>
                </Pressable>
                <View style={styles.menuDivider} />
                <Pressable
                  accessibilityRole="menuitem"
                  accessibilityLabel="View profile"
                  onPress={() => {
                    setMenuOpen(false);
                    setProfileOpen(true);
                  }}
                  style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}>
                  <ThemedText style={styles.menuItemText}>View profile</ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          <View style={styles.page} testID="home-page">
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
                  style={({ pressed }) => [styles.welcomeAction, pressed && styles.actionPressed]}>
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
                  style={({ pressed }) => [styles.featureAction, pressed && styles.actionPressed]}>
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

        <Modal
          visible={profileOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setProfileOpen(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.profileCard} testID="profile-card">
              <AvatarBadge avatar={profile.avatarId} size={96} />
              <ThemedText style={styles.profileCardName}>{profile.displayName}</ThemedText>
              <ThemedText style={styles.profileCardAge}>{profile.age} years old</ThemedText>
              <View style={styles.profileCardRow}>
                <ThemedText style={styles.profileCardLabel}>PARENT ACCOUNT</ThemedText>
                <ThemedText style={styles.profileCardValue} testID="profile-card-account">
                  {parentAccount}
                </ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close profile"
                onPress={() => setProfileOpen(false)}
                style={({ pressed }) => [styles.profileCardClose, pressed && styles.pressed]}>
                <ThemedText style={styles.profileCardCloseText}>Close</ThemedText>
              </Pressable>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </DecorativeBackground>  );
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
  headerWrap: {
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
    zIndex: 20,
    elevation: 20,
    paddingHorizontal: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.border,
    backgroundColor: Palette.canvas,
  },
  topBar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandLockup: {
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandCopy: { minWidth: 0 },
  brandName: {
    color: Palette.brandPrimary,
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '900',
  },
  brandCaption: {
    color: Palette.textSecondary,
    fontSize: 7,
    lineHeight: 11,
    letterSpacing: 1.05,
    fontWeight: '800',
  },
  profileTrigger: {
    minHeight: 48,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 8,
    borderRadius: 24,
  },
  profileCopy: { minWidth: 0, maxWidth: 90 },
  profileCopyNarrow: { maxWidth: 52 },
  profileName: {
    color: Palette.textPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  profileAge: {
    color: Palette.textSecondary,
    fontSize: 9,
  },
  profileChevron: {
    color: Palette.brandPrimary,
    fontSize: 12,
  },
  menuLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 30,
    elevation: 30,
  },
  menuColumn: {
    width: '100%',
    maxWidth: 800,
    alignItems: 'flex-end',
    paddingHorizontal: 18,
  },
  menu: {
    width: 200,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Palette.border,
    borderRadius: 18,
    backgroundColor: Palette.surface,
    shadowColor: Palette.textPrimary,
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  menuItem: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  menuItemPressed: {
    backgroundColor: Palette.surfaceMint,
  },
  menuItemText: {
    color: Palette.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Palette.border,
  },
  menuBackdrop: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
    backgroundColor: Palette.scrim,
  },
  profileCard: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: 6,
    padding: 24,
    borderRadius: 26,
    backgroundColor: Palette.canvas,
  },
  profileCardName: {
    marginTop: 8,
    color: Palette.textPrimary,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  profileCardAge: {
    color: Palette.textSecondary,
    fontSize: 15,
  },
  profileCardRow: {
    width: '100%',
    alignItems: 'center',
    gap: 2,
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    backgroundColor: Palette.surfaceMint,
  },
  profileCardLabel: {
    color: Palette.brandPrimary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  profileCardValue: {
    color: Palette.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  profileCardClose: {
    width: '100%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: Palette.actionPrimary,
  },
  profileCardCloseText: {
    color: Palette.textOnAction,
    fontSize: 15,
    fontWeight: '800',
  },  welcomeCard: {
    minHeight: 254,
    justifyContent: 'flex-start',
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    borderRadius: 30,
    backgroundColor: Palette.canvasAlternate,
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
    backgroundColor: Palette.actionPrimary,
  },
  welcomeEyebrowText: {
    color: Palette.brandPrimary,
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: '900',
  },
  welcomeTitle: {
    maxWidth: 290,
    color: Palette.textPrimary,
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
    color: Palette.textSecondary,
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
    backgroundColor: Palette.actionPrimary,
  },
  welcomeActionText: {
    color: Palette.textOnAction,
    fontSize: 10,
    fontWeight: '800',
  },
  welcomeActionArrow: {
    color: Palette.textOnAction,
    fontSize: 16,
    fontWeight: '900',
  },
  arabicGreeting: {
    color: Palette.textPrimary,
    fontSize: 15,
  },
  footnoteDivider: {
    width: 20,
    height: 1,
    backgroundColor: Palette.textSecondary,
  },
  footnoteText: {
    color: Palette.textSecondary,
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
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionText: { flex: 1, minWidth: 0 },
  sectionKicker: {
    marginBottom: 5,
    color: Palette.brandPrimary,
    fontSize: 9,
    lineHeight: 13,
    fontWeight: '900',
    letterSpacing: 1.15,
  },
  sectionTitle: {
    color: Palette.textPrimary,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  sectionSubtitle: {
    marginTop: 4,
    color: Palette.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  pathSeal: {
    width: 43,
    height: 43,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.surfaceMint,
    transform: [{ rotate: '12deg' }],
  },
  pathSealCenter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Palette.brandPrimary,
    borderWidth: 4,
    borderColor: Palette.surfaceMint,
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
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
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
    color: Palette.textPrimary,
    fontSize: 15,
    fontWeight: '900',
  },
  lessonIndex: {
    color: Palette.textSecondary,
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: '900',
  },
  lessonTitle: {
    color: Palette.textPrimary,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '900',
  },
  lessonSubtitle: {
    marginTop: 3,
    color: Palette.textSecondary,
    fontSize: 10,
    lineHeight: 15,
  },
  lessonNote: {
    marginTop: 9,
    paddingTop: 8,
    color: Palette.textSecondary,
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
    backgroundColor: Palette.brandPrimary,
  },
  lessonStatus: {
    flex: 1,
    color: Palette.textSecondary,
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '700',
  },
  lessonArrow: {
    color: Palette.textPrimary,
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
    backgroundColor: Palette.brandPrimary,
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
    backgroundColor: Palette.canvas,
    color: Palette.brandPrimary,
    fontSize: 8,
    lineHeight: 11,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  featureTitle: {
    maxWidth: 280,
    color: Palette.textOnBrand,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '900',
  },
  featureDescription: {
    maxWidth: 310,
    color: Palette.textOnBrand,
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
    backgroundColor: Palette.actionPrimary,
  },
  featureActionText: {
    color: Palette.textPrimary,
    fontSize: 10,
    fontWeight: '900',
  },
  featureActionArrow: {
    color: Palette.textPrimary,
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
    borderColor: Palette.surfaceMint,
    borderRadius: 67,
  },
  featureSun: {
    position: 'absolute',
    top: 18,
    right: 16,
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: Palette.canvas,
  },
  featureLeafOne: {
    position: 'absolute',
    left: 14,
    bottom: 35,
    width: 35,
    height: 57,
    borderTopLeftRadius: 35,
    borderBottomRightRadius: 35,
    backgroundColor: Palette.surfaceMint,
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
    backgroundColor: Palette.accentLavender,
    transform: [{ rotate: '23deg' }],
  },
  featureBook: {
    width: 69,
    height: 51,
    borderRadius: 8,
    transform: [{ rotate: '-8deg' }],
    backgroundColor: Palette.canvas,
    borderBottomWidth: 4,
    borderColor: Palette.borderStrong,
  },
  featureBookSpine: {
    position: 'absolute',
    left: 33,
    top: 3,
    width: 1,
    height: 42,
    backgroundColor: Palette.borderStrong,
  },
  featureBookPage: {
    position: 'absolute',
    left: 9,
    top: 14,
    width: 15,
    height: 1,
    backgroundColor: Palette.borderStrong,
  },
  questCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 16,
    paddingHorizontal: 15,
    borderRadius: 22,
    backgroundColor: Palette.surfaceSky,
  },
  questMark: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Palette.surface,
  },
  questSpark: {
    width: 14,
    height: 14,
    borderWidth: 3,
    borderRadius: 4,
    borderColor: Palette.accentBlue,
    transform: [{ rotate: '45deg' }],
  },
  questCopy: { flex: 1, minWidth: 0 },
  questKicker: {
    color: Palette.textSecondary,
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '900',
    letterSpacing: 0.9,
  },
  questTitle: {
    marginTop: 2,
    color: Palette.textPrimary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '900',
  },
  questBody: {
    marginTop: 2,
    color: Palette.textSecondary,
    fontSize: 10,
    lineHeight: 15,
  },
  questArrow: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: Palette.surface,
  },
  questArrowGlyph: {
    color: Palette.brandPrimary,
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
    backgroundColor: Palette.surfaceMint,
  },
  journeyText: { flex: 1, minWidth: 0 },
  journeyKicker: {
    marginBottom: 7,
    color: Palette.brandPrimary,
    fontSize: 8,
    lineHeight: 12,
    fontWeight: '900',
    letterSpacing: 1,
  },
  journeyTitle: {
    color: Palette.textPrimary,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  journeyBody: {
    marginTop: 7,
    color: Palette.textSecondary,
    fontSize: 11,
    lineHeight: 17,
  },
  journeyBadge: {
    width: 55,
    height: 55,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: Palette.surface,
  },
  journeyBadgeInner: {
    width: 22,
    height: 22,
    borderWidth: 5,
    borderColor: Palette.brandPrimary,
    borderRadius: 11,
    backgroundColor: Palette.surfaceMint,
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
    borderColor: Palette.brandPrimary,
    borderRadius: 9,
    backgroundColor: Palette.surface,
  },
  pathNodeFilled: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.brandPrimary,
  },
  pathLine: {
    width: 23,
    height: 1,
    backgroundColor: Palette.brandPrimary,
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
    backgroundColor: Palette.canvasSecondary,
  },
  parentMark: {
    width: 39,
    height: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: Palette.surfaceMint,
  },
  parentMarkCenter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Palette.brandPrimary,
    borderWidth: 4,
    borderColor: Palette.surfaceMint,
  },
  parentCopy: { flex: 1, minWidth: 0 },
  parentTitle: {
    color: Palette.textPrimary,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '900',
  },
  parentBody: {
    marginTop: 3,
    color: Palette.textSecondary,
    fontSize: 9,
    lineHeight: 14,
  },
  parentMonogram: {
    color: Palette.textSecondary,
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
    backgroundColor: Palette.borderStrong,
  },
  footerText: {
    color: Palette.textSecondary,
    fontSize: 8,
    lineHeight: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
  actionPressed: {
    backgroundColor: Palette.actionPressed,
  },
});
