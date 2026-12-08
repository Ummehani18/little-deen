import { Pressable, StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';
import type { AvatarId } from '@/types/journey';

import { ThemedText } from '../themed-text';

export const AVATAR_OPTIONS = [
  { id: 'moon', label: 'Moon', color: Palette.lavender },
  { id: 'star', label: 'Star', color: Palette.sunshine },
  { id: 'lantern', label: 'Lantern', color: Palette.peach },
  { id: 'book', label: 'Book', color: Palette.sky },
  { id: 'garden', label: 'Garden', color: Palette.garden },
  { id: 'arch', label: 'Arch', color: Palette.coral },
] as const;

type AvatarSelectorProps = {
  selected: AvatarId;
  onSelect: (avatar: AvatarId) => void;
};

type AvatarBadgeProps = {
  avatar: AvatarId;
  size?: number;
};

export function AvatarSelector({ selected, onSelect }: AvatarSelectorProps) {
  return (
    <View style={styles.selector}>
      {AVATAR_OPTIONS.map((option) => {
        const active = option.id === selected;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="radio"
            accessibilityLabel={`${option.label} avatar`}
            accessibilityState={{ checked: active }}
            onPress={() => onSelect(option.id)}
            style={[styles.option, active && styles.selectedOption]}>
            <AvatarBadge avatar={option.id} size={48} />
            <ThemedText type="small" style={styles.optionLabel}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AvatarBadge({ avatar, size = 56 }: AvatarBadgeProps) {
  const option = AVATAR_OPTIONS.find((candidate) => candidate.id === avatar) ?? AVATAR_OPTIONS[0];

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
        <View style={styles.moon}>
          <View style={styles.moonCutout} />
        </View>
      ) : avatar === 'star' ? (
        <View style={styles.star} />
      ) : avatar === 'lantern' ? (
        <View style={styles.lantern}>
          <View style={styles.lanternLight} />
        </View>
      ) : avatar === 'book' ? (
        <View style={styles.book}>
          <View style={styles.bookSpine} />
        </View>
      ) : avatar === 'garden' ? (
        <View style={styles.tree}>
          <View style={styles.treeTop} />
          <View style={styles.treeTrunk} />
        </View>
      ) : (
        <View style={styles.arch}>
          <View style={styles.archOpening} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  selector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  option: {
    minWidth: 82,
    minHeight: 86,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 17,
    padding: 5,
  },
  selectedOption: {
    borderColor: Palette.plum,
    backgroundColor: '#FFFDF8',
  },
  optionLabel: {
    color: Palette.plum,
    fontSize: 11,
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
    backgroundColor: Palette.white,
  },
  moonCutout: {
    position: 'absolute',
    width: 23,
    height: 23,
    top: -3,
    left: 8,
    borderRadius: 12,
    backgroundColor: Palette.lavender,
  },
  star: {
    width: 0,
    height: 0,
    borderLeftWidth: 14,
    borderRightWidth: 14,
    borderBottomWidth: 25,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: Palette.white,
    transform: [{ rotate: '35deg' }],
  },
  lantern: {
    width: 22,
    height: 28,
    borderWidth: 3,
    borderColor: Palette.white,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lanternLight: {
    width: 8,
    height: 14,
    borderRadius: 5,
    backgroundColor: Palette.sunshine,
  },
  book: {
    width: 31,
    height: 23,
    borderWidth: 2,
    borderColor: Palette.white,
    borderRadius: 4,
    flexDirection: 'row',
  },
  bookSpine: {
    width: 1,
    height: '100%',
    backgroundColor: Palette.white,
    marginLeft: '50%',
  },
  tree: {
    alignItems: 'center',
  },
  treeTop: {
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: Palette.white,
  },
  treeTrunk: {
    width: 5,
    height: 10,
    backgroundColor: Palette.plum,
  },
  arch: {
    width: 26,
    height: 31,
    borderWidth: 3,
    borderColor: Palette.white,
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
    backgroundColor: Palette.coral,
  },
});
