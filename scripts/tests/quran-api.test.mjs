// Tests for the Quran API client and its mapping into the app's models. Run with: npm run test:logic
// They use a fake fetch with obvious placeholder text. No real Quran text or translation is written here.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { JUZ_AMMA } from '../../src/content/surahs.ts';
import {
  QuranApiError,
  SAHEEH_INTERNATIONAL_ID,
  cleanTranslationText,
  createApiContentServices,
  createQuranApiClient,
  parseJuzAmmaResponse,
  quranErrorMessage,
  resolveQuranApiBaseUrl,
  resolveReciterId,
  parseRecitersResponse,
  parseVerseAudioResponse,
  DEFAULT_QURAN_API_BASE_URL,
  DEFAULT_RECITER_ID,
} from '../../src/services/quran/quran-api.ts';

const BASE = 'https://quran-api.example.test';
const ATTRIBUTION = 'Quran data provided by Quran Foundation.';

function juzBody(chapters = JUZ_AMMA) {
  return {
    data: {
      juzNumber: 30,
      chapters: chapters.map((surah) => ({
        id: surah.number,
        revelationPlace: 'makkah',
        nameSimple: `NAME ${surah.number}`,
        nameArabic: `ARABIC NAME ${surah.number}`,
        versesCount: surah.ayahCount,
        translatedName: { languageName: 'english', name: `MEANING ${surah.number}` },
      })),
    },
    meta: { attribution: ATTRIBUTION },
  };
}

function verse(chapter, ayah, translations) {
  return {
    id: chapter * 1000 + ayah,
    verseNumber: ayah,
    verseKey: `${chapter}:${ayah}`,
    textUthmani: `ARABIC PLACEHOLDER ${chapter}:${ayah}`,
    translations: translations ?? [
      { id: 1, resourceId: SAHEEH_INTERNATIONAL_ID, text: `ENGLISH PLACEHOLDER ${chapter}:${ayah}`, resourceName: 'Saheeh International', languageName: 'english' },
    ],
  };
}

function versesBody(chapter, verses, extra = {}) {
  return {
    data: {
      chapterId: chapter,
      verses,
      translationEditions: [{ id: 20, name: 'Saheeh International', slug: 'en-sahih-international', languageName: 'english' }],
      missingTranslations: extra.missingTranslations ?? [],
    },
    pagination: extra.pagination ?? { perPage: 50, currentPage: 1, nextPage: null, totalPages: 1, totalRecords: verses.length },
    meta: { attribution: ATTRIBUTION },
  };
}

const fullChapter = (chapter) =>
  versesBody(chapter, Array.from({ length: JUZ_AMMA.find((s) => s.number === chapter).ayahCount }, (_, i) => verse(chapter, i + 1)));

const ok = (body) => ({ ok: true, status: 200, json: async () => body });

/** A fake fetch that answers from `routes` (path+query -> response or function) and logs every URL. */
function fakeFetch(routes) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const key = url.slice(BASE.length);
    const handler = routes[key];
    if (!handler) return { ok: false, status: 404, json: async () => ({}) };
    return typeof handler === 'function' ? handler(calls.length, init) : handler;
  };
  return { fetch, calls };
}

const versesPath = (chapter, page) =>
  `/api/quran/chapters/${chapter}/verses?translations=20&perPage=50${page ? `&page=${page}` : ''}`;

// --- Juz Amma ---------------------------------------------------------------------------

test('Juz Amma: the 37 Surahs are fetched from /api/quran/juz/30 and mapped to the app model', async () => {
  const { fetch, calls } = fakeFetch({ '/api/quran/juz/30': ok(juzBody()) });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  const surahs = await client.getJuzAmma();
  assert.equal(calls[0].url, `${BASE}/api/quran/juz/30`);
  assert.equal(surahs.length, 37);
  assert.deepEqual(surahs.map((s) => s.number), JUZ_AMMA.map((s) => s.number));
  assert.deepEqual(surahs[0], {
    number: 78,
    arabicName: 'ARABIC NAME 78',
    englishName: 'NAME 78',
    meaning: 'MEANING 78',
    ayahCount: 40,
    revelation: 'Meccan',
  });
  // Cached for the session, and the cache is readable synchronously.
  await client.getJuzAmma();
  assert.equal(calls.length, 1);
  assert.equal(client.peekJuzAmma()?.length, 37);
});

