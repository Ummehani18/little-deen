import { useEffect, useMemo, useSyncExternalStore } from 'react';

import {
  getAudioSupport,
  pauseRecording,
  playAudio,
  resumeRecording,
  stopAudio,
  type AudioSource,
} from '@/services/audio/audio-service';
import { getQuranContentServices, type SurahLesson } from '@/services/quran/content-services';
import { resolveReciterId } from '@/services/quran/quran-api';
import { getReciterChoice, subscribeReciterChoice } from '@/services/quran/reciter-preference';
import {
  createRecitationSession,
  type RecitationState,
  type ResolvedAudio,
} from '@/services/quran/recitation-session';

const IDLE: RecitationState = { status: 'idle', ayah: null, repeat: false, message: null };
const noSubscribe = () => () => undefined;
const idle = () => IDLE;

/**
 * The recitation for one Surah lesson: tap an ayah to hear it, and the Surah continues in order.
 * The recording comes from the chosen reciter. Changing the reciter or leaving the screen stops
 * playback and releases the player.
 */
export function useSurahRecitation(lesson: SurahLesson | null) {
  const saved = useSyncExternalStore(subscribeReciterChoice, getReciterChoice, getReciterChoice);
  const reciterId = resolveReciterId(saved);
  // Creating a session starts nothing; it only plays when an ayah is tapped.
  const session = useMemo(() => {
    if (!lesson) return null;
    const surah = lesson.surah;
    const audio = getQuranContentServices().audio;
    const byAyah = new Map(lesson.ayahs.map((entry) => [entry.ayah, entry]));

    const resolve = async (ayah: number): Promise<ResolvedAudio<AudioSource>> => {
      const support = getAudioSupport();
      if (!support.available) return { ok: false, message: support.reason };
      const supplied = byAyah.get(ayah)?.audio;
      if (supplied) return { ok: true, source: supplied };
      if (!audio) return { ok: false, message: 'The recitation is not available right now.' };
      const result = await audio.getAyahAudio(surah, ayah, reciterId);
      if (result.status === 'ready') return { ok: true, source: result.data };
      return { ok: false, message: result.status === 'error' ? result.message : result.reason };
    };

    const next = createRecitationSession<AudioSource>({
      ayahs: lesson.ayahs.map((entry) => entry.ayah),
      resolve,
      play: playAudio,
      stop: stopAudio,
      pause: pauseRecording,
      resume: resumeRecording,
      prefetch: (ayah) => {
        if (!byAyah.get(ayah)?.audio) void audio?.getAyahAudio(surah, ayah, reciterId);
      },
    });
    return next;
  }, [lesson, reciterId]);

  // Leaving the screen, opening another Surah or choosing another reciter stops the old playback
  // and releases its player.
  useEffect(() => () => session?.stop(), [session]);

  const state = useSyncExternalStore(session?.subscribe ?? noSubscribe, session?.getState ?? idle, session?.getState ?? idle);
  return { session, state };
}
