import { JUZ_AMMA, type SurahInfo } from '../../content/surahs.ts';
import type {
  AyahText,
  AyahTranslation,
  ContentResult,
  QuranContentServices,
} from './content-services.ts';

/**
 * Client for the Little Deen Quran API, a Cloudflare Worker that talks to Quran Foundation.
 *
 * The Worker holds the Quran Foundation credentials. This app only knows the Worker's public URL,
 * so no client ID or secret may ever be added here, to app config or to EXPO_PUBLIC_* variables.
 *
 * Every response is checked before it is shown. A response with missing Arabic, unexpected verse
 * keys or the wrong number of verses is rejected as a whole: nothing is filled in or guessed.
 *
 * This file has no React Native imports so the logic tests can run it in Node.
 */
/**
 * Quran verses outside Juz Amma whose recitation may be played, because a Daily Azkar dua is that
 * verse. Only the recitation is allowed: no text is loaded for them. Add a verse here only when a
 * dua in `azkar.json` is exactly that verse.
 */
export const AZKAR_RECITATION_AYAHS: ReadonlySet<string> = new Set(['2:255']);

export const DEFAULT_QURAN_API_BASE_URL = 'https://little-deen-quran-api.ummehani01072002.workers.dev';
/** Saheeh International, the only translation the app shows. */
export const SAHEEH_INTERNATIONAL_ID = 20;
export const QURAN_FOUNDATION_ATTRIBUTION = 'Quran data provided by Quran Foundation.';

const VERSES_PER_PAGE = 50;
/** Juz Amma's longest Surah has 46 verses, so one page is normal. This only guards a runaway loop. */
const MAX_PAGES = 5;
const DEFAULT_TIMEOUT_MS = 15_000;

export type QuranApiErrorKind = 'network' | 'timeout' | 'http' | 'invalid';

export class QuranApiError extends Error {
  readonly kind: QuranApiErrorKind;
  readonly status?: number;

  constructor(kind: QuranApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'QuranApiError';
    this.kind = kind;
    if (status !== undefined) this.status = status;
  }
}

/** A message a child or parent can act on. Technical details stay out of the screen. */
export function quranErrorMessage(error: unknown): string {
  if (error instanceof QuranApiError) {
    switch (error.kind) {
      case 'network':
        return 'Little Deen could not reach the Quran service. Check the internet connection and try again.';
      case 'timeout':
        return 'The Quran service took too long to answer. Please try again.';
      case 'http':
        return error.status !== undefined && (error.status >= 500 || error.status === 429)
          ? 'The Quran service is busy right now. Please try again in a moment.'
          : 'The Quran service could not load this Surah.';
      case 'invalid':
        return 'The Quran service sent incomplete data, so nothing is shown. Please try again later.';
    }
  }
  return 'The Surah could not be loaded. Please try again.';
}

/**
 * The base URL from EXPO_PUBLIC_QURAN_API_BASE_URL, or the production Worker when it is unset.
 * Returns null for a value that is not a usable URL, so a typo is reported instead of silently
 * sending requests somewhere else. Plain http is only accepted for a computer on the local network.
 */
export function resolveQuranApiBaseUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return DEFAULT_QURAN_API_BASE_URL;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const local = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)$/.test(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
  if (url.search || url.hash || url.username || url.password) return null;
  return value.replace(/\/+$/, '');
}

// --- Response checks -----------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const isPositiveInt = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;

const invalid = (detail: string) => new QuranApiError('invalid', `Invalid Quran API response: ${detail}.`);

function attributionOf(body: Record<string, unknown>): string {
  const meta = body.meta;
  return isRecord(meta) && isText(meta.attribution) ? meta.attribution.trim() : QURAN_FOUNDATION_ATTRIBUTION;
}

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };

/**
 * The translation text arrives with footnote markers such as `<sup foot_note=1>1</sup>`. They are
 * removed with the rest of the markup. The words of the translation are never changed.
 */
export function cleanTranslationText(text: string): string {
  return text
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (match, code: string) => {
      if (code[0] === '#') {
        const point = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
      }
      return ENTITIES[code.toLowerCase()] ?? match;
    })
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

