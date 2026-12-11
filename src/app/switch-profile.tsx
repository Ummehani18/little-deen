import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AvatarBadge } from '@/components/design/avatar-selector';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { SecondaryButton } from '@/components/design/secondary-button';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';
import { getSelectedProfile } from '@/types/journey';

export default function ChildProfileSwitcher() {
  const { journey, selectProfile, signOut } = useJourney();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const currentProfile = getSelectedProfile(journey);
  const isDemoSession = journey.session?.mode === 'demo';

  async function handleSelect(id: string) {
    setError('');
    try {
      await selectProfile(id);
      router.replace('/home' as Href);
    } catch (selectionError) {
      setError(
        selectionError instanceof Error
          ? selectionError.message
          : 'This learning profile could not be opened.',
      );
    }
  }

  async function handleSignOut() {
    setBusy(true);
    setError('');
    try {
      await signOut();
      router.replace('/' as Href);
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : 'The parent session could not be ended.',
      );
      setBusy(false);
    }
  }

  return (
    <DecorativeBackground>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <SecondaryButton onPress={() => router.replace('/home' as Href)}>
            Back to learning
          </SecondaryButton>
          <SectionHeader
            eyebrow="CHILD SPACE"
            title="Choose a learning profile"
            description="This screen only switches between child spaces. It does not include parent profile controls."
          />
          <View style={styles.profileList}>
            {journey.profiles.map((profile) => {
              const selected = currentProfile?.id === profile.id;
              return (
                <Pressable
                  key={profile.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch to ${profile.displayName}, age ${profile.age} profile`}
                  accessibilityState={{ selected }}
                  onPress={() => void handleSelect(profile.id)}
                  style={({ pressed }) => [
                    styles.profileCard,
                    selected && styles.profileCardSelected,
                    pressed && styles.pressed,
                  ]}>
                  <AvatarBadge avatar={profile.avatarId} size={56} />
                  <View style={styles.profileCopy}>
                    <ThemedText style={styles.profileName}>{profile.displayName}</ThemedText>
                    <ThemedText type="small" style={styles.profileAge}>
                      Age {profile.age}
                    </ThemedText>
                  </View>
                  <ThemedText type="smallBold" style={styles.profileStatus}>
                    {selected ? 'Current' : 'Switch'}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          {error ? (
            <ThemedText accessibilityRole="alert" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}
          <ThemedText type="small" style={styles.demoNote}>
            {isDemoSession
              ? 'This is local demo mode. It cannot verify that a parent is using the device.'
              : 'Family profiles stay on this device and are not synced to another device.'}
          </ThemedText>
          <SecondaryButton disabled={busy} onPress={() => void handleSignOut()}>
            {isDemoSession ? 'End demo child session' : 'Sign out of parent account'}
          </SecondaryButton>
        </View>
      </ScrollView>
    </DecorativeBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 26,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    gap: 20,
  },
  profileList: {
    gap: 12,
  },
  profileCard: {
    minHeight: 86,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: Palette.border,
    borderRadius: 22,
    backgroundColor: Palette.surface,
    padding: 12,
  },
  profileCardSelected: {
    borderColor: Palette.brandPrimary,
  },
  profileCopy: {
    flex: 1,
  },
  profileName: {
    color: Palette.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  profileAge: {
    color: Palette.textSecondary,
  },
  profileStatus: {
    color: Palette.brandPrimary,
    fontSize: 12,
  },
  error: {
    color: Palette.feedbackErrorText,
  },
  demoNote: {
    color: Palette.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
