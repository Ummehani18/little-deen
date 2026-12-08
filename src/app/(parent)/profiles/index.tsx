import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ChildProfileCard } from '@/components/design/child-profile-card';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';

export default function ProfilesScreen() {
  const { journey, selectProfile, signOut } = useJourney();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  async function handleSelect(id: string) {
    setBusyId(id);
    setError('');
    try {
      await selectProfile(id);
      router.replace('/home' as Href);
    } catch (selectionError) {
      setError(selectionError instanceof Error ? selectionError.message : 'Profile not selected.');
      setBusyId(null);
    }
  }

  async function handleSignOut() {
    setError('');
    try {
      await signOut();
      router.replace('/' as Href);
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Could not end demo mode.');
    }
  }

  return (
    <DecorativeBackground>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <View style={styles.sessionBadge}>
            <ThemedText type="smallBold" style={styles.sessionText}>
              Demo parent mode · saved on this device
            </ThemedText>
          </View>
          <SectionHeader
            eyebrow="PARENT SPACE"
            title="Choose a learning profile"
            description="Add a profile for each child. Their learning spaces stay separate from parent settings."
          />

          {journey.profiles.length > 0 ? (
            <View style={styles.profileList}>
              {journey.profiles.map((profile) => (
                <View key={profile.id} style={styles.profileItem}>
                  <ChildProfileCard
                    name={profile.displayName}
                    age={profile.age}
                    avatar={profile.avatarId}
                    selected={journey.selectedProfileId === profile.id}
                    onSelect={() => void handleSelect(profile.id)}
                    onEdit={() => router.push(`/profiles/${profile.id}` as Href)}
                  />
                  {busyId === profile.id ? (
                    <ThemedText type="small" style={styles.busyText}>
                      Opening {profile.displayName}’s learning space…
                    </ThemedText>
                  ) : null}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyPanel}>
              <ThemedText style={styles.emptyTitle}>No child profiles yet</ThemedText>
              <ThemedText type="small" style={styles.emptyBody}>
                Create a profile to open a child’s learning space.
              </ThemedText>
            </View>
          )}

          {error ? (
            <ThemedText accessibilityRole="alert" style={styles.error}>
              {error}
            </ThemedText>
          ) : null}

          <PrimaryButton onPress={() => router.push('/profiles/new' as Href)}>
            Add a child profile
          </PrimaryButton>

          <SecondaryButton onPress={() => void handleSignOut()}>
            End demo parent session
          </SecondaryButton>
          <ThemedText type="small" style={styles.privacyNote}>
            Demo profiles are stored locally. They are not a real account and are not backed up.
          </ThemedText>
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
  sessionBadge: {
    alignSelf: 'flex-start',
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#E8F4E9',
  },
  sessionText: {
    color: '#3E7558',
    fontSize: 11,
  },
  profileList: {
    gap: 12,
  },
  profileItem: {
    gap: 4,
  },
  busyText: {
    color: Palette.garden,
    paddingLeft: 12,
  },
  emptyPanel: {
    minHeight: 116,
    gap: 8,
    justifyContent: 'center',
    borderRadius: 22,
    padding: 18,
    backgroundColor: Palette.white,
  },
  emptyTitle: {
    color: Palette.plum,
    fontSize: 17,
    fontWeight: '800',
  },
  emptyBody: {
    color: Palette.muted,
    lineHeight: 19,
  },
  error: {
    color: '#9D3E40',
  },
  privacyNote: {
    color: Palette.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
});