/** Turns the `/juz/30` response into the app's Surah list. It must hold exactly Surahs 78 to 114. */
export function parseJuzAmmaResponse(body: unknown): SurahInfo[] {
  if (!isRecord(body) || !isRecord(body.data) || !Array.isArray(body.data.chapters)) {
    throw invalid('the Surah list is missing');
  }
  const byNumber = new Map<number, SurahInfo>();
  for (const chapter of body.data.chapters) {
    if (!isRecord(chapter) || !isPositiveInt(chapter.id)) throw invalid('a Surah has no number');
    const known = JUZ_AMMA.find((surah) => surah.number === chapter.id);
    if (!known) throw invalid(`Surah ${chapter.id} is not part of Juz Amma`);
    if (byNumber.has(known.number)) throw invalid(`Surah ${known.number} appears twice`);
    if (!isText(chapter.nameSimple) || !isText(chapter.nameArabic)) throw invalid(`Surah ${known.number} has no name`);
    // Saved progress counts ayahs, so a different verse count would corrupt it.
    if (chapter.versesCount !== known.ayahCount) throw invalid(`Surah ${known.number} has an unexpected verse count`);
    const translated = isRecord(chapter.translatedName) && isText(chapter.translatedName.name)
      ? chapter.translatedName.name.trim()
      : known.meaning;
    const revelation =
      chapter.revelationPlace === 'makkah' ? 'Meccan' : chapter.revelationPlace === 'madinah' ? 'Medinan' : known.revelation;
    byNumber.set(known.number, {
      number: known.number,
      arabicName: chapter.nameArabic.trim(),
      englishName: chapter.nameSimple.trim(),
      meaning: translated,
      ayahCount: known.ayahCount,
      revelation,
    });
  }
  if (byNumber.size !== JUZ_AMMA.length) throw invalid('the Surah list is incomplete');
  return JUZ_AMMA.map((surah) => byNumber.get(surah.number)!);
}

export type ApiVerse = {
  ayah: number;
  /** Uthmani script, exactly as supplied. */
  arabic: string;
  /** Saheeh International, without footnote markup. Absent when the provider has none. */
  translation?: string;
};

export type ChapterVerses = {
  chapter: number;
  verses: ApiVerse[];
  /** Ayah numbers with no Saheeh International text. */
  missingTranslations: number[];
  translationEdition?: string;
  attribution: string;
};

type VersesPage = {
  verses: ApiVerse[];
  nextPage: number | null;
  translationEdition?: string;
  attribution: string;
};

/** Reads one page of `/chapters/{id}/verses`. The translation is matched by resource ID 20. */
export function parseVersesPage(body: unknown, chapter: number): VersesPage {
  if (!isRecord(body) || !isRecord(body.data) || !Array.isArray(body.data.verses)) {
    throw invalid('the verses are missing');
  }
  const data = body.data;
  const rawVerses: unknown[] = body.data.verses;
  const reportedMissing = new Set<string>();
  if (Array.isArray(data.missingTranslations)) {
    for (const entry of data.missingTranslations) {
      if (isRecord(entry) && entry.translationId === SAHEEH_INTERNATIONAL_ID && isText(entry.verseKey)) {
        reportedMissing.add(entry.verseKey);
      }
    }
  }
  let translationEdition: string | undefined;
  if (Array.isArray(data.translationEditions)) {
    const edition = data.translationEditions.find(
      (entry) => isRecord(entry) && entry.id === SAHEEH_INTERNATIONAL_ID && isText(entry.name),
    ) as { name: string } | undefined;
    translationEdition = edition?.name.trim();
  }

  const verses: ApiVerse[] = [];
  for (const verse of rawVerses) {
    if (!isRecord(verse) || typeof verse.verseKey !== 'string') throw invalid('a verse has no key');
    const match = /^(\d+):(\d+)$/.exec(verse.verseKey);
    if (!match || Number(match[1]) !== chapter || !isPositiveInt(Number(match[2]))) {
      throw invalid(`verse ${verse.verseKey} does not belong to Surah ${chapter}`);
    }
    if (!isText(verse.textUthmani)) throw invalid(`verse ${verse.verseKey} has no Arabic text`);
    const ayah = Number(match[2]);

    // The translation is nested in each verse. A top-level field is never read.
    let translation: string | undefined;
    if (!reportedMissing.has(verse.verseKey) && Array.isArray(verse.translations)) {
      const entry = verse.translations.find(
        (item) => isRecord(item) && item.resourceId === SAHEEH_INTERNATIONAL_ID && typeof item.text === 'string',
      ) as { text: string; resourceName?: unknown } | undefined;
      const cleaned = entry ? cleanTranslationText(entry.text) : '';
      if (cleaned) translation = cleaned;
      if (entry && !translationEdition && isText(entry.resourceName)) translationEdition = entry.resourceName.trim();
    }
    verses.push({ ayah, arabic: verse.textUthmani.trim(), ...(translation ? { translation } : {}) });
  }

  const pagination = body.pagination;
  const nextPage = isRecord(pagination) && isPositiveInt(pagination.nextPage) ? pagination.nextPage : null;
  return {
    verses,
    nextPage,
    ...(translationEdition ? { translationEdition } : {}),
    attribution: attributionOf(body),
  };
}

