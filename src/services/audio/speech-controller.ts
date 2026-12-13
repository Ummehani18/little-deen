import {
  missingVoiceMessage,
  pickVoice,
  voiceLanguageFor,
  type SpeechLanguage,
  type VoiceInfo,
} from './voice-selection.ts';

/**
 * One text-to-speech session for the whole app.
 *
 * - Only one utterance plays at a time. Starting a new one stops the current one first.
 * - Starting speech stops any recording that is playing, through `stopOtherAudio`.
 * - Taps that arrive while a request is still starting are ignored, so rapid taps cannot queue
 *   several utterances.
 * - Late callbacks from an utterance that was already replaced or stopped are ignored.
 *
 * The device engine is injected, which keeps this file free of native code and testable.
 */

export type SpeechEngine = {
  speak(
    text: string,
    options: {
      voice: string;
      language: string;
      onDone: () => void;
      onStopped: () => void;
      onError: (error: Error) => void;
    },
  ): void;
  stop(): void;
  getVoices(): Promise<VoiceInfo[]>;
  /** Only where the platform pauses reliably (iOS). Otherwise leave these out. */
  pause?(): void;
  resume?(): void;
};

export type SpeakOutcome = 'done' | 'stopped' | 'unavailable' | 'error' | 'ignored';
export type SpeakResult = { outcome: SpeakOutcome; message?: string };

export type SpeechStatus = 'idle' | 'starting' | 'speaking' | 'paused';
export type SpeechState = {
  status: SpeechStatus;
  /** Which control started the current utterance. */
  owner: string | null;
  /** The last problem, for the control that caused it. */
  message: string | null;
  messageOwner: string | null;
};

export type LanguageAvailability =
  | { available: true; voice: VoiceInfo }
  | { available: false; reason: string };

export type SpeechControllerOptions = {
  /** Returns the engine, or null when text to speech is not part of this build. */
  getEngine: () => SpeechEngine | null;
  /** Stops recordings (Quran recitation, Azkar audio) before speech starts. */
  stopOtherAudio?: () => void;
  /** Shown when there is no engine at all. */
  unavailableReason: string;
  /** How long to wait for the device to report its voices. Web browsers may never report. */
  voiceTimeoutMs?: number;
  /** Locales to prefer within a language, for example the device locale. Never crosses languages. */
  preferredLocales?: () => readonly string[];
  /** The voice the parent chose for a language, if any. Ignored when it is not installed. */
  preferredVoice?: (language: 'ar' | 'en') => string | undefined;
};

export type SpeakOptions = {
  /** Use this installed voice for this one request, for example to try a voice in settings. */
  voiceIdentifier?: string;
};

export type SpeechController = ReturnType<typeof createSpeechController>;

const IDLE: SpeechState = { status: 'idle', owner: null, message: null, messageOwner: null };

