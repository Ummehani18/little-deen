import { useState } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/design/back-button';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { ProfileEditor } from '@/components/design/profile-editor';
import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';
import { useProgress } from '@/providers/progress-provider';

export default function EditProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { journey, updateProfile, deleteProfile } = useJourney();
  const { deleteChildProgress } = useProgress();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const profile = journey.profiles.find((candidate) => candidate.id === id);

  async function handleSave(input: Parameters<typeof updateProfile>[1]) {
    if (!profile) throw new Error('This child profile could not be found.');
    await updateProfile(profile.id, input);
    router.replace('/profiles' as Href);
  }

  async function handleDelete() {
    if (!profile) return;
    setDeleting(true);
    setError('');
    try {
      await deleteProfile(profile.id);
      await deleteChildProgress(profile.id);
      setConfirmDelete(false);
      router.replace('/profiles' as Href);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'The profile was not deleted.');
      setDeleting(false);
    }
  }

  if (!profile) {
    return (
      <DecorativeBackground variant="parent">
        <View style={styles.notFound}>
          <SectionHeader title="Profile not found" description="Return to the profile list." />
          <SecondaryButton onPress={() => router.replace('/profiles' as Href)}>
            Back to profiles
          </SecondaryButton>
        </View>
      </DecorativeBackground>
    );
  }

  return (
    <DecorativeBackground variant="parent">
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <BackButton onPress={() => router.replace('/profiles' as Href)} />
          <SectionHeader
            eyebrow="PARENT SPACE"
            title={`Edit ${profile.displayName}’s profile`}
            description="Only the display name, age, and decorative avatar are stored."
          />
          {error ? (
            <ThemedText accessibilityRole="alert" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}
          <ProfileEditor
            key={profile.id}
            initialProfile={profile}
            saveLabel="Save changes"
            onSave={handleSave}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmDelete(true)}
            style={styles.deleteButton}>
            <ThemedText type="smallBold" style={styles.deleteText}>
              Delete profile
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={confirmDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDelete(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <ThemedText style={styles.modalTitle}>Delete {profile.displayName}’s profile?</ThemedText>
            <ThemedText type="small" style={styles.modalBody}>
              This removes the profile from this device. You can’t undo this action.
            </ThemedText>
            <PrimaryButton loading={deleting} onPress={handleDelete}>
              Delete profile
            </PrimaryButton>
            <SecondaryButton onPress={() => setConfirmDelete(false)}>
              Keep profile
            </SecondaryButton>
          </View>
        </View>
      </Modal>
    </DecorativeBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    gap: 20,
    paddingBottom: 24,
  },
  notFound: {
    flex: 1,
    justifyContent: 'center',
    gap: 20,
    padding: 24,
  },
  error: {
    color: Palette.feedbackErrorText,
  },
  deleteButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Palette.feedbackError,
    backgroundColor: Palette.feedbackErrorSurface,
  },
  deleteText: {
    color: Palette.feedbackErrorText,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 22,
    backgroundColor: Palette.scrim,
  },
  modalCard: {
    gap: 16,
    borderRadius: 26,
    backgroundColor: Palette.canvas,
    padding: 22,
  },
  modalTitle: {
    color: Palette.textPrimary,
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '800',
  },
  modalBody: {
    color: Palette.textSecondary,
    lineHeight: 20,
  },
});