/** Joins the pages and checks that every ayah from 1 to `expectedCount` is there exactly once. */
export function assembleChapter(chapter: number, pages: VersesPage[], expectedCount: number): ChapterVerses {
  const byAyah = new Map<number, ApiVerse>();
  for (const page of pages) {
    for (const verse of page.verses) {
      if (byAyah.has(verse.ayah)) throw invalid(`verse ${chapter}:${verse.ayah} appears twice`);
      byAyah.set(verse.ayah, verse);
    }
  }
  if (byAyah.size === 0) throw invalid(`Surah ${chapter} has no verses`);
  if (byAyah.size !== expectedCount) throw invalid(`Surah ${chapter} has ${byAyah.size} of ${expectedCount} verses`);
  const verses: ApiVerse[] = [];
  for (let ayah = 1; ayah <= expectedCount; ayah++) {
    const verse = byAyah.get(ayah);
    if (!verse) throw invalid(`verse ${chapter}:${ayah} is missing`);
    verses.push(verse);
  }
  const translationEdition = pages.find((page) => page.translationEdition)?.translationEdition;
  return {
    chapter,
    verses,
    missingTranslations: verses.filter((verse) => !verse.translation).map((verse) => verse.ayah),
    ...(translationEdition ? { translationEdition } : {}),
    attribution: pages[0]?.attribution ?? QURAN_FOUNDATION_ATTRIBUTION,
  };
}

// --- Recitation audio ----------------------------------------------------------------

/** A reciter with one recording per ayah (the API's `recitations`, not chapter reciters). */
export type Reciter = {
  id: number;
  name: string;
  /** For example "Murattal" or "Mujawwad", when the provider gives one. */
  style?: string;
};

/** Reads `/api/quran/reciters`. Only the ayah-by-ayah `recitations` list is used for playback. */
export function parseRecitersResponse(body: unknown): Reciter[] {
  if (!isRecord(body) || !isRecord(body.data) || !Array.isArray(body.data.recitations)) {
    throw invalid('the reciter list is missing');
  }
  const seen = new Set<number>();
  const reciters: Reciter[] = [];
  for (const entry of body.data.recitations) {
    // A malformed entry is skipped: one bad reciter must not hide the others.
    if (!isRecord(entry) || !isPositiveInt(entry.id) || seen.has(entry.id)) continue;
    const translated = isRecord(entry.translatedName) && isText(entry.translatedName.name) ? entry.translatedName.name : null;
    const name = translated ?? (isText(entry.reciterName) ? entry.reciterName : null);
    if (!name) continue;
    seen.add(entry.id);
    reciters.push({ id: entry.id, name: name.trim(), ...(isText(entry.style) ? { style: entry.style.trim() } : {}) });
  }
  if (reciters.length === 0) throw invalid('no reciters were listed');
  return reciters;
}

/** The Worker's own default reciter (Mishari Rashid al-`Afasy), used until a parent or child chooses. */
export const DEFAULT_RECITER_ID = 7;

/**
 * The reciter to play: the saved choice when it is still offered, otherwise the default, otherwise
 * the first one listed. Without a list (not loaded yet) the saved choice or the default is used.
 */
export function resolveReciterId(saved: number | null | undefined, available?: readonly Reciter[]): number {
  if (!available || available.length === 0) return saved ?? DEFAULT_RECITER_ID;
  if (saved != null && available.some((reciter) => reciter.id === saved)) return saved;
  if (available.some((reciter) => reciter.id === DEFAULT_RECITER_ID)) return DEFAULT_RECITER_ID;
  return available[0]!.id;
}