export function createSpeechController({
  getEngine,
  stopOtherAudio,
  unavailableReason,
  voiceTimeoutMs = 2500,
  preferredLocales = () => [],
  preferredVoice = () => undefined,
}: SpeechControllerOptions) {
  let state: SpeechState = IDLE;
  let generation = 0;
  let pending: { generation: number; resolve: (result: SpeakResult) => void } | null = null;
  let cachedVoices: VoiceInfo[] | null = null;
  const listeners = new Set<(next: SpeechState) => void>();

  function setState(next: SpeechState) {
    state = next;
    for (const listener of listeners) listener(state);
  }

  function settle(forGeneration: number, result: SpeakResult, owner: string | null) {
    if (!pending || pending.generation !== forGeneration) return;
    const { resolve } = pending;
    pending = null;
    setState({
      status: 'idle',
      owner: null,
      message: result.outcome === 'error' ? (result.message ?? null) : null,
      messageOwner: result.outcome === 'error' ? owner : null,
    });
    resolve(result);
  }

  async function getAvailableVoices(): Promise<VoiceInfo[]> {
    if (cachedVoices) return cachedVoices;
    const engine = getEngine();
    if (!engine) return [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const voices = await Promise.race([
        engine.getVoices(),
        new Promise<VoiceInfo[]>((resolve) => {
          timer = setTimeout(() => resolve([]), voiceTimeoutMs);
        }),
      ]);
      const list = Array.isArray(voices) ? voices : [];
      // Some devices report their voices late, so an empty answer is not remembered.
      if (list.length > 0) cachedVoices = list;
      return list;
    } catch {
      return [];
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function checkLanguageAvailability(
    language: SpeechLanguage,
    voiceIdentifier?: string,
  ): Promise<LanguageAvailability> {
    if (!getEngine()) return { available: false, reason: unavailableReason };
    const voice = pickVoice(await getAvailableVoices(), language, {
      preferredLocales: preferredLocales(),
      preferredIdentifier: voiceIdentifier ?? preferredVoice(voiceLanguageFor(language)),
    });
    return voice ? { available: true, voice } : { available: false, reason: missingVoiceMessage(language) };
  }

  /** Stops speech. Safe to call at any time. */
  function stop(): void {
    generation += 1;
    const wasActive = state.status !== 'idle';
    if (pending) {
      const { resolve } = pending;
      pending = null;
      resolve({ outcome: 'stopped' });
    }
    if (wasActive) {
      try {
        getEngine()?.stop();
      } catch {
        // The engine may already have finished.
      }
      setState(IDLE);
    }
  }

  /** True where speech can be paused and resumed reliably. Elsewhere a tap stops instead. */
  function canPause(): boolean {
    const engine = getEngine();
    return Boolean(engine?.pause && engine?.resume);
  }

  /** Pauses the current utterance. Returns false (and does nothing) where pausing is not supported. */
  function pause(): boolean {
    const engine = getEngine();
    if (state.status !== 'speaking' || !engine?.pause || !engine.resume) return false;
    try {
      engine.pause();
    } catch {
      return false;
    }
    setState({ ...state, status: 'paused' });
    return true;
  }

  function resume(): boolean {
    const engine = getEngine();
    if (state.status !== 'paused' || !engine?.resume) return false;
    try {
      engine.resume();
    } catch {
      return false;
    }
    setState({ ...state, status: 'speaking' });
    return true;
  }

  async function speak(
    text: string,
    language: SpeechLanguage,
    owner = 'default',
    { voiceIdentifier }: SpeakOptions = {},
  ): Promise<SpeakResult> {
    const trimmed = text.trim();
    if (trimmed.length === 0) return { outcome: 'ignored' };
    // A request is still looking for a voice. Ignore extra taps instead of queueing them.
    if (state.status === 'starting') return { outcome: 'ignored' };

    stop();
    stopOtherAudio?.();
    const myGeneration = generation;
    setState({ status: 'starting', owner, message: null, messageOwner: null });

    const availability = await checkLanguageAvailability(language, voiceIdentifier);
    if (myGeneration !== generation) return { outcome: 'stopped' };
    if (!availability.available) {
      setState({ status: 'idle', owner: null, message: availability.reason, messageOwner: owner });
      return { outcome: 'unavailable', message: availability.reason };
    }

    const engine = getEngine();
    if (!engine) {
      setState({ status: 'idle', owner: null, message: unavailableReason, messageOwner: owner });
      return { outcome: 'unavailable', message: unavailableReason };
    }

    return new Promise<SpeakResult>((resolve) => {
      pending = { generation: myGeneration, resolve };
      setState({ status: 'speaking', owner, message: null, messageOwner: null });
      try {
        engine.speak(trimmed, {
          voice: availability.voice.identifier,
          language: availability.voice.language,
          onDone: () => settle(myGeneration, { outcome: 'done' }, owner),
          onStopped: () => settle(myGeneration, { outcome: 'stopped' }, owner),
          onError: () =>
            settle(myGeneration, { outcome: 'error', message: 'The text could not be read aloud. Please try again.' }, owner),
        });
      } catch {
        settle(myGeneration, { outcome: 'error', message: 'The text could not be read aloud. Please try again.' }, owner);
      }
    });
  }

  return {
    speak,
    stop,
    pause,
    resume,
    canPause,
    getAvailableVoices,
    checkLanguageAvailability,
    getState: (): SpeechState => state,
    subscribe(listener: (next: SpeechState) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Forget the voice list, for example after the app returns from the device settings. */
    refreshVoices(): void {
      cachedVoices = null;
    },
  };
}