test('Juz Amma: an incomplete, duplicated or mismatched list is rejected, never shown in part', () => {
  assert.throws(() => parseJuzAmmaResponse(juzBody(JUZ_AMMA.slice(1))), QuranApiError);
  const duplicated = juzBody();
  duplicated.data.chapters[1] = { ...duplicated.data.chapters[0] };
  assert.throws(() => parseJuzAmmaResponse(duplicated), /appears twice/);
  const outside = juzBody();
  outside.data.chapters[0] = { ...outside.data.chapters[0], id: 2 };
  assert.throws(() => parseJuzAmmaResponse(outside), /not part of Juz Amma/);
  const wrongCount = juzBody();
  wrongCount.data.chapters[5] = { ...wrongCount.data.chapters[5], versesCount: 1 };
  assert.throws(() => parseJuzAmmaResponse(wrongCount), /verse count/);
  assert.throws(() => parseJuzAmmaResponse({ data: {} }), /missing/);
  assert.throws(() => parseJuzAmmaResponse(null), /missing/);
});

// --- Verses -----------------------------------------------------------------------------

test('verses: the Uthmani Arabic is mapped per ayah, in order, from the verses endpoint', async () => {
  const body = fullChapter(112);
  body.data.verses.reverse(); // order in the response must not matter
  const { fetch, calls } = fakeFetch({ [versesPath(112)]: ok(body) });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  const chapter = await client.getChapterVerses(112);
  assert.equal(calls[0].url, `${BASE}/api/quran/chapters/112/verses?translations=20&perPage=50`);
  assert.deepEqual(chapter.verses.map((v) => v.ayah), [1, 2, 3, 4]);
  assert.equal(chapter.verses[0].arabic, 'ARABIC PLACEHOLDER 112:1');
  assert.equal(chapter.attribution, ATTRIBUTION);
  assert.equal(chapter.translationEdition, 'Saheeh International');
});

test('translation: only the nested entry with resourceId 20 is used, without footnote markup', async () => {
  const body = fullChapter(108);
  body.data.verses[0] = {
    ...verse(108, 1, [
      { resourceId: 85, text: 'OTHER EDITION PLACEHOLDER' },
      { resourceId: 20, text: 'ENGLISH <sup foot_note=123>1</sup> PLACEHOLDER &amp; MORE &quot;x&quot;' },
    ]),
    translation: 'TOP LEVEL FIELD MUST BE IGNORED',
  };
  const { fetch } = fakeFetch({ [versesPath(108)]: ok(body) });
  const chapter = await createQuranApiClient({ baseUrl: BASE, fetch }).getChapterVerses(108);
  assert.equal(chapter.verses[0].translation, 'ENGLISH PLACEHOLDER & MORE "x"');
  assert.equal(chapter.verses[1].translation, 'ENGLISH PLACEHOLDER 108:2');
  assert.ok(chapter.verses.every((v) => !v.translation?.includes('OTHER EDITION')));
  assert.equal(cleanTranslationText('A,<sup foot_note=1>2</sup> B .'), 'A, B.');
});

test('missing translation: the ayah keeps its Arabic, has no translation, and is reported', async () => {
  const body = fullChapter(103);
  body.data.verses[1] = verse(103, 2, []); // no Saheeh International entry at all
  body.data.verses[2] = verse(103, 3, [{ resourceId: 20, text: '   ' }]); // empty text
  const { fetch } = fakeFetch({ [versesPath(103)]: ok(body) });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  const chapter = await client.getChapterVerses(103);
  assert.deepEqual(chapter.missingTranslations, [2, 3]);
  assert.equal(chapter.verses[1].arabic, 'ARABIC PLACEHOLDER 103:2');
  assert.equal(chapter.verses[1].translation, undefined);

  // The provider's own missingTranslations list is respected too.
  const reported = fullChapter(103);
  reported.data.missingTranslations = [{ verseKey: '103:1', translationId: 20 }];
  const second = await createQuranApiClient({ baseUrl: BASE, fetch: fakeFetch({ [versesPath(103)]: ok(reported) }).fetch }).getChapterVerses(103);
  assert.deepEqual(second.missingTranslations, [1]);

  // Through the content services: the translation list simply has no entry for those ayahs.
  const services = createApiContentServices(client);
  const translations = await services.translation.getSurahTranslation(103);
  assert.equal(translations.status, 'ready');
  assert.deepEqual(translations.data.map((t) => t.ayah), [1]);
  assert.equal(translations.data[0].language, 'en');
  assert.equal(translations.data[0].edition, 'Saheeh International');
});