/** Reads `/api/quran/verses/{key}/audio`. The file must be an https URL for exactly that ayah. */
export function parseVerseAudioResponse(body: unknown, verseKey: string): string {
  if (!isRecord(body) || !isRecord(body.data) || !isRecord(body.data.audio)) throw invalid('the audio is missing');
  const audio = body.data.audio;
  if (audio.verseKey !== verseKey) throw invalid(`the audio is not for verse ${verseKey}`);
  if (typeof audio.audioUrl !== 'string' || !/^https:\/\/[^\s/]+\/\S+$/.test(audio.audioUrl)) {
    throw invalid(`verse ${verseKey} has no playable audio address`);
  }
  return audio.audioUrl;
}

// --- The client ----------------------------------------------------------------------

type FetchResponse = { ok: boolean; status: number; json(): Promise<unknown> };
export type FetchLike = (
  url: string,
  init: { signal?: AbortSignal; headers?: Record<string, string> },
) => Promise<FetchResponse>;

export type QuranApiClient = {
  readonly baseUrl: string;
  getJuzAmma(): Promise<SurahInfo[]>;
  getChapterVerses(chapter: number): Promise<ChapterVerses>;
  /** The Surah list if it has already been loaded in this session. */
  peekJuzAmma(): SurahInfo[] | undefined;
  getReciters(): Promise<Reciter[]>;
  /** The https address of one ayah's recitation by one reciter. */
  getAyahAudioUrl(surah: number, ayah: number, reciterId: number): Promise<string>;
};

