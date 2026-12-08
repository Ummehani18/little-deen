import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { AvatarSelector } from '@/components/design/avatar-selector';
import { InputField } from '@/components/design/input-field';
import { PrimaryButton } from '@/components/design/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import type { AvatarId, ChildProfile, ProfileInput } from '@/types/journey';

type ProfileEditorProps = {
  initialProfile?: ChildProfile;
  saveLabel: string;
  onSave: (input: ProfileInput) => Promise<void>;
};

const AGE_OPTIONS = Array.from({ length: 9 }, (_, index) => index + 4);

export function ProfileEditor({ initialProfile, saveLabel, onSave }: ProfileEditorProps) {
  const [displayName, setDisplayName] = useState(initialProfile?.displayName ?? '');
  const [age, setAge] = useState(initialProfile?.age ?? 4);
  const [avatarId, setAvatarId] = useState<AvatarId>(initialProfile?.avatarId ?? 'moon');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setError('Add a display name to continue.');
      return;
    }
    if (trimmedName.length > 24) {
      setError('Use a display name of 24 characters or fewer.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ displayName: trimmedName, age, avatarId });
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'This child profile could not be saved.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.form}>
      <Image
        source={require('../../assets/images/story-garden-wide.jpg')}
        resizeMode="cover"
        accessibilityLabel="The Story Garden treehouse"
        style={styles.gardenImage}
      />
      <InputField
        autoCapitalize="words"
        autoComplete="off"
        label="Display name"
        maxLength={24}
        placeholder="First name or nickname"
        value={displayName}
        onChangeText={(value) => {
          setDisplayName(value);
          setError('');
        }}
      />

      <View style={styles.fieldGroup}>
        <ThemedText type="smallBold" style={styles.fieldLabel}>
          Choose an age
        </ThemedText>
        <View style={styles.ageOptions} accessibilityRole="radiogroup">
          {AGE_OPTIONS.map((option) => {
            const selected = age === option;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={`Age ${option}`}
                accessibilityState={{ checked: selected }}
                onPress={() => setAge(option)}
                style={[styles.ageOption, selected && styles.ageOptionSelected]}>
                <ThemedText style={[styles.ageText, selected && styles.ageTextSelected]}>
                  {option}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <ThemedText type="smallBold" style={styles.fieldLabel}>
          Choose a decorative avatar
        </ThemedText>
        <AvatarSelector selected={avatarId} onSelect={setAvatarId} />
        <ThemedText type="small" style={styles.helperText}>
          These are patterns and objects, not portraits.
        </ThemedText>
      </View>

      {error ? (
        <ThemedText accessibilityRole="alert" style={styles.error}>
          {error}
        </ThemedText>
      ) : null}

      <PrimaryButton loading={saving} onPress={handleSave}>
        {saveLabel}
      </PrimaryButton>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 22,
  },
  gardenImage: {
    width: '100%',
    height: 132,
    borderRadius: 24,
    borderWidth: 4,
    borderColor: Palette.white,
  },
  fieldGroup: {
    gap: 10,
  },
  fieldLabel: {
    color: Palette.ocean,
  },
  ageOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ageOption: {
    minWidth: 46,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Palette.border,
    borderRadius: 15,
    backgroundColor: Palette.white,
  },
  ageOptionSelected: {
    borderColor: Palette.teal,
    backgroundColor: Palette.sunshine,
  },
  ageText: {
    color: Palette.ocean,
    fontSize: 16,
    fontWeight: '700',
  },
  ageTextSelected: {
    fontWeight: '900',
  },
  helperText: {
    color: Palette.muted,
    fontSize: 11,
  },
  error: {
    color: '#9D3E40',
    fontSize: 13,
    lineHeight: 19,
  },
});
