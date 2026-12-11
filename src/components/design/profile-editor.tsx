import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AgeStepper } from '@/components/design/age-stepper';
import { AvatarChoiceCards } from '@/components/design/avatar-selector';
import { InputField } from '@/components/design/input-field';
import { PrimaryButton } from '@/components/design/primary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import {
  MIN_CHILD_AGE,
  type AvatarId,
  type ChildProfile,
  type ProfileInput,
  type SelectableAvatarId,
} from '@/types/journey';

type ProfileEditorProps = {
  initialProfile?: ChildProfile;
  saveLabel: string;
  onSave: (input: ProfileInput) => Promise<void>;
};

function selectableAvatar(avatar: AvatarId | undefined): SelectableAvatarId | null {
  return avatar === 'boy' || avatar === 'girl' ? avatar : null;
}

export function ProfileEditor({ initialProfile, saveLabel, onSave }: ProfileEditorProps) {
  const [displayName, setDisplayName] = useState(initialProfile?.displayName ?? '');
  const [age, setAge] = useState(initialProfile?.age ?? MIN_CHILD_AGE);
  // A parent must pick an avatar for a new profile. A profile saved by an earlier version keeps
  // its old avatar unless the parent chooses one of the two new ones.
  const [avatarId, setAvatarId] = useState<SelectableAvatarId | null>(
    selectableAvatar(initialProfile?.avatarId),
  );
  const legacyAvatar = selectableAvatar(initialProfile?.avatarId) ? null : initialProfile?.avatarId;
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
    const chosenAvatar = avatarId ?? legacyAvatar;
    if (!chosenAvatar) {
      setError('Choose an avatar to continue.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({ displayName: trimmedName, age, avatarId: chosenAvatar });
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
          Age
        </ThemedText>
        <AgeStepper
          value={age}
          onChange={(next) => {
            setAge(next);
            setError('');
          }}
        />
      </View>

      <View style={styles.fieldGroup}>
        <ThemedText type="smallBold" style={styles.fieldLabel}>
          Choose an avatar
        </ThemedText>
        <AvatarChoiceCards
          selected={avatarId}
          onSelect={(next) => {
            setAvatarId(next);
            setError('');
          }}
        />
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
  fieldGroup: {
    gap: 10,
  },
  fieldLabel: {
    color: Palette.textPrimary,
  },
  error: {
    color: Palette.feedbackErrorText,
    fontSize: 13,
    lineHeight: 19,
  },
});
