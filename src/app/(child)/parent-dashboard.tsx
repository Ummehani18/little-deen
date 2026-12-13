import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { DailyReport } from '@/components/parent/daily-report';
import { FamilyIllustration } from '@/components/parent/family-illustration';
import { ParentGate } from '@/components/parent/parent-gate';
import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { VoiceSettingsSheet } from '@/components/settings/voice-settings-sheet';
import { ScreenShell } from '@/components/screen/screen-shell';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';
import { useProgress } from '@/providers/progress-provider';
import { authService } from '@/services/auth-service';
import { ownerKeyFor } from '@/services/owner-key';
import { addDays, fromDateKey, toDateKey } from '@/services/progress/date-keys';
import { getSelectedProfile } from '@/types/journey';

export default function ParentDashboardScreen() {
  const { journey } = useJourney();
  const { progress, status } = useProgress();
  const ownerKey = ownerKeyFor(journey.session);
  const profile = getSelectedProfile(journey);
  const [unlocked, setUnlocked] = useState(false);
  const [voicesOpen, setVoicesOpen] = useState(false);
  const today = toDateKey(new Date());
  const [dateKey, setDateKey] = useState(today);

  // The dashboard locks again when the parent leaves it or the app goes to the background.
  useFocusEffect(
    useCallback(() => {
      return () => {
        setUnlocked(false);
        setVoicesOpen(false);
      };
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        setUnlocked(false);
        setVoicesOpen(false);
      }
    });
    return () => subscription.remove();
  }, []);

  const expectedParentId = journey.session?.mode === 'google' ? journey.session.parentId : null;
  const verifyParentForReset = useCallback(async () => {
    if (!expectedParentId) throw new Error('There is no parent account to confirm.');
    const identity = await authService.signInWithGoogle();
    if (identity.parentId !== expectedParentId) {
      throw new Error('That is a different Google account. The PIN was not changed.');
    }
  }, [expectedParentId]);

  const canGoForward = dateKey < today;

  return (
    <ScreenShell
      title="Parent Dashboard"
      eyebrow="FOR PARENTS"
      description={profile ? `Learning report for ${profile.displayName}.` : undefined}
      withTabBar
      background="sprout"
      testID="parent-dashboard-page">
      <FamilyIllustration />
      {ownerKey ? (
        <ParentGate
          ownerKey={ownerKey}
          unlocked={unlocked}
          onUnlock={() => setUnlocked(true)}
          resetMethod={expectedParentId ? 'google' : 'none'}
          verifyParentForReset={expectedParentId ? verifyParentForReset : undefined}>
          <View style={styles.dateRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous day"
              onPress={() => setDateKey(addDays(dateKey, -1))}
              style={styles.dateButton}>
              <ThemedText style={styles.dateArrow}>‹</ThemedText>
            </Pressable>
            <ThemedText style={styles.dateText} testID="report-date">
              {dateKey === today
                ? 'Today'
                : fromDateKey(dateKey).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next day"
              accessibilityState={{ disabled: !canGoForward }}
              disabled={!canGoForward}
              onPress={() => setDateKey(addDays(dateKey, 1))}
              style={[styles.dateButton, !canGoForward && styles.dateButtonDisabled]}>
              <ThemedText style={styles.dateArrow}>›</ThemedText>
            </Pressable>
          </View>

          {status === 'ready' ? (
            <DailyReport progress={progress} dateKey={dateKey} today={today} />
          ) : (
            <ThemedText style={styles.muted}>Loading the report…</ThemedText>
          )}

          <View style={styles.voiceCard} testID="parent-voice-card">
            <ThemedText accessibilityRole="header" style={styles.voiceTitle}>
              Voices
            </ThemedText>
            <ThemedText type="small" style={styles.muted}>
              Choose the Quran reciter and the voice that reads words aloud.
            </ThemedText>
            <PrimaryButton tone="brand" onPress={() => setVoicesOpen(true)} testID="change-voice-button">
              Change your voice
            </PrimaryButton>
          </View>
          <VoiceSettingsSheet visible={voicesOpen} onClose={() => setVoicesOpen(false)} />
          <SecondaryButton onPress={() => setUnlocked(false)}>Lock the dashboard</SecondaryButton>
        </ParentGate>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateText: { color: Palette.textPrimary, fontSize: 16, fontWeight: '900' },
  dateButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  dateButtonDisabled: { opacity: 0.4 },
  dateArrow: { color: Palette.brandPrimary, fontSize: 24, lineHeight: 28, fontWeight: '800' },
  muted: { color: Palette.textSecondary, lineHeight: 19 },
  voiceCard: {
    gap: 10,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  voiceTitle: { color: Palette.barkBrown, fontSize: 16, fontWeight: '900' },
});
