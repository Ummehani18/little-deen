import { getTestHooks } from '@/testing/test-hooks';

import type { RecognitionResult } from './recitation-counter.ts';

/**
 * Voice recitation boundary.
 *
 * Counting a recitation by voice needs a speech recogniser that supports Arabic on the device.
 * This project has no recognition engine installed, so voice counting is reported as
 * unavailable and the screens fall back to counting by tap, which they label as not checked by
 * voice. Nothing here records or stores audio, and nothing claims to check Tajweed.
 *
 * The recogniser only reports what it heard. Whether a result counts is decided by
 * `recitation-counter.ts`: only a final, confident result that contains the whole expected
 * phrase, once per utterance, never silence, partial results or repeats.
 *
 * To add an engine later, implement `SpeechRecognizer` and return it from
 * `getSpeechRecognizer()`. An engine must:
 *  - ask for microphone (and, on iOS, speech recognition) permission only when the child taps
 *    "Start listening", and handle a refusal,
 *  - keep a microphone-active indicator visible while it listens,
 *  - give every result a unique id and mark partial results as not final,
 *  - report confidence when the platform provides it,
 *  - keep no recordings.
 * A candidate is the `expo-speech-recognition` package (a native module with a config plugin
 * and permissions). It has not been added: whether it recognises children's Arabic Dhikr well
 * enough has to be tested on real devices first.
 */
export type { RecognitionResult };

export type SpeechSupport = { available: true } | { available: false; reason: string };

export type RecognizerCallbacks = {
  language: string;
  onResult: (result: RecognitionResult) => void;
  onError: (message: string) => void;
  /** Listening stopped (silence timeout, stop() or the system). */
  onEnd: () => void;
};

export interface SpeechRecognizer {
  /** BCP 47 tags the engine can recognise on this device, for example `ar-SA`. */
  readonly languages: readonly string[];
  start(callbacks: RecognizerCallbacks): Promise<void>;
  stop(): void;
}

const UNAVAILABLE =
  'Voice counting is not available in this version. Arabic speech recognition has not been added or tested yet. You can count by tapping instead.';

/** The recogniser, or null. Only the automated test bundle can supply a stand-in. */
export function getSpeechRecognizer(): SpeechRecognizer | null {
  return getTestHooks()?.recognizer ?? null;
}

/** Whether voice counting can be offered for this language, and if not, why not. */
export function getSpeechSupport(language = 'ar'): SpeechSupport {
  const recognizer = getSpeechRecognizer();
  if (!recognizer) return { available: false, reason: UNAVAILABLE };
  const supported = recognizer.languages.some((tag) => tag.toLowerCase().split(/[-_]/)[0] === language.toLowerCase());
  return supported
    ? { available: true }
    : { available: false, reason: 'Speech recognition for this language is not available on this device. You can count by tapping instead.' };
}