test('malformed verses are rejected as a whole: no partial Arabic is shown', async () => {
  const cases = {
    'missing Arabic': (b) => { b.data.verses[0].textUthmani = ''; },
    'wrong Surah key': (b) => { b.data.verses[0].verseKey = '1:1'; },
    'missing ayah': (b) => { b.data.verses.pop(); },
    'duplicate ayah': (b) => { b.data.verses[1] = verse(112, 1); },
    'no verses array': (b) => { b.data.verses = null; },
  };
  for (const [label, damage] of Object.entries(cases)) {
    const body = fullChapter(112);
    damage(body);
    const client = createQuranApiClient({ baseUrl: BASE, fetch: fakeFetch({ [versesPath(112)]: ok(body) }).fetch });
    await assert.rejects(client.getChapterVerses(112), (error) => error instanceof QuranApiError && error.kind === 'invalid', label);
  }
  const notJson = createQuranApiClient({
    baseUrl: BASE,
    fetch: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad'); } }),
  });
  await assert.rejects(notJson.getChapterVerses(112), (error) => error.kind === 'invalid');
  await assert.rejects(notJson.getChapterVerses(2), (error) => error.kind === 'invalid', 'outside Juz Amma');
});

test('verses that span pages are joined', async () => {
  const all = fullChapter(79).data.verses; // 46 verses
  const { fetch, calls } = fakeFetch({
    [versesPath(79)]: ok(versesBody(79, all.slice(0, 30), { pagination: { currentPage: 1, nextPage: 2 } })),
    [versesPath(79, 2)]: ok(versesBody(79, all.slice(30), { pagination: { currentPage: 2, nextPage: null } })),
  });
  const chapter = await createQuranApiClient({ baseUrl: BASE, fetch }).getChapterVerses(79);
  assert.equal(chapter.verses.length, 46);
  assert.equal(calls.length, 2);
});

// --- Failures, retry and duplicate requests ---------------------------------------------

test('a network failure is reported, not cached, and Retry fetches again', async () => {
  let attempt = 0;
  const { fetch, calls } = fakeFetch({
    [versesPath(114)]: () => {
      attempt += 1;
      if (attempt === 1) throw new TypeError('Failed to fetch');
      return ok(fullChapter(114));
    },
  });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  const services = createApiContentServices(client);
  const first = await services.text.getSurahText(114);
  assert.equal(first.status, 'error');
  assert.match(first.message, /could not reach the Quran service/);
  const second = await services.text.getSurahText(114);
  assert.equal(second.status, 'ready');
  assert.equal(second.data.length, 6);
  assert.equal(second.attribution, ATTRIBUTION);
  assert.equal(calls.length, 2);
});

test('HTTP errors and timeouts become clear errors', async () => {
  const busy = createQuranApiClient({ baseUrl: BASE, fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }) });
  await assert.rejects(busy.getJuzAmma(), (error) => error.kind === 'http' && error.status === 503);
  assert.match(quranErrorMessage(new QuranApiError('http', 'x', 503)), /busy/);
  assert.match(quranErrorMessage(new QuranApiError('invalid', 'x')), /incomplete data/);

  let aborted = false;
  const hanging = createQuranApiClient({
    baseUrl: BASE,
    timeoutMs: 20,
    fetch: (url, init) =>
      new Promise((_, reject) => {
        init.signal?.addEventListener('abort', () => {
          aborted = true;
          reject(new Error('aborted'));
        });
      }),
  });
  await assert.rejects(hanging.getChapterVerses(112), (error) => error.kind === 'timeout');
  assert.ok(aborted, 'the slow request is cancelled');
});

test('quick repeated requests share one call, and text plus translation make one request', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const { fetch, calls } = fakeFetch({ [versesPath(113)]: async () => { await gate; return ok(fullChapter(113)); } });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  const services = createApiContentServices(client);
  const pending = [
    client.getChapterVerses(113),
    client.getChapterVerses(113),
    services.text.getSurahText(113),
    services.translation.getSurahTranslation(113),
  ];
  release();
  const [a, b, text, translation] = await Promise.all(pending);
  assert.equal(calls.length, 1);
  assert.equal(a, b);
  assert.equal(text.status, 'ready');
  assert.equal(translation.status, 'ready');
  assert.equal((await services.recitation.getSurahRecitation(113)).status, 'unavailable');
});

// --- Recitation audio -------------------------------------------------------------------

const recitersBody = () => ({
  data: {
    recitations: [
      { id: 7, reciterName: 'RECITER SEVEN', style: null, translatedName: { name: 'Reciter Seven', languageName: 'english' } },
      { id: 2, reciterName: 'RECITER TWO', style: 'Murattal', translatedName: { name: 'Reciter Two', languageName: 'english' } },
      { id: 'bad' },
      { id: 2, reciterName: 'DUPLICATE' },
    ],
    chapterReciters: [{ id: 168, name: 'CHAPTER ONLY, NOT PER AYAH' }],
  },
  meta: { attribution: ATTRIBUTION },
});

