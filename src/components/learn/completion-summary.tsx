import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { SpeechControls } from '@/components/audio/speech-controls';
import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

const DATES_IMAGE = require('../../assets/images/learn/objects/dates.webp');

type CompletionSummaryProps = {
  activityName: string;
  image: ImageSourcePropType;
  /** What the child learned. */
  learned: string;
  /** The correct answer or the finished sequence. */
  answerTitle: string;
  answer: ReactNode;
  explanation?: string;
  /** Dates earned now. 0 when the activity was replayed. */
  datesEarned: number;
  message?: string;
  doneLabel: string;
  onDone: () => void;
  replayLabel?: string;
  onReplay?: () => void;
  /** Colour of the main button. Quran Learning uses `brand` (bark brown). */
  tone?: 'action' | 'brand';
  testID?: string;
};

/** The same ending for every activity: what was learned, the answer and the Dates earned. */
export function CompletionSummary({
  activityName,
  image,
  learned,
  answerTitle,
  answer,
  explanation,
  datesEarned,
  message = 'Well done! Every little step helps you grow.',
  doneLabel,
  onDone,
  replayLabel,
  onReplay,
  tone = 'action',
  testID,
}: CompletionSummaryProps) {
  return (
    <View style={styles.card} testID={testID}>
      <Image source={image} resizeMode="contain" fadeDuration={0} style={styles.image} />
      <ThemedText style={styles.kicker}>{activityName.toUpperCase()} COMPLETE</ThemedText>
      <ThemedText style={styles.message}>{message}</ThemedText>

      <View style={styles.datesRow} testID="completion-dates">
        <Image source={DATES_IMAGE} resizeMode="contain" fadeDuration={0} style={styles.datesImage} />
        <ThemedText style={styles.datesText}>
          {datesEarned > 0 ? `+${datesEarned} Dates earned` : 'No new Dates. You earned these before.'}
        </ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText style={styles.sectionTitle}>What you learned</ThemedText>
        <ThemedText type="small" style={styles.body}>
          {learned}
        </ThemedText>
        <SpeechControls
          text={[message, learned, explanation].filter(Boolean).join(' ')}
          language="en"
          label="what you learned"
          testID="tts-summary"
        />
      </View>

      <View style={styles.section}>
        <ThemedText style={styles.sectionTitle}>{answerTitle}</ThemedText>
        {answer}
      </View>

      {explanation ? (
        <ThemedText type="small" style={styles.explanation}>
          {explanation}
        </ThemedText>
      ) : null}

      <View style={styles.actions}>
        <PrimaryButton onPress={onDone} tone={tone}>
          {doneLabel}
        </PrimaryButton>
        {onReplay && replayLabel ? (
          <SecondaryButton onPress={onReplay}>{replayLabel}</SecondaryButton>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    padding: 20,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  image: {
    alignSelf: 'center',
    width: 120,
    height: 120,
  },
  kicker: {
    textAlign: 'center',
    color: Palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  message: {
    textAlign: 'center',
    color: Palette.textPrimary,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: 'center',
    borderRadius: 18,
    backgroundColor: Palette.surfaceMint,
  },
  datesImage: { width: 32, height: 32 },
  datesText: {
    color: Palette.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  section: { gap: 6 },
  sectionTitle: {
    color: Palette.brandPrimary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  body: { color: Palette.textPrimary, lineHeight: 21 },
  explanation: { color: Palette.textSecondary, lineHeight: 20 },
  actions: { gap: 10, marginTop: 4 },
});
