import type { AzkarCategoryId, AzkarItem } from '@/content/azkar';
import type { QuranContentServices } from '@/services/quran/content-services';
import type { SpeechRecognizer } from '@/services/speech/speech-recognition';

/**
 * Test-only content hooks. They let the automated web test feed obviously fake Azkar and Quran
 * placeholders into the real screens, so counting and ayah practice can be exercised without any
 * real Quran or Azkar text being invented.
 *
 * The hooks are OFF unless BOTH of these are true:
 *  - the app is a development bundle (`__DEV__`), and
 *  - the bundle was started with EXPO_PUBLIC_ENABLE_TEST_HOOKS=1, which only the smoke test does.
 *
 * Because Expo inlines EXPO_PUBLIC_* values at bundle time, a normal dev run and every production
 * build see `false` here, so the fixture code can never be reached, and nothing a person or a web
 * page sets on `globalThis` is read.
 */
export type TestHooks = {
  /** Pretend audio playback and the Listen recordings exist. */
  audio?: boolean;
  /** How long a stand-in recording lasts, in milliseconds. */
  audioMs?: number;
  azkar?: Partial<Record<AzkarCategoryId, readonly AzkarItem[]>>;
  quran?: QuranContentServices;
  /** A stand-in speech recogniser that the test drives with scripted results. */
  recognizer?: SpeechRecognizer;
};

const ENABLED = __DEV__ && process.env.EXPO_PUBLIC_ENABLE_TEST_HOOKS === '1';

export function getTestHooks(): TestHooks | undefined {
  if (!ENABLED) return undefined;
  return (globalThis as { __LITTLE_DEEN_TEST__?: TestHooks }).__LITTLE_DEEN_TEST__;
}

/** True only while the test hooks are supplying fake content. Screens use it to label that content. */
export function testContentActive(): boolean {
  const hooks = getTestHooks();
  return Boolean(hooks && (hooks.azkar || hooks.quran || hooks.audio));
}
