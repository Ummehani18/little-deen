import type { AudioSource } from '@/services/audio/audio-service';
import { getTestHooks } from '@/testing/test-hooks';

/**
 * Daily Azkar content model and data.
 *
 * The four categories exist, but they hold NO Azkar yet. The Arabic wording, transliteration,
 * meaning, number of repetitions, audio and source for every Dhikr must come from verified
 * material and be added to `AZKAR_CONTENT` below. Nothing in the app invents or fills these in.
 *
 * To add a Dhikr, add an object to the right category list, for example:
 *
 *   {
 *     id: 'first-dhikr',
 *     title: 'Name of the Dhikr',
 *     arabic: '…',
 *     transliteration: '…',
 *     meaning: '…',
 *     repetitions: 3,
 *     containsQuran: false,
 *     audio: require('../assets/audio/azkar/first-dhikr.mp3'),
 *     source: 'Where it comes from (book and number)',
 *   }
 *
 * No screen needs to change. The lists, counter, tree and progress pick it up automatically.
 */
export type AzkarCategoryId = 'morning' | 'evening' | 'after-salah' | 'before-sleeping';

export type AzkarCategory = {
  id: AzkarCategoryId;
  title: string;
  description: string;
  /**
   * False hides the category from the Daily Azkar list. Its content, route and progress stay
   * in place, so setting it back to true restores the category.
   */
  visible: boolean;
};

export type AzkarItem = {
  id: string;
  title: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  /** The prescribed number of repetitions. 1 when the Dhikr is said once. */
  repetitions: number;
  /** A verified recording, or null when none has been supplied. */
  audio: AudioSource | null;
  /** The source or reference for the wording and the count. */
  source: string;
  /**
   * True when the Arabic is Quran text, for example Ayat al-Kursi or the last three Surahs. The
   * Arabic of such a Dhikr is never read by the device voice: only a verified recording may be
   * played. Every item must set this, so it cannot be forgotten.
   */
  containsQuran: boolean;
  /**
   * Approved spoken forms for the device voice, if any have been checked. Each section is read
   * on its own; the screen always shows the original text. Leave a section out rather than
   * guessing a phonetic spelling.
   */
  spokenText?: Partial<Record<'title' | 'arabic' | 'transliteration' | 'meaning', string>>;
};

export const AZKAR_CATEGORIES: readonly AzkarCategory[] = [
  { id: 'morning', title: 'Morning Azkar', description: 'Remembering Allah at the start of the day.', visible: true },
  { id: 'evening', title: 'Evening Azkar', description: 'Remembering Allah as the day ends.', visible: true },
  // Hidden for now; set visible to true to bring it back.
  { id: 'after-salah', title: 'After Salah', description: 'Remembrance after the prayer.', visible: false },
  { id: 'before-sleeping', title: 'Before Sleep', description: 'Remembrance at bedtime.', visible: true },
];

/** The categories shown on the Daily Azkar screen, in order. */
export const VISIBLE_AZKAR_CATEGORIES: readonly AzkarCategory[] = AZKAR_CATEGORIES.filter((category) => category.visible);

/** Verified content goes here. It is intentionally empty for now. */
export const AZKAR_CONTENT: Record<AzkarCategoryId, readonly AzkarItem[]> = {
  morning: [],
  evening: [],
  'after-salah': [],
  'before-sleeping': [],
};

export function getAzkarCategory(id: string): AzkarCategory | undefined {
  return AZKAR_CATEGORIES.find((category) => category.id === id);
}

/** Only the automated test bundle can supply fake items. See `src/testing/test-hooks.ts`. */
function testItems(categoryId: AzkarCategoryId): readonly AzkarItem[] | undefined {
  return getTestHooks()?.azkar?.[categoryId];
}

export function getAzkarItems(categoryId: AzkarCategoryId): readonly AzkarItem[] {
  const fromTests = testItems(categoryId);
  if (fromTests && fromTests.length > 0) return fromTests;
  return AZKAR_CONTENT[categoryId];
}

export function getAzkarItem(categoryId: AzkarCategoryId, itemId: string): AzkarItem | undefined {
  return getAzkarItems(categoryId).find((item) => item.id === itemId);
}