export function createQuranApiClient(options: {
  baseUrl: string;
  fetch?: FetchLike;
  timeoutMs?: number;
}): QuranApiClient {
  const { baseUrl } = options;
  const fetchImpl: FetchLike = options.fetch ?? ((url, init) => globalThis.fetch(url, init));
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  // Successful results are kept for the session. A request in progress is shared, so quick taps
  // or two screens asking at once make one request. Failures are dropped, so Retry asks again.
  const cache = new Map<string, Promise<unknown>>();
  let juzLoaded: SurahInfo[] | undefined;

  async function getJson(path: string): Promise<unknown> {
    const controller = typeof AbortController === 'function' ? new AbortController() : undefined;
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        timedOut = true;
        controller?.abort();
        reject(new QuranApiError('timeout', 'The Quran API did not answer in time.'));
      }, timeoutMs);
    });
    try {
      const request = (async () => {
        let response: FetchResponse;
        try {
          response = await fetchImpl(`${baseUrl}${path}`, {
            ...(controller ? { signal: controller.signal } : {}),
            headers: { Accept: 'application/json' },
          });
        } catch {
          if (timedOut) throw new QuranApiError('timeout', 'The Quran API did not answer in time.');
          throw new QuranApiError('network', 'The Quran API could not be reached.');
        }
        if (!response.ok) {
          throw new QuranApiError('http', `The Quran API answered with HTTP ${response.status}.`, response.status);
        }
        try {
          return await response.json();
        } catch {
          throw invalid('the body is not JSON');
        }
      })();
      return await Promise.race([request, timeout]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  function once<T>(key: string, load: () => Promise<T>): Promise<T> {
    const existing = cache.get(key);
    if (existing) return existing as Promise<T>;
    const pending = load();
    cache.set(key, pending);
    pending.catch(() => {
      if (cache.get(key) === pending) cache.delete(key);
    });
    return pending;
  }

  return {
    baseUrl,
    peekJuzAmma: () => juzLoaded,
    getJuzAmma: () =>
      once('juz:30', async () => {
        const surahs = parseJuzAmmaResponse(await getJson('/api/quran/juz/30'));
        juzLoaded = surahs;
        return surahs;
      }),
    getReciters: () => once('reciters', async () => parseRecitersResponse(await getJson('/api/quran/reciters'))),
    getAyahAudioUrl: (surah, ayah, reciterId) => {
      const known = JUZ_AMMA.find((entry) => entry.number === surah);
      const verseKey = `${surah}:${ayah}`;
      const inJuzAmma = Boolean(known) && Number.isInteger(ayah) && ayah >= 1 && ayah <= known!.ayahCount;
      if ((!inJuzAmma && !AZKAR_RECITATION_AYAHS.has(verseKey)) || !isPositiveInt(reciterId)) {
        return Promise.reject(new QuranApiError('invalid', `There is no ayah ${surah}:${ayah}.`));
      }
      return once(`audio:${reciterId}:${verseKey}`, async () =>
        parseVerseAudioResponse(
          await getJson(`/api/quran/verses/${encodeURIComponent(verseKey)}/audio?reciter=${reciterId}`),
          verseKey,
        ),
      );
    },
    getChapterVerses: (chapter) => {
      const known = JUZ_AMMA.find((surah) => surah.number === chapter);
      if (!known) return Promise.reject(new QuranApiError('invalid', `Surah ${chapter} is not part of Juz Amma.`));
      return once(`verses:${chapter}`, async () => {
        const pages: VersesPage[] = [];
        let page = 1;
        for (;;) {
          const query = `translations=${SAHEEH_INTERNATIONAL_ID}&perPage=${VERSES_PER_PAGE}${page > 1 ? `&page=${page}` : ''}`;
          const parsed = parseVersesPage(await getJson(`/api/quran/chapters/${chapter}/verses?${query}`), chapter);
          pages.push(parsed);
          if (parsed.nextPage === null || parsed.nextPage <= page) break;
          if (pages.length >= MAX_PAGES) throw invalid(`Surah ${chapter} has too many pages`);
          page = parsed.nextPage;
        }
        return assembleChapter(chapter, pages, known.ayahCount);
      });
    },
  };
}

// --- Content services ----------------------------------------------------------------

/**
 * The API as the app's Quran content source. The Arabic and the translation come from the same
 * cached request, so a lesson makes one call. Recitation audio comes from the reciter's real
 * recordings, one file per ayah. It is never replaced by text-to-speech.
 */
export function createApiContentServices(client: QuranApiClient): QuranContentServices {
  // Whole-Surah recitation lists are not used: each ayah's file is asked for when it is played.
  const recitationReason = 'Recitation is played one ayah at a time.';
  return {
    audio: {
      async getReciters(): Promise<ContentResult<Reciter[]>> {
        try {
          return { status: 'ready', data: await client.getReciters() };
        } catch (error) {
          return { status: 'error', message: quranErrorMessage(error) };
        }
      },
      async getAyahAudio(surah, ayah, reciterId) {
        try {
          return { status: 'ready', data: { uri: await client.getAyahAudioUrl(surah, ayah, reciterId) } };
        } catch (error) {
          return {
            status: 'error',
            message:
              error instanceof QuranApiError && (error.kind === 'invalid' || (error.kind === 'http' && error.status === 404))
                ? 'This recitation is not available for this ayah. Try another reciter.'
                : quranErrorMessage(error),
          };
        }
      },
    },
    chapters: {
      async getJuzAmma(): Promise<ContentResult<SurahInfo[]>> {
        try {
          return { status: 'ready', data: await client.getJuzAmma() };
        } catch (error) {
          return { status: 'error', message: quranErrorMessage(error) };
        }
      },
    },
    text: {
      async getSurahText(surah): Promise<ContentResult<AyahText[]>> {
        try {
          const chapter = await client.getChapterVerses(surah);
          return {
            status: 'ready',
            attribution: chapter.attribution,
            data: chapter.verses.map((verse) => ({ surah, ayah: verse.ayah, arabic: verse.arabic })),
          };
        } catch (error) {
          return { status: 'error', message: quranErrorMessage(error) };
        }
      },
    },
    translation: {
      async getSurahTranslation(surah): Promise<ContentResult<AyahTranslation[]>> {
        try {
          const chapter = await client.getChapterVerses(surah);
          return {
            status: 'ready',
            attribution: chapter.attribution,
            data: chapter.verses.flatMap((verse) =>
              verse.translation
                ? [{
                    surah,
                    ayah: verse.ayah,
                    text: verse.translation,
                    language: 'en',
                    ...(chapter.translationEdition ? { edition: chapter.translationEdition } : {}),
                  }]
                : [],
            ),
          };
        } catch (error) {
          return { status: 'error', message: quranErrorMessage(error) };
        }
      },
    },
    recitation: {
      getSurahRecitation: async () => ({ status: 'unavailable', reason: recitationReason }),
    },
  };
}
