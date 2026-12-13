// Tests for the Daily Azkar JSON content, the counters and the garden. Run with: npm run test:logic
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createQuranApiClient } from '../../src/services/quran/quran-api.ts';
import { GARDEN_STEPS, gardenProgress } from '../../src/components/azkar/scene-spec.ts';
import { categoryForRoute, parseAzkarContent, recitationFor } from '../../src/content/azkar-content.ts';
import {
  countFor,
  createEmptyCounts,
  incrementCount,
  parseCounts,
  resetCount,
  setPosition,
} from '../../src/services/azkar/azkar-counts.ts';

const RAW = JSON.parse(readFileSync(new URL('../../src/content/azkar.json', import.meta.url), 'utf8'));
const content = parseAzkarContent(RAW);
const [morning, evening, beforeSleep] = content.categories;
const copy = () => JSON.parse(JSON.stringify(RAW));

test('azkar.json is valid and has Morning, Evening and Before Sleep in that order', () => {
  assert.deepEqual(content.categories.map((c) => c.id), ['morning', 'evening', 'beforeSleep']);
  assert.deepEqual(content.categories.map((c) => c.title), ['Morning Azkar', 'Evening Azkar', 'Before Sleep']);
  for (const category of [morning, evening]) {
    assert.equal(category.duas.length, 9, `${category.id}: nine duas were supplied`);
    assert.deepEqual(category.duas.map((d) => d.order), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.ok(category.duas.every((d) => d.id === `${category.id}-0${d.order}`), 'stable ids');
  }
  // Before Sleep leaves out the morning/evening Dua 3. The others keep their ids (so saved counts
  // stay valid); the displayed order is renumbered with no gap.
  assert.deepEqual(beforeSleep.duas.map((d) => d.order), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(beforeSleep.duas.map((d) => d.id), ['01', '02', '04', '05', '06', '07', '08', '09'].map((n) => `beforeSleep-${n}`));
  assert.ok(!beforeSleep.duas.some((d) => d.arabic.includes('???? ???????????')), 'the morning/evening dua is not in Before Sleep');
  assert.equal(categoryForRoute(content, 'before-sleeping')?.id, 'beforeSleep');
  assert.equal(categoryForRoute(content, 'after-salah'), undefined);
});

test('the content is honestly marked incomplete: ten were expected, Dua 10 is missing', () => {
  assert.equal(content.expectedDuaCount, 10);
  assert.equal(content.contentStatus, 'incomplete');
  assert.ok(content.openQuestions.some((q) => q.includes('Dua 10 is missing')));
  // The file may not claim to be complete while entries are missing or under review.
  const claimed = copy();
  claimed.contentStatus = 'complete';
  assert.throws(() => parseAzkarContent(claimed), /marked complete/);
});

test('Evening and Before Sleep differ from Morning only in Dua 2 (Before Sleep also omits Dua 3)', () => {
  const sameText = (dua, base) =>
    dua.arabic === base.arabic && dua.translation === base.translation && dua.precedingText === base.precedingText && dua.reference === base.reference;
  evening.duas.forEach((dua, i) => assert.equal(sameText(dua, morning.duas[i]), i !== 1, `evening dua ${i + 1}`));
  beforeSleep.duas.forEach((dua, i) => {
    const base = morning.duas[i < 2 ? i : i + 1];
    assert.equal(sameText(dua, base), i !== 1, `beforeSleep dua ${i + 1}`);
  });
  assert.ok(evening.duas[1].arabic.startsWith('أَمْسَيْتُ'));
  assert.equal(beforeSleep.duas[1].arabic, 'اَللّٰهُمَّ بِاسْمِكَ أَمُوْتُ وَأَحْيَا');
  assert.equal(beforeSleep.duas[1].translation, 'O Allah, solely in Your Name I die and I live.');
});

test('Arabic is kept exactly as supplied, including the incomplete entries', () => {
  const text = JSON.stringify(RAW);
  assert.ok(!/Â|â€|Ã|\uFFFD/.test(text), 'no encoding damage');
  assert.ok(morning.duas[1].arabic.endsWith('إِلَّا ال'), 'Dua 2 is not completed by guessing');
  assert.equal(morning.duas[5].arabic, 'سُبْحَانَ ال');
  assert.equal(morning.duas[3].translation, 'Allah is sufficient for me.');
  assert.equal(morning.duas[4].arabic, 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ.');
  assert.ok(morning.duas[0].arabic.startsWith('اَللّٰهُ لَآ إِلٰهَ إِلَّا هُوَ الْحَىُّ الْقَيُّوْمُ'));
  assert.ok(morning.duas[0].arabic.endsWith('وَهُوَ الْعَلِىُّ الْعَظِيْمُ.'));
  assert.equal(morning.duas[8].translation, 'I seek Allah’s forgiveness and turn to Him in repentance.');
});

test('incomplete or ambiguous entries are flagged; no repeat targets or references are invented', () => {
  const flagged = morning.duas.filter((d) => d.contentStatus === 'needs-review').map((d) => d.order);
  assert.deepEqual(flagged, [2, 4, 6]);
  assert.deepEqual(evening.duas.filter((d) => d.contentStatus === 'needs-review').map((d) => d.order), [2, 3, 4, 6]);
  assert.deepEqual(beforeSleep.duas.filter((d) => d.contentStatus === 'needs-review').map((d) => d.id), ['beforeSleep-04', 'beforeSleep-06']);
  for (const category of content.categories) {
    assert.ok(category.duas.every((d) => d.repeatTarget === null), 'no repeat target was supplied');
    assert.deepEqual(category.duas.filter((d) => d.reference).map((d) => d.reference), ['2:255']);
    assert.equal(category.duas[0].precedingText, 'I seek the protection of Allah from the rejected Shayṭān.');
  }
  for (const bad of [
    (raw) => { raw.categories[0].duas[0].repeatTarget = 0; },
    (raw) => { raw.categories[0].duas[1].review = []; },
    (raw) => { raw.categories[0].duas[2].review = [{ field: 'arabic', issue: 'incomplete', note: 'x' }]; },
    (raw) => { raw.categories[1].id = 'night'; },
    (raw) => { raw.categories[0].duas[1].id = raw.categories[0].duas[0].id; },
    (raw) => { raw.categories[0].duas[0].arabic = 'no arabic letters'; },
  ]) {
    const raw = copy();
    bad(raw);
    assert.throws(() => parseAzkarContent(raw), /azkar\.json/);
  }
});

test('only Quran text has an authentic recitation; no other dua gets one or a device voice', () => {
  for (const category of content.categories) {
    category.duas.forEach((dua) => {
      assert.deepEqual(recitationFor(dua), dua.order === 1 && dua.id.endsWith('-01') ? { surah: 2, ayah: 255 } : null, `${dua.id}`);
    });
  }
});

test('the Quran API client plays Ayatul Kursi recitation, and nothing else outside Juz Amma', async () => {
  const asked = [];
  const client = createQuranApiClient({
    baseUrl: 'https://api.example',
    fetch: async (url) => {
      asked.push(String(url));
      const key = decodeURIComponent(String(url).split('/verses/')[1].split('/')[0]);
      return new Response(JSON.stringify({ data: { audio: { verseKey: key, audioUrl: `https://audio.example/${key}.mp3` } } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });
  assert.equal(await client.getAyahAudioUrl(2, 255, 7), 'https://audio.example/2:255.mp3');
  assert.equal(await client.getAyahAudioUrl(112, 1, 7), 'https://audio.example/112:1.mp3');
  for (const [surah, ayah] of [[2, 256], [2, 1], [3, 1], [112, 5]]) {
    await assert.rejects(client.getAyahAudioUrl(surah, ayah, 7), /There is no ayah/);
  }
  assert.equal(asked.length, 2, 'rejected verses never reach the network');
});

test('each dua keeps its own count for the day, and reset touches only that dua', () => {
  const day = '2026-12-13';
  let counts = createEmptyCounts('child-a');
  counts = incrementCount(counts, day, 'morning-01');
  counts = incrementCount(counts, day, 'morning-01');
  counts = incrementCount(counts, day, 'morning-02');
  assert.equal(countFor(counts, day, 'morning-01'), 2);
  assert.equal(countFor(counts, day, 'morning-02'), 1);
  assert.equal(countFor(counts, day, 'morning-03'), 0);
  assert.equal(countFor(counts, day, 'evening-01'), 0, 'categories are separate');
  const reset = resetCount(counts, day, 'morning-01');
  assert.equal(countFor(reset, day, 'morning-01'), 0);
  assert.equal(countFor(reset, day, 'morning-02'), 1);
  assert.equal(resetCount(reset, day, 'morning-01'), reset, 'resetting zero changes nothing');
  // A new day starts at zero; the earlier day is kept.
  assert.equal(countFor(counts, '2026-12-14', 'morning-01'), 0);
  assert.equal(countFor(incrementCount(counts, '2026-12-14', 'morning-01'), day, 'morning-01'), 2);
});

test('counts survive saving and loading, only for the same child', () => {
  let counts = createEmptyCounts('child-a');
  counts = incrementCount(counts, '2026-12-13', 'evening-05');
  counts = setPosition(counts, 'evening', 'evening-05');
  const saved = JSON.parse(JSON.stringify(counts));
  const loaded = parseCounts(saved, 'child-a');
  assert.equal(countFor(loaded, '2026-12-13', 'evening-05'), 1);
  assert.equal(loaded.position.evening, 'evening-05');
  assert.equal(parseCounts(saved, 'child-b'), null, "one child's counts never load for another");
  // Damaged entries are dropped, not trusted.
  saved.days['2026-12-13']['evening-06'] = -4;
  saved.days['not-a-day'] = { x: 1 };
  const cleaned = parseCounts(saved, 'child-a');
  assert.equal(countFor(cleaned, '2026-12-13', 'evening-06'), 0);
  assert.equal(cleaned.days['not-a-day'], undefined);
  // Only the last 14 days are kept.
  let many = createEmptyCounts('child-a');
  for (let d = 1; d <= 20; d++) many = incrementCount(many, `2026-11-${String(d).padStart(2, '0')}`, 'morning-01');
  assert.equal(Object.keys(many.days).length, 14);
  assert.equal(countFor(many, '2026-11-01', 'morning-01'), 0);
  assert.equal(countFor(many, '2026-11-20', 'morning-01'), 1);
});

test('the bird position comes only from the count', () => {
  assert.equal(gardenProgress(0, null), 0);
  assert.equal(gardenProgress(3, null), 3 / GARDEN_STEPS);
  assert.equal(gardenProgress(GARDEN_STEPS, null), 1);
  assert.equal(gardenProgress(40, null), 1, 'rests in the tree');
  assert.equal(gardenProgress(11, 33), 1 / 3, 'with a verified target');
  assert.equal(gardenProgress(33, 33), 1);
  assert.equal(gardenProgress(3, null), gardenProgress(3, null), 'the same every time');
});
