import { router, type Href } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InstructionsButton } from '@/components/audio/speech-controls';
import { BackButton } from '@/components/design/back-button';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';

type ScreenShellProps = PropsWithChildren<{
  title: string;
  eyebrow?: string;
  description?: string;
  /** Where the back arrow goes if there is no screen to go back to. Omit for tab screens. */
  backHref?: Href;
  /** Extra space at the bottom so the tab bar never covers content. */
  withTabBar?: boolean;
  /** Shown at the right of the header, for example a Dates counter. */
  trailing?: ReactNode;
  /**
   * `sprout` uses the same Sprout Land green as the child Home screen. The child tab screens
   * (Achievements, Parent Dashboard) and Surah Learning use it.
   */
  background?: 'default' | 'sprout';
  /** Shown fixed below the scrolling body, for example a small audio player. */
  footer?: ReactNode;
  /** Adds the single stateful Instructions button, which reads the description only. */
  speakDescription?: boolean;
  testID?: string;
}>;

/** Goes back one screen, or to `fallback` when the screen was opened directly. */
export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

/** The shared frame for child screens: background, back arrow, title and a scrolling body. */
export function ScreenShell({
  title,
  eyebrow,
  description,
  backHref,
  withTabBar = false,
  trailing,
  background = 'default',
  speakDescription = false,
  testID,
  footer,
  children,
}: ScreenShellProps) {
  return (
    <DecorativeBackground variant={background === 'sprout' ? 'sprout' : 'child'} showSun={false}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: withTabBar ? 112 : 36 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.page} testID={testID}>
            <View style={styles.headerRow}>
              {backHref ? (
                <BackButton accessibilityLabel="Back" onPress={() => goBack(backHref)} />
              ) : null}
              <View style={styles.headerCopy}>
                {eyebrow ? <ThemedText style={styles.eyebrow}>{eyebrow}</ThemedText> : null}
                <ThemedText accessibilityRole="header" style={styles.title}>
                  {title}
                </ThemedText>
              </View>
              {trailing}
            </View>
            {description ? (
              <ThemedText type="small" style={styles.description}>
                {description}
              </ThemedText>
            ) : null}
            {description && speakDescription ? (
              <InstructionsButton text={description} testID="tts-instructions" />
            ) : null}
            {children}
          </View>
        </ScrollView>
        {footer}
      </SafeAreaView>
    </DecorativeBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scroll: { flex: 1, width: '100%' },
  content: {
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  page: {
    width: '100%',
    maxWidth: 720,
    gap: 16,
  },
  headerRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
  },
  eyebrow: {
    color: Palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: Palette.textPrimary,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '900',
  },
  description: {
    color: Palette.textSecondary,
    lineHeight: 20,
  },
});
