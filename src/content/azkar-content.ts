/**
 * The Daily Azkar content model. `azkar.json` is the only source of the duas; this file only
 * checks and types it. Nothing here adds, completes or corrects any text.
 *
 * No imports, so `node --test` can check the JSON with exactly the same rules as the app.
 */
export type AzkarJsonCategoryId = 'morning' | 'evening' | 'beforeSleep';

export type DuaReviewIssue = {
  field: 'arabic' | 'translation' | 'category' | 'order';
  issue: 'incomplete' | 'ambiguous' | 'confirm';
  note: string;
};

export type Dua = {
  id: string;
  order: number;
  title: string | null;
  /** Said before the dua, for example the protection phrase before Ayatul Kursi. */
  precedingText: string | null;
  arabic: string;
  translation: string;
  reference: string | null;
  /** A verified number of repetitions, or null when none was supplied. Never guessed. */
  repeatTarget: number | null;
  /** Quran text is never read by the device voice. */
  containsQuran: boolean;
  contentStatus: 'as-supplied' | 'needs-review';
  review: DuaReviewIssue[];
};

export type AzkarJsonCategory = { id: AzkarJsonCategoryId; title: string; duas: Dua[] };

export type AzkarContent = {
  version: number;
  contentStatus: 'complete' | 'incomplete';
  expectedDuaCount: number;
  openQuestions: string[];
  categories: AzkarJsonCategory[];
};

const CATEGORY_IDS: readonly AzkarJsonCategoryId[] = ['morning', 'evening', 'beforeSleep'];
const FIELDS = new Set(['arabic', 'translation', 'category', 'order']);
const ISSUES = new Set(['incomplete', 'ambiguous', 'confirm']);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';
const optionalText = (value: unknown): value is string | null => value === null || text(value);

function fail(where: string, problem: string): never {
  throw new Error(`azkar.json: ${where}: ${problem}`);
}

function parseDua(raw: unknown, where: string): Dua {
  if (!isRecord(raw)) fail(where, 'not an object');
  if (!text(raw.id)) fail(where, 'missing id');
  if (!Number.isInteger(raw.order) || (raw.order as number) < 1) fail(where, 'order must be a positive whole number');
  if (!optionalText(raw.title)) fail(where, 'title must be text or null');
  if (!optionalText(raw.precedingText)) fail(where, 'precedingText must be text or null');
  if (!text(raw.arabic)) fail(where, 'missing Arabic');
  if (!/[\u0600-\u06FF]/.test(raw.arabic)) fail(where, 'the Arabic contains no Arabic letters');
  if (!text(raw.translation)) fail(where, 'missing translation');
  if (!optionalText(raw.reference)) fail(where, 'reference must be text or null');
  if (raw.repeatTarget !== null && !(Number.isInteger(raw.repeatTarget) && (raw.repeatTarget as number) > 0)) {
    fail(where, 'repeatTarget must be a positive whole number or null');
  }
  if (typeof raw.containsQuran !== 'boolean') fail(where, 'containsQuran must be true or false');
  if (raw.contentStatus !== 'as-supplied' && raw.contentStatus !== 'needs-review') fail(where, 'unknown contentStatus');
  if (!Array.isArray(raw.review)) fail(where, 'review must be a list');
  const review = raw.review.map((entry, index) => {
    if (!isRecord(entry) || !FIELDS.has(entry.field as string) || !ISSUES.has(entry.issue as string) || !text(entry.note)) {
      fail(`${where} review ${index + 1}`, 'needs a known field, a known issue and a note');
    }
    return { field: entry.field, issue: entry.issue, note: entry.note } as DuaReviewIssue;
  });
  if (raw.contentStatus === 'needs-review' && review.length === 0) fail(where, 'needs-review without a review note');
  if (raw.contentStatus === 'as-supplied' && review.length > 0) fail(where, 'review notes on an entry marked as-supplied');
  return {
    id: raw.id,
    order: raw.order as number,
    title: raw.title as string | null,
    precedingText: raw.precedingText as string | null,
    arabic: raw.arabic,
    translation: raw.translation,
    reference: raw.reference as string | null,
    repeatTarget: raw.repeatTarget as number | null,
    containsQuran: raw.containsQuran,
    contentStatus: raw.contentStatus,
    review,
  };
}

/** Checks the whole file. Any problem throws, so broken content never reaches a child. */
export function parseAzkarContent(raw: unknown): AzkarContent {
  if (!isRecord(raw)) fail('file', 'not an object');
  if (!Number.isInteger(raw.version)) fail('file', 'missing version');
  if (raw.contentStatus !== 'complete' && raw.contentStatus !== 'incomplete') fail('file', 'unknown contentStatus');
  if (!Number.isInteger(raw.expectedDuaCount)) fail('file', 'missing expectedDuaCount');
  if (!Array.isArray(raw.openQuestions) || !raw.openQuestions.every(text)) fail('file', 'openQuestions must be a list of text');
  if (!Array.isArray(raw.categories)) fail('file', 'missing categories');
  const categories = raw.categories.map((category, index) => {
    const where = `category ${index + 1}`;
    if (!isRecord(category) || category.id !== CATEGORY_IDS[index]) fail(where, `must be "${CATEGORY_IDS[index]}"`);
    if (!text(category.title)) fail(where, 'missing title');
    if (!Array.isArray(category.duas) || category.duas.length === 0) fail(where, 'has no duas');
    const duas = category.duas.map((dua, position) => parseDua(dua, `${category.id} dua ${position + 1}`));
    const ids = new Set(duas.map((dua) => dua.id));
    if (ids.size !== duas.length) fail(where, 'two duas share an id');
    if (!duas.every((dua, position) => dua.order === position + 1)) fail(where, 'duas must be in order 1, 2, 3 …');
    return { id: category.id as AzkarJsonCategoryId, title: category.title, duas };
  });
  if (categories.length !== CATEGORY_IDS.length) fail('file', 'must have exactly the morning, evening and beforeSleep categories');
  const complete = categories.every(
    (category) => category.duas.length === raw.expectedDuaCount && category.duas.every((dua) => dua.contentStatus === 'as-supplied'),
  );
  // The file may never call itself complete when entries are missing or under review.
  if (raw.contentStatus === 'complete' && !complete) fail('file', 'marked complete, but entries are missing or need review');
  return {
    version: raw.version as number,
    contentStatus: raw.contentStatus,
    expectedDuaCount: raw.expectedDuaCount as number,
    openQuestions: raw.openQuestions as string[],
    categories,
  };
}

/**
 * The Quran verse whose authentic recitation is this dua, or null. Only a dua that is Quran text
 * with a plain `surah:ayah` reference has one. Every other dua has no authentic recitation source
 * yet, and the device voice is never used for any Arabic.
 */
export function recitationFor(dua: Dua): { surah: number; ayah: number } | null {
  if (!dua.containsQuran || dua.reference === null) return null;
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(dua.reference.trim());
  return match ? { surah: Number(match[1]), ayah: Number(match[2]) } : null;
}

/** The route name of each JSON category. The routes keep their existing names. */
export const ROUTE_FOR_CATEGORY: Record<AzkarJsonCategoryId, string> = {
  morning: 'morning',
  evening: 'evening',
  beforeSleep: 'before-sleeping',
};

export function categoryForRoute(content: AzkarContent, route: string): AzkarJsonCategory | undefined {
  return content.categories.find((category) => ROUTE_FOR_CATEGORY[category.id] === route);
}
