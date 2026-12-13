import { requireOptionalNativeModule } from 'expo';
import { AppState, Platform } from 'react-native';

import { getTestHooks } from '@/testing/test-hooks';

import { createOptionalModule } from './native-module-loader.ts';
import { createSpeechController, type SpeakOptions, type SpeakResult, type SpeechEngine } from './speech-controller.ts';
import type { SpeechLanguage, VoiceInfo } from './voice-selection.ts';
import { getPreferredVoice, loadVoicePreferences } from './voice-preferences';

/**
 * All sound in Little Deen goes through this file, so only one thing plays at a time.
 *
 * Two kinds of sound:
 *  1. Recordings (`expo-audio`): pronunciations, Azkar audio and Quran recitation. Only recordings
 *     that were supplied and checked are played. Nothing here generates a recitation.
 *  2. Device text to speech (`expo-speech`): reads Learn text, Azkar text and the English Surah
 *     translation aloud when the child asks. It is never used for Quranic Arabic.
 *
 * Starting either kind stops the other. `stopAudio()` stops both, and screens call it when they
 * close.
 *
 * Both packages contain native code. An installed app that was built before a package was
 * added does not contain that native code, and requiring the package then makes Metro report
 * a fatal "Cannot find native module" error (the red screen), even inside try/catch. So each
 * package is loaded only after `requireOptionalNativeModule` confirms its native module is in
 * the app, and the answer is remembered: a missing module is never retried. The screens then
 * show a friendly "needs the new app build" message and everything else keeps working.
 *
 * Status by platform:
 *  - Web: both packages run in the browser. The automated web test used a stand-in browser
 *    speech engine and a stand-in recording, so no real sound has been checked by a person.
 *  - Android and iOS: NOT verified. Both need a development build that includes the packages,
 *    and nobody has played sound on a device yet. See `NATIVE_AUDIO_NOTE`.
 */
export type AudioSource = number | { uri: string };
export type AudioSupport = { available: true } | { available: false; reason: string };
/** How a recording ended: it played to the end, or something stopped it (speech, Pause, leaving). */
export type PlaybackEnd = 'finished' | 'stopped';
export type { SpeakOptions, SpeakResult, SpeechLanguage, VoiceInfo };

type PlayerStatus = {
  didJustFinish?: boolean;
  error?: string | null;
  isLoaded?: boolean;
  playing?: boolean;
  currentTime?: number;
};
type AudioPlayerLike = {
  play: () => void;
  pause: () => void;
  remove: () => void;
  addListener: (event: string, listener: (status: PlayerStatus) => void) => { remove: () => void };
};

type ExpoAudioModule = {
  createAudioPlayer: (source: AudioSource) => AudioPlayerLike;
};

export const NATIVE_AUDIO_NOTE = 'Sound needs the latest version of the Little Deen app.';

export const NATIVE_SPEECH_NOTE = 'Reading aloud needs the latest version of the Little Deen app.';

/** A recording that has not started after this long is treated as failed (for example no network). */
const START_TIMEOUT_MS = 20_000;
/** A recording that stops moving forward for this long while not paused has stalled (network lost). */
const STALL_TIMEOUT_MS = 20_000;

const isWeb = Platform.OS === 'web';

function nativeModulePresent(name: string): boolean {
  return requireOptionalNativeModule(name) != null;
}

// ---------------------------------------------------------------------------------------------
// Recordings
// ---------------------------------------------------------------------------------------------

const audioPackage = createOptionalModule<ExpoAudioModule>({
  isWeb,
  hasNativeModule: () => nativeModulePresent('ExpoAudio'),
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  load: () => require('expo-audio') as ExpoAudioModule,
  isUsable: (module) => typeof module?.createAudioPlayer === 'function',
});

/** Whether recordings can be played in this build, and if not, why not. */
export function getAudioSupport(): AudioSupport {
  if (getTestHooks()?.audio) return { available: true };
  if (audioPackage.get()) return { available: true };
  return {
    available: false,
    reason: isWeb ? 'Audio playback could not start in this browser.' : NATIVE_AUDIO_NOTE,
  };
}

