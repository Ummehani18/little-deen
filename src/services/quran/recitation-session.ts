/**
 * Playback of a Surah's recitation, one ayah at a time.
 *
 * - Tapping an ayah plays that ayah. Tapping the playing ayah pauses it, and tapping again resumes.
 * - When an ayah finishes, the next one starts, so the Surah can be heard in order. With repeat on,
 *   the same ayah plays again instead.
 * - Only one ayah ever plays. Every new request stops the previous one, and a slow answer for an
 *   ayah the child has already moved away from is ignored.
 * - Listening never records practice. This file knows nothing about progress or Dates.
 *
 * It has no React Native imports, so the logic tests can run it in Node.
 */
export type RecitationStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export type RecitationState = {
  status: RecitationStatus;
  /** The ayah that is loading, playing, paused or failed. Null when idle. */
  ayah: number | null;
  repeat: boolean;
  /** A short message for the child when something went wrong. */
  message: string | null;
};

export type ResolvedAudio<S> = { ok: true; source: S } | { ok: false; message: string };

export type RecitationDeps<S> = {
  /** The ayah numbers of the Surah, in order. */
  ayahs: readonly number[];
  /** Finds the recording for an ayah. */
  resolve: (ayah: number) => Promise<ResolvedAudio<S>>;
  /** Plays a recording; resolves with how it ended. Must stop anything already playing. */
  play: (source: S) => Promise<'finished' | 'stopped'>;
  stop: () => void;
  pause: () => boolean;
  resume: () => boolean;
  /** Called when playback moves on by itself to the next ayah. */
  onAdvance?: (ayah: number) => void;
  /** A hint to fetch an ayah's address early, so the next one starts without a gap. */
  prefetch?: (ayah: number) => void;
};

const PLAY_FAILED = 'The recitation could not be played. Check the internet connection and try again.';

export type RecitationSession = {
  getState: () => RecitationState;
  subscribe: (listener: () => void) => () => void;
  playAyah: (ayah: number) => Promise<void>;
  /** Plays, pauses or resumes, depending on what that ayah is doing now. */
  tapAyah: (ayah: number) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  setRepeat: (repeat: boolean) => void;
  dispose: () => void;
};

export function createRecitationSession<S>(deps: RecitationDeps<S>): RecitationSession {
  let state: RecitationState = { status: 'idle', ayah: null, repeat: false, message: null };
  let request = 0;
  let disposed = false;
  const listeners = new Set<() => void>();

  const set = (next: Partial<RecitationState>) => {
    state = { ...state, ...next };
    for (const listener of listeners) listener();
  };

  async function playAyah(ayah: number): Promise<void> {
    if (disposed || !deps.ayahs.includes(ayah)) return;
    const mine = ++request;
    deps.stop();
    set({ status: 'loading', ayah, message: null });

    let resolved: ResolvedAudio<S>;
    try {
      resolved = await deps.resolve(ayah);
    } catch {
      resolved = { ok: false, message: PLAY_FAILED };
    }
    if (mine !== request) return;
    if (!resolved.ok) {
      set({ status: 'error', message: resolved.message });
      return;
    }

    set({ status: 'playing' });
    const next = deps.ayahs[deps.ayahs.indexOf(ayah) + 1];
    if (next !== undefined && !state.repeat) deps.prefetch?.(next);

    let end: 'finished' | 'stopped';
    try {
      end = await deps.play(resolved.source);
    } catch {
      if (mine === request) set({ status: 'error', message: PLAY_FAILED });
      return;
    }
    if (mine !== request) return;
    if (end === 'stopped') {
      // Stopped from outside (for example another sound started).
      set({ status: 'idle', ayah: null });
      return;
    }
    if (state.repeat) {
      void playAyah(ayah);
      return;
    }
    const following = deps.ayahs[deps.ayahs.indexOf(ayah) + 1];
    if (following === undefined) {
      set({ status: 'idle', ayah: null });
      return;
    }
    deps.onAdvance?.(following);
    void playAyah(following);
  }

  function pause() {
    if (state.status === 'playing' && deps.pause()) set({ status: 'paused' });
  }

  function resume() {
    if (state.status === 'paused' && deps.resume()) set({ status: 'playing' });
  }

  function stop() {
    request++;
    deps.stop();
    set({ status: 'idle', ayah: null, message: null });
  }

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    playAyah,
    tapAyah: (ayah) => {
      if (state.ayah === ayah && state.status === 'playing') pause();
      else if (state.ayah === ayah && state.status === 'paused') resume();
      else void playAyah(ayah);
    },
    pause,
    resume,
    stop,
    setRepeat: (repeat) => set({ repeat }),
    dispose: () => {
      if (disposed) return;
      stop();
      disposed = true;
      listeners.clear();
    },
  };
}
