import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';
import type { AvatarId, LegacyAvatarId, SelectableAvatarId } from '@/types/journey';

import { ThemedText } from '../themed-text';

const AVATAR_IMAGES: Record<SelectableAvatarId, number> = {
  boy: require('../../assets/images/brand/avatars/boy.webp'),
  girl: require('../../assets/images/brand/avatars/girl.webp'),
};

/** The two avatars a parent can choose from. */
export const AVATAR_CHOICES: readonly { id: SelectableAvatarId; label: string; description: string }[] = [
  { id: 'boy', label: 'Boy', description: 'Boy avatar with a kufi' },
  { id: 'girl', label: 'Girl', description: 'Girl avatar with a hijab' },
];

function isSelectableAvatar(avatar: AvatarId): avatar is SelectableAvatarId {
  return avatar === 'boy' || avatar === 'girl';
}

/**
 * Decorative avatars from earlier versions. Profiles that were saved with one of these keep
 * showing it, but they can no longer be picked for new profiles.
 */
const LEGACY_AVATARS: readonly { id: LegacyAvatarId; color: string; foreground: string }[] = [
  { id: 'moon', color: Palette.accentBlue, foreground: Palette.surface },
  { id: 'star', color: Palette.accentLavender, foreground: Palette.textPrimary },
  { id: 'lantern', color: Palette.canvasSecondary, foreground: Palette.brandPrimary },
  { id: 'book', color: Palette.surfaceSky, foreground: Palette.brandPrimary },
  { id: 'garden', color: Palette.surfaceMint, foreground: Palette.brandPrimary },
  { id: 'arch', color: Palette.brandPrimary, foreground: Palette.surface },
];

type AvatarChoiceCardsProps = {
  selected: AvatarId | null;
  onSelect: (avatar: SelectableAvatarId) => void;
};

type AvatarBadgeProps = {
  avatar: AvatarId;
  size?: number;
};

/** Two large cards, one per avatar. The chosen card has a border, a tint and a check mark. */
export function AvatarChoiceCards({ selected, onSelect }: AvatarChoiceCardsProps) {
  return (
    <View accessibilityRole="radiogroup" style={styles.choices}>
      {AVATAR_CHOICES.map((choice) => {
        const active = choice.id === selected;
        return (
          <Pressable
            key={choice.id}
            accessibilityRole="radio"
            accessibilityLabel={`${choice.label} avatar`}
            accessibilityHint={choice.description}
            accessibilityState={{ checked: active }}
            aria-checked={active}
            onPress={() => onSelect(choice.id)}
            style={({ pressed }) => [
              styles.choice,
              active && styles.choiceActive,
              pressed && styles.choicePressed,
            ]}>
            <AvatarBadge avatar={choice.id} size={84} />
            <ThemedText style={[styles.choiceLabel, active && styles.choiceLabelActive]}>
              {choice.label}
            </ThemedText>
            {active ? (
              <View style={styles.check} accessible={false}>
                <ThemedText style={styles.checkMark}>✓</ThemedText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function AvatarBadge({ avatar, size = 56 }: AvatarBadgeProps) {
  if (isSelectableAvatar(avatar)) {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          styles.badge,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: Palette.surfaceSky },
        ]}>
        <Image
          source={AVATAR_IMAGES[avatar]}
          resizeMode="cover"
          fadeDuration={0}
          style={{ width: size, height: size }}
        />
      </View>
    );
  }

  const option = LEGACY_AVATARS.find((candidate) => candidate.id === avatar) ?? LEGACY_AVATARS[0]!;
  const fg = option.foreground;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: option.color,
        },
      ]}>
      {avatar === 'moon' ? (
        <View style={[styles.moon, { backgroundColor: fg }]}>
          <View style={[styles.moonCutout, { backgroundColor: option.color }]} />
        </View>
      ) : avatar === 'star' ? (
        <View style={[styles.star, { borderBottomColor: fg }]} />
      ) : avatar === 'lantern' ? (
        <View style={[styles.lantern, { borderColor: fg }]}>
          <View style={[styles.lanternLight, { backgroundColor: Palette.accentLavender }]} />
        </View>
      ) : avatar === 'book' ? (
        <View style={[styles.book, { borderColor: fg }]}>
          <View style={[styles.bookSpine, { backgroundColor: fg }]} />
        </View>
      ) : avatar === 'garden' ? (
        <View style={styles.tree}>
          <View style={[styles.treeTop, { backgroundColor: fg }]} />
          <View style={styles.treeTrunk} />
        </View>
      ) : (
        <View style={[styles.arch, { borderColor: fg }]}>
          <View style={styles.archOpening} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  choices: {
    flexDirection: 'row',
    gap: 12,
  },
  choice: {
    flex: 1,
    minWidth: 0,
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 2,
    borderColor: Palette.borderStrong,
    borderRadius: 22,
    backgroundColor: Palette.surface,
  },
  choiceActive: {
    borderColor: Palette.brandPrimary,
    backgroundColor: Palette.surfaceMint,
  },
  choicePressed: {
    opacity: 0.85,
  },
  choiceLabel: {
    color: Palette.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  choiceLabelActive: {
    fontWeight: '900',
  },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.brandPrimary,
  },
  checkMark: {
    color: Palette.textOnBrand,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '900',
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  moon: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  moonCutout: {
    position: 'absolute',
    width: 23,
    height: 23,
    top: -3,
    left: 8,
    borderRadius: 12,
  },
  star: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 25,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '35deg' }],
  },
  lantern: {
    width: 22,
    height: 28,
    borderWidth: 3,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lanternLight: {
    width: 8,
    height: 14,
    borderRadius: 5,
  },
  book: {
    width: 31,
    height: 23,
    borderWidth: 2,
    borderRadius: 4,
    flexDirection: 'row',
  },
  bookSpine: {
    width: 1,
    height: '100%',
    marginLeft: '50%',
  },
  tree: {
    alignItems: 'center',
  },
  treeTop: {
    width: 23,
    height: 23,
    borderRadius: 12,
  },
  treeTrunk: {
    width: 5,
    height: 10,
    backgroundColor: Palette.textPrimary,
  },
  arch: {
    width: 26,
    height: 31,
    borderWidth: 3,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    borderBottomWidth: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  archOpening: {
    width: 12,
    height: 18,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: Palette.canvasSecondary,
  },
});