let current: AudioPlayerLike | null = null;
let currentListener: { remove: () => void } | null = null;
let finishCurrent: ((end: PlaybackEnd) => void) | null = null;
let startTimer: ReturnType<typeof setTimeout> | null = null;
let stallTimer: ReturnType<typeof setInterval> | null = null;
let paused = false;
/** Test stand-in only: pausing clears its timer, resuming starts it again. */
let fakeResume: (() => void) | null = null;
let fakePause: (() => void) | null = null;

/** Stops the recording only. Used before speech starts. */
function stopRecording(end: PlaybackEnd = 'stopped'): void {
  currentListener?.remove();
  currentListener = null;
  if (startTimer) clearTimeout(startTimer);
  startTimer = null;
  if (stallTimer) clearInterval(stallTimer);
  stallTimer = null;
  paused = false;
  fakePause = null;
  fakeResume = null;
  try {
    current?.pause();
    current?.remove();
  } catch {
    // The player may already be gone.
  }
  current = null;
  const finish = finishCurrent;
  finishCurrent = null;
  finish?.(end);
}

/**
 * Plays a recording and resolves with how it ended. Stops speech first. Callers that repeat a
 * recording must stop repeating on 'stopped', or a repeat would cut off speech that just began.
 */
export function playAudio(source: AudioSource): Promise<PlaybackEnd> {
  speechController.stop();
  stopRecording();
  const hooks = getTestHooks();
  if (hooks?.audio) {
    // A stand-in recording for the automated test. It can be paused and stopped like a real one.
    const source_ = typeof source === 'object' ? source.uri : String(source);
    (globalThis as { __ldAudioLog?: string[] }).__ldAudioLog?.push(source_);
    return new Promise<PlaybackEnd>((resolve, reject) => {
      if (source_.includes('fail')) {
        reject(new Error('The recording could not be played.'));
        return;
      }
      let timer: ReturnType<typeof setTimeout> | null = null;
      const start = () => {
        timer = setTimeout(() => stopRecording('finished'), hooks.audioMs ?? 30);
      };
      fakePause = () => {
        if (timer) clearTimeout(timer);
        timer = null;
      };
      fakeResume = start;
      start();
      finishCurrent = (end) => {
        if (timer) clearTimeout(timer);
        resolve(end);
      };
    });
  }

  const module = audioPackage.get();
  if (!module) return Promise.reject(new Error('Audio playback is not available in this build.'));

  return new Promise<PlaybackEnd>((resolve, reject) => {
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      finishCurrent = null;
      stopRecording();
      reject(error instanceof Error ? error : new Error('The recording could not be played.'));
    };
    try {
      const player = module.createAudioPlayer(source);
      current = player;
      finishCurrent = (end) => {
        if (settled) return;
        settled = true;
        resolve(end);
      };
      let lastTime = -1;
      let lastProgressAt = Date.now();
      currentListener = player.addListener('playbackStatusUpdate', (status) => {
        if (status.error) {
          fail(new Error('The recording could not be played.'));
          return;
        }
        if (status.playing || status.isLoaded) {
          if (startTimer) clearTimeout(startTimer);
          startTimer = null;
        }
        if (typeof status.currentTime === 'number' && status.currentTime !== lastTime) {
          lastTime = status.currentTime;
          lastProgressAt = Date.now();
        }
        if (status.didJustFinish) stopRecording('finished');
      });
      // A file that never loads (no network, missing file) must not look like it is playing.
      startTimer = setTimeout(() => fail(new Error('The recording did not start.')), START_TIMEOUT_MS);
      // Nor may one that stops loading half way: without progress while not paused, it has stalled.
      stallTimer = setInterval(() => {
        if (paused) {
          lastProgressAt = Date.now();
          return;
        }
        if (Date.now() - lastProgressAt > STALL_TIMEOUT_MS) fail(new Error('The recording stopped loading.'));
      }, 2_000);
      player.play();
    } catch (error) {
      fail(error);
    }
  });
}

