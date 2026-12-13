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
import { Image as BackgroundImage } from 'expo-image';
import { router, type Href } from 'expo-router';

import { BrandMark } from '@/components/brand/brand-mark';
import { AvatarBadge } from '@/components/design/avatar-selector';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { PrimaryButton } from '@/components/design/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';
import type { ChildProfile } from '@/types/journey';

const GARDEN_BANNER = require('../../assets/images/home-garden-banner.png');

/**
 * A soft cream fade behind the greeting text, from nearly opaque on the left to clear on the
 * right, so the garden stays visible beside the words. Built from 40 thin strips on an eased
 * curve, because the app has no gradient library. On wide cards the left of the artwork is
 * already pale, so the fade is lighter there.
 */
const FADE_STRIPS = 40;
function fadeSteps(strength: number): number[] {
  return Array.from({ length: FADE_STRIPS }, (_, index) => {
    const t = (index + 0.5) / FADE_STRIPS;
    const edge = Math.min(1, Math.max(0, (t - 0.3) / 0.5));
    const eased = edge * edge * (3 - 2 * edge);
    return Math.round(strength * (1 - eased) * 1000) / 1000;
  });
}
const FADE_NARROW = fadeSteps(0.9);
const FADE_WIDE = fadeSteps(0.6);

const HOME_CARDS = [
  {
    id: 'learn',
    title: 'Learn',
    description: 'Match objects, listen and practise wudu.',
    href: '/learn',
    tint: Palette.surfaceLavender,
    image: require('../assets/images/home/learn.webp'),
  },
  {
    id: 'azkar',
    title: 'Daily Azkar',
    description: 'Morning, evening and bedtime.',
    href: '/azkar',
    tint: Palette.surfaceMint,
    image: require('../assets/images/home/azkar.webp'),
  },
  {
    id: 'surah',
    title: 'Surah Learning',
    description: 'Learn the Surahs of Juz Amma, ayah by ayah.',
    href: '/surah',
    tint: Palette.canvasSecondary,
    image: require('../assets/images/home/surah.webp'),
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  // Children have no accounts of their own. The parent's Google email is shown when there is
  // one; demo mode shows a plain label instead of any address.
  const session = journey.session;
  const parentAccount =
    session?.mode === 'google' ? (session.email ?? 'Google account') : 'Demo account';

  return (
    <DecorativeBackground variant="sprout" showSun={false}>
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
              <View testID={`home-header-avatar-${profile.avatarId}`}>
                <AvatarBadge avatar={profile.avatarId} size={36} />
              </View>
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
              <BackgroundImage
                source={GARDEN_BANNER}
                contentFit="cover"
                contentPosition="right bottom"
                transition={0}
                accessible={false}
                style={styles.welcomeBackground}
                testID="home-hero-background"
              />
              <View pointerEvents="none" style={styles.welcomeFade}>
                {(width < 560 ? FADE_NARROW : FADE_WIDE).map((opacity, index) => (
                  <View key={index} style={[styles.welcomeFadeStep, { opacity }]} />
                ))}
              </View>
              <View style={styles.welcomeCopy} testID="home-hero-copy">
                <ThemedText type="arabic" style={styles.salamArabic} testID="home-hero-salam-arabic">
                  السلام عليكم
                </ThemedText>
                <ThemedText
                  style={[styles.welcomeTitle, isNarrow && styles.welcomeTitleNarrow]}
                  testID="home-hero-title">
                  Assalamu Alaikum, {profile.displayName}!
                </ThemedText>
                <ThemedText style={styles.welcomeBody} testID="home-hero-body">
                  A gentle place for little hearts to discover their deen.
                </ThemedText>
                <PrimaryButton
                  accessibilityLabel="Start learning"
                  onPress={() => router.push('/learn' as Href)}
                  tone="brand"
                  testID="home-start-learning"
                  style={styles.welcomeAction}>
                  Start learning
                </PrimaryButton>
              </View>
            </View>

            <View style={styles.sectionText}>
              <ThemedText style={styles.sectionKicker}>CHOOSE A LITTLE PATH</ThemedText>
              <ThemedText style={styles.sectionTitle}>Where shall we wander?</ThemedText>
            </View>

            <View style={styles.cardList} testID="home-card-list">
              {HOME_CARDS.map((card) => (
                <Pressable
                  key={card.id}
                  testID={`home-card-${card.id}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${card.title}. ${card.description}`}
                  onPress={() => router.push(card.href as Href)}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
                  <View style={[styles.cardArt, { backgroundColor: card.tint }]} testID={`home-card-${card.id}-art`}>
                    <Image source={card.image} resizeMode="contain" fadeDuration={0} style={styles.cardImage} />
                  </View>
                  <View style={styles.cardCopy}>
                    <ThemedText style={styles.cardTitle} testID={`home-card-${card.id}-title`}>
                      {card.title}
                    </ThemedText>
                    <ThemedText style={styles.cardDescription} testID={`home-card-${card.id}-description`}>
                      {card.description}
                    </ThemedText>
                  </View>
                  <ThemedText aria-hidden style={styles.cardArrow}>
                    ›
                  </ThemedText>
                </Pressable>
              ))}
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
    paddingTop: 18,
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
  },
  welcomeCard: {
    minHeight: 236,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 24,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.canvas,
    overflow: 'hidden',
  },
  /** The garden fills the card. Anchored bottom-right so the tree and path stay in view. */
  welcomeBackground: {
    ...StyleSheet.absoluteFill,
  },
  /** The cream fade sits behind the text only and clears towards the garden on the right. */
  welcomeFade: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
  },
  welcomeFadeStep: {
    flex: 1,
    backgroundColor: Palette.canvas,
  },
  welcomeCopy: {
    width: '64%',
    maxWidth: 420,
    minWidth: 0,
    gap: 4,
  },
  salamArabic: {
    color: Palette.brandPrimary,
    fontSize: 24,
    lineHeight: 40,
    textAlign: 'left',
  },
  welcomeTitle: {
    color: Palette.textPrimary,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900',
  },
  welcomeTitleNarrow: {
    fontSize: 24,
    lineHeight: 30,
  },
  welcomeBody: {
    maxWidth: 300,
    marginTop: 2,
    color: Palette.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  /** The main call to action. Uses PrimaryButton, so colour and pressed feedback match the app. */
  welcomeAction: {
    alignSelf: 'flex-start',
    minWidth: 168,
    minHeight: 52,
    marginTop: 14,
    paddingHorizontal: 26,
    borderRadius: 18,
    shadowColor: Palette.actionPressed,
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  sectionText: { minWidth: 0, marginTop: 4 },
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
  cardList: {
    gap: 12,
  },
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
  cardArt: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  cardImage: {
    width: 72,
    height: 72,
  },
  cardCopy: { flex: 1, minWidth: 0, gap: 3 },
  cardTitle: {
    color: Palette.textPrimary,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '900',
  },
  cardDescription: {
    color: Palette.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  cardArrow: {
    color: Palette.brandPrimary,
    fontSize: 28,
    fontWeight: '700',
  },  pressed: {
    opacity: 0.78,
  },
  actionPressed: {
    backgroundColor: Palette.actionPressed,
  },
});