test('reciters: only the per-ayah recitations are listed, cleaned and de-duplicated, from /api/quran/reciters', async () => {
  const { fetch, calls } = fakeFetch({ '/api/quran/reciters': ok(recitersBody()) });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  const reciters = await client.getReciters();
  assert.deepEqual(reciters, [
    { id: 7, name: 'Reciter Seven' },
    { id: 2, name: 'Reciter Two', style: 'Murattal' },
  ]);
  await client.getReciters();
  assert.equal(calls.length, 1, 'the list is cached for the session');
  assert.throws(() => parseRecitersResponse({ data: { recitations: [] } }), /no reciters/);
  assert.throws(() => parseRecitersResponse({ data: {} }), /missing/);
});

test('ayah audio: the https file for exactly that ayah and reciter, cached per reciter', async () => {
  const audioBody = (key, url) => ({ data: { verseKey: key, audio: { verseKey: key, audioUrl: url } }, meta: { attribution: ATTRIBUTION } });
  const { fetch, calls } = fakeFetch({
    '/api/quran/verses/78%3A1/audio?reciter=7': ok(audioBody('78:1', 'https://audio.example.test/7/078001.mp3')),
    '/api/quran/verses/78%3A1/audio?reciter=2': ok(audioBody('78:1', 'https://audio.example.test/2/078001.mp3')),
  });
  const client = createQuranApiClient({ baseUrl: BASE, fetch });
  assert.equal(await client.getAyahAudioUrl(78, 1, 7), 'https://audio.example.test/7/078001.mp3');
  assert.equal(await client.getAyahAudioUrl(78, 1, 7), 'https://audio.example.test/7/078001.mp3');
  assert.equal(await client.getAyahAudioUrl(78, 1, 2), 'https://audio.example.test/2/078001.mp3');
  assert.equal(calls.length, 2);

  // Wrong ayah, insecure or malformed addresses are refused, never played.
  assert.throws(() => parseVerseAudioResponse(audioBody('78:2', 'https://a.test/x.mp3'), '78:1'), /not for verse/);
  assert.throws(() => parseVerseAudioResponse(audioBody('78:1', 'http://a.test/x.mp3'), '78:1'), /playable/);
  assert.throws(() => parseVerseAudioResponse(audioBody('78:1', '//a.test/x.mp3'), '78:1'), /playable/);
  assert.throws(() => parseVerseAudioResponse({ data: {} }, '78:1'), /missing/);
  // Ayahs outside the Surah never reach the network.
  await assert.rejects(client.getAyahAudioUrl(78, 41, 7), (error) => error.kind === 'invalid');
  await assert.rejects(client.getAyahAudioUrl(2, 1, 7), (error) => error.kind === 'invalid');
  assert.equal(calls.length, 2);
});

test('ayah audio through the content services: a missing file is a friendly error, not a crash', async () => {
  const { fetch } = fakeFetch({}); // every request answers 404
  const services = createApiContentServices(createQuranApiClient({ baseUrl: BASE, fetch }));
  const result = await services.audio.getAyahAudio(112, 1, 7);
  assert.equal(result.status, 'error');
  assert.match(result.message, /Try another reciter/);
  const reciters = await services.audio.getReciters();
  assert.equal(reciters.status, 'error');
});

test('the chosen reciter is used when it is offered; otherwise the default, otherwise the first', () => {
  const list = [{ id: 3, name: 'A' }, { id: 7, name: 'B' }];
  assert.equal(resolveReciterId(3, list), 3);
  assert.equal(resolveReciterId(99, list), 7);
  assert.equal(resolveReciterId(null, list), DEFAULT_RECITER_ID);
  assert.equal(resolveReciterId(99, [{ id: 5, name: 'C' }]), 5);
  assert.equal(resolveReciterId(4), 4);
  assert.equal(resolveReciterId(null), DEFAULT_RECITER_ID);
});

// --- Configuration ----------------------------------------------------------------------

test('base URL: unset uses the public Worker; invalid or insecure values are refused', () => {
  assert.equal(resolveQuranApiBaseUrl(undefined), DEFAULT_QURAN_API_BASE_URL);
  assert.equal(resolveQuranApiBaseUrl('  '), DEFAULT_QURAN_API_BASE_URL);
  assert.equal(resolveQuranApiBaseUrl('https://api.example.test/'), 'https://api.example.test');
  assert.equal(resolveQuranApiBaseUrl('http://192.168.1.20:8787'), 'http://192.168.1.20:8787');
  assert.equal(resolveQuranApiBaseUrl('http://api.example.test'), null);
  assert.equal(resolveQuranApiBaseUrl('not a url'), null);
  assert.equal(resolveQuranApiBaseUrl('https://api.example.test/?key=secret'), null);
});