/** Pauses the current recording. Returns false when nothing is playing. */
export function pauseRecording(): boolean {
  if (paused) return true;
  if (fakePause) {
    fakePause();
    paused = true;
    return true;
  }
  if (!current) return false;
  try {
    current.pause();
    paused = true;
    return true;
  } catch {
    return false;
  }
}

/** Resumes a paused recording. Returns false when there is nothing to resume. */
export function resumeRecording(): boolean {
  if (!paused) return false;
  if (fakeResume) {
    fakeResume();
    paused = false;
    return true;
  }
  if (!current) return false;
  try {
    current.play();
    paused = false;
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// Text to speech
// ---------------------------------------------------------------------------------------------

type ExpoSpeechModule = {
  speak: (
    text: string,
    options: {
      voice?: string;
      language?: string;
      onDone?: () => void;
      onStopped?: () => void;
      onError?: (error: Error) => void;
    },
  ) => void;
  stop: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  getAvailableVoicesAsync: () => Promise<{ identifier: string; language: string; name: string; quality?: string }[]>;
};

const speechPackage = createOptionalModule<ExpoSpeechModule>({
  isWeb,
  hasNativeModule: () => nativeModulePresent('ExpoSpeech'),
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  load: () => require('expo-speech') as ExpoSpeechModule,
  isUsable: (module) => typeof module?.speak === 'function',
});

/**
 * Pausing is offered only where it is reliable: iOS. Android has no pause in expo-speech, and
 * browsers' speech pause is unreliable, so there a tap while speaking stops instead.
 */
const PAUSE_SUPPORTED = Platform.OS === 'ios';

function getSpeechEngine(): SpeechEngine | null {
  const module = speechPackage.get();
  if (!module) return null;
  const engine: SpeechEngine = {
    // The chosen voice and its language are passed on every request.
    speak: (text, options) => module.speak(text, options),
    stop: () => {
      void module.stop().catch(() => undefined);
    },
    getVoices: async () =>
      (await module.getAvailableVoicesAsync()).map((voice) => ({
        identifier: voice.identifier,
        language: voice.language,
        name: voice.name,
        quality: voice.quality,
      })),
  };
  if (PAUSE_SUPPORTED) {
    engine.pause = () => void module.pause().catch(() => undefined);
    engine.resume = () => void module.resume().catch(() => undefined);
  }
  return engine;
}

/** The device locale, used only to choose between voices of the same language. */
function deviceLocales(): string[] {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale;
    return locale ? [locale] : [];
  } catch {
    return [];
  }
}

/** The single speech session. Screens use the helpers below or `useSpeechState`. */
export const speechController = createSpeechController({
  getEngine: getSpeechEngine,
  preferredLocales: deviceLocales,
  preferredVoice: getPreferredVoice,
  stopOtherAudio: stopRecording,
  unavailableReason: isWeb ? 'Reading aloud is not supported in this browser.' : NATIVE_SPEECH_NOTE,
});

void loadVoicePreferences();

// Voices can be installed or removed in the device settings while the app is in the
// background, so the list is read again when the app comes back.
AppState.addEventListener('change', (next) => {
  if (next === 'active') speechController.refreshVoices();
});

/**
 * Reads text aloud with a matching device voice. It stops anything already playing. It resolves
 * with `unavailable` (and a message) when no voice for that language is installed. It never
 * switches to a voice in another language.
 */
export function speak(text: string, language: SpeechLanguage, owner?: string, options?: SpeakOptions): Promise<SpeakResult> {
  return speechController.speak(text, language, owner, options);
}

/** The voices the device reports right now. */
export function getAvailableVoices(): Promise<VoiceInfo[]> {
  return speechController.getAvailableVoices();
}

/** Whether a voice for this language is installed. */
export function checkLanguageAvailability(language: SpeechLanguage) {
  return speechController.checkLanguageAvailability(language);
}

/** Whether reading aloud is part of this app build at all. */
export function isSpeechInBuild(): boolean {
  return speechPackage.get() !== null;
}

/** Stops speech and any recording. Screens call this when they close. */
export function stopAudio(): void {
  speechController.stop();
  stopRecording();
}

/** The same as `stopAudio`: one call ends the single audio session. */
export const stop = stopAudio;
