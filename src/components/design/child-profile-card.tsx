import { Pressable, StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';
import type { AvatarId } from '@/types/journey';

import { ThemedText } from '../themed-text';
import { AvatarBadge } from './avatar-selector';

type ChildProfileCardProps = {
  name: string;
  age: number;
  avatar: AvatarId;
  onSelect: () => void;
  onEdit: () => void;
  selected?: boolean;
};

export function ChildProfileCard({
  name,
  age,
  avatar,
  onSelect,
  onEdit,
  selected = false,
}: ChildProfileCardProps) {
  return (
    <View style={[styles.card, selected && styles.selected]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${name}, age ${age} profile`}
        onPress={onSelect}
        style={({ pressed }) => [styles.selectArea, pressed && styles.pressed]}>
        <AvatarBadge avatar={avatar} size={58} />
        <View style={styles.copy}>
          <ThemedText style={styles.name}>{name}</ThemedText>
          <ThemedText type="small" style={styles.age}>
            Age {age}
          </ThemedText>
        </View>
        <ThemedText aria-hidden style={styles.arrow}>
          ›
        </ThemedText>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${name} profile`}
        onPress={onEdit}
        style={styles.editButton}>
        <ThemedText type="smallBold" style={styles.editText}>
          Edit
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: Palette.border,
    borderRadius: 22,
    backgroundColor: Palette.surface,
    padding: 11,
  },
  selected: {
    borderColor: Palette.brandPrimary,
  },
  selectArea: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  name: {
    color: Palette.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  age: {
    color: Palette.textSecondary,
  },
  arrow: {
    color: Palette.brandPrimary,
    fontSize: 27,
    fontWeight: '700',
  },
  editButton: {
    minWidth: 52,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Palette.canvasSecondary,
  },
  editText: {
    color: Palette.textPrimary,
  },
  pressed: {
    opacity: 0.75,
  },
});
