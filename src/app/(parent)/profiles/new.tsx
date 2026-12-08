import { router, type Href } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DecorativeBackground } from '@/components/design/decorative-background';
import { ProfileEditor } from '@/components/design/profile-editor';
import { SecondaryButton } from '@/components/design/secondary-button';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';

export default function NewProfileScreen() {
  const { addProfile, journey } = useJourney();
  const isDemoSession = journey.session?.mode === 'demo';

  async function handleSave(input: Parameters<typeof addProfile>[0]) {
    await addProfile(input);
    router.replace('/profiles' as Href);
  }

  return (
    <DecorativeBackground>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <SecondaryButton onPress={() => router.replace('/profiles' as Href)}>
            Back to profiles
          </SecondaryButton>
          <SectionHeader
            eyebrow="PARENT SPACE"
            title={journey.profiles.length === 0 ? 'Create the first profile' : 'Add a child profile'}
            description="Use a display name, age, and decorative avatar. No email or phone number is needed."
          />
          <ThemedText type="small" style={styles.demoNote}>
            {isDemoSession
              ? 'This profile is stored locally in demo parent mode.'
              : 'This profile is stored on this device under the signed-in Google parent account.'}
          </ThemedText>
          <ProfileEditor saveLabel="Save child profile" onSave={handleSave} />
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
    paddingVertical: 24,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    gap: 20,
    paddingBottom: 24,
  },
  demoNote: {
    color: Palette.muted,
    paddingHorizontal: 2,
  },
});
