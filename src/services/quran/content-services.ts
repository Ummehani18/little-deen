import type { SurahInfo } from '@/content/surahs';
import type { AudioSource } from '@/services/audio/audio-service';
import {
  createApiContentServices,
  createQuranApiClient,
  resolveQuranApiBaseUrl,
  type Reciter,
} from '@/services/quran/quran-api';
import { getTestHooks } from '@/testing/test-hooks';

/**
 * The boundary for Quran content. Surah names and Ayah counts are bundled in `content/surahs.ts`
 * so the list works offline. The Quran text and the Saheeh International translation come from
 * the Little Deen Quran API (`quran-api.ts`), and so does the recitation audio, one ayah at a
 * time, from the reciter chosen in the voice settings. Quranic Arabic is never synthesised.
 *
 * Secrets: the Quran Foundation client ID and secret live only in the Cloudflare Worker. Never put
 * them in this app, in app config, in EXPO_PUBLIC_* variables, in the repository or in logs.
 */
export type ContentResult<T> =
  | { status: 'ready'; data: T; attribution?: string }
  | { status: 'unavailable'; reason: string }
  | { status: 'error'; message: string };

export type AyahText = { surah: number; ayah: number; arabic: string };
export type AyahTranslation = {
  surah: number;
  ayah: number;
  text: string;
  language: string;
  /** For example "Saheeh International". */
  edition?: string;
};
export type AyahRecitation = { surah: number; ayah: number; source: AudioSource };

export interface QuranTextService {
  getSurahText(surah: number): Promise<ContentResult<AyahText[]>>;
}

export interface QuranTranslationService {
  getSurahTranslation(surah: number): Promise<ContentResult<AyahTranslation[]>>;
}

export interface QuranRecitationService {
  getSurahRecitation(surah: number): Promise<ContentResult<AyahRecitation[]>>;
}

export interface QuranChapterService {
  getJuzAmma(): Promise<ContentResult<SurahInfo[]>>;
}

/** Authentic recitation, one file per ayah, fetched only when an ayah is played. */
export interface QuranAudioService {
  getReciters(): Promise<ContentResult<Reciter[]>>;
  getAyahAudio(surah: number, ayah: number, reciterId: number): Promise<ContentResult<AudioSource>>;
}

export type { Reciter };

export type QuranContentServices = {
  /** Optional: without it the bundled Surah list is used. */
  chapters?: QuranChapterService;
  /** Optional: per-ayah recitation and the reciter list. */
  audio?: QuranAudioService;
  text: QuranTextService;
  translation: QuranTranslationService;
  recitation: QuranRecitationService;
};

const unconfigured = (reason: string) => async () => ({ status: 'unavailable', reason }) as const;

function unconfiguredServices(reason: string): QuranContentServices {
  return {
    text: { getSurahText: unconfigured(reason) },
    translation: { getSurahTranslation: unconfigured(reason) },
    recitation: { getSurahRecitation: unconfigured(reason) },
  };
}

function defaultServices(): QuranContentServices {
  // Expo inlines EXPO_PUBLIC_* values at bundle time, so this must stay a literal property read.
  const baseUrl = resolveQuranApiBaseUrl(process.env.EXPO_PUBLIC_QURAN_API_BASE_URL);
  if (!baseUrl) {
    return unconfiguredServices(
      'The Quran service address in EXPO_PUBLIC_QURAN_API_BASE_URL is not a valid https URL, so no Quran text is loaded.',
    );
  }
  return createApiContentServices(createQuranApiClient({ baseUrl }));
}

let services: QuranContentServices = defaultServices();

export function setQuranContentServices(next: QuranContentServices): void {
  services = next;
}

export function getQuranContentServices(): QuranContentServices {
  const fromTests = getTestHooks()?.quran;
  if (fromTests) return fromTests;
  return services;
}

export type SurahLesson = {
  surah: number;
  ayahs: {
    ayah: number;
    arabic: string;
    translation?: string;
    /** BCP 47 tag of the translation, for example `en`. */
    translationLanguage?: string;
    audio?: AudioSource;
  }[];
  /** True when a translation was loaded, so an ayah without one can say so. */
  translationAvailable: boolean;
  translationEdition?: string;
  /** Source credits to show with the text, for example the Quran Foundation attribution. */
  attribution?: string;
};

/** The Surah list from the content source, or `unavailable` when the bundled list should be used. */
export async function loadJuzAmma(): Promise<ContentResult<SurahInfo[]>> {
  const { chapters } = getQuranContentServices();
  if (!chapters) return { status: 'unavailable', reason: 'No Surah list source is connected.' };
  try {
    return await chapters.getJuzAmma();
  } catch {
    return { status: 'error', message: 'The Surah list could not be loaded.' };
  }
}

/**
 * Loads everything a lesson needs. The Arabic text is required. A missing translation or
 * recitation does not stop the lesson: the screen shows that part as unavailable.
 */
export async function loadSurahLesson(surah: number): Promise<ContentResult<SurahLesson>> {
  const { text, translation, recitation } = getQuranContentServices();
  let arabic: ContentResult<AyahText[]>;
  try {
    arabic = await text.getSurahText(surah);
  } catch {
    return { status: 'error', message: 'The Quran text could not be loaded. Check the connection and try again.' };
  }
  if (arabic.status !== 'ready') return arabic;

  const [translations, recitations] = await Promise.all([
    translation.getSurahTranslation(surah).catch((): ContentResult<AyahTranslation[]> => ({ status: 'unavailable', reason: '' })),
    recitation.getSurahRecitation(surah).catch((): ContentResult<AyahRecitation[]> => ({ status: 'unavailable', reason: '' })),
  ]);
  const translationByAyah = new Map(
    translations.status === 'ready' ? translations.data.map((entry) => [entry.ayah, entry] as const) : [],
  );
  const audioByAyah = new Map(
    recitations.status === 'ready' ? recitations.data.map((entry) => [entry.ayah, entry.source]) : [],
  );
  const translationEdition =
    translations.status === 'ready' ? translations.data.find((entry) => entry.edition)?.edition : undefined;
  const attribution = arabic.attribution ?? (translations.status === 'ready' ? translations.attribution : undefined);
  return {
    status: 'ready',
    data: {
      surah,
      translationAvailable: translations.status === 'ready',
      ...(translationEdition ? { translationEdition } : {}),
      ...(attribution ? { attribution } : {}),
      ayahs: [...arabic.data]
        .sort((a, b) => a.ayah - b.ayah)
        .map((entry) => {
          const translated = translationByAyah.get(entry.ayah);
          const audio = audioByAyah.get(entry.ayah);
          return {
            ayah: entry.ayah,
            arabic: entry.arabic,
            ...(translated ? { translation: translated.text, translationLanguage: translated.language } : {}),
            ...(audio ? { audio } : {}),
          };
        }),
    },
  };
}
