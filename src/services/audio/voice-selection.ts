/**
 * Choosing a device voice for text to speech. Pure functions, so they can be tested without a
 * device. Voice identifiers are never hardcoded: they always come from the list the device
 * reports at run time.
 */

/**
 * What a piece of text is written in.
 * - `ar`: Arabic script. Needs an Arabic voice.
 * - `en`: English. Needs an English voice.
 * - `transliteration`: Arabic words written in Latin letters. It is read with an English voice,
 *   and the screen says so. There is no "transliteration" language on any device.
 */
export type SpeechLanguage = 'ar' | 'en' | 'transliteration';

export type VoiceInfo = {
  identifier: string;
  /** A BCP 47 tag as the device reports it, for example `ar-SA` or `en_GB`. */
  language: string;
  name: string;
  quality?: string;
};

/** The voice language a piece of text needs. */
export function voiceLanguageFor(language: SpeechLanguage): 'ar' | 'en' {
  return language === 'ar' ? 'ar' : 'en';
}

export function languageLabel(language: SpeechLanguage): string {
  if (language === 'ar') return 'Arabic';
  if (language === 'transliteration') return 'English (for the transliteration)';
  return 'English';
}

/** `en_GB`, `EN-gb` and `en-GB` are the same language. Returns the lower-case primary subtag. */
export function primarySubtag(tag: string): string {
  return tag.trim().replace(/_/g, '-').split('-')[0]!.toLowerCase();
}

/** `en_gb` → `en-GB`, so device tags can be compared. */
export function normaliseTag(tag: string): string {
  const parts = tag.trim().replace(/_/g, '-').split('-');
  return parts
    .map((part, index) => (index === 0 ? part.toLowerCase() : part.length === 2 ? part.toUpperCase() : part))
    .join('-');
}

export type VoicePreferences = {
  /**
   * A voice the parent chose for this language. Used only if it is still installed and is in
   * the requested language; otherwise the automatic choice applies.
   */
  preferredIdentifier?: string;
  /**
   * Locales to try first, in order, for example the device locale (`en-GB`). Only entries in
   * the requested language are used, so an English preference never picks an Arabic voice.
   */
  preferredLocales?: readonly string[];
};

/**
 * The best installed voice for the text, or null when the device has none in that language.
 * It never falls back to a voice in a different language.
 *
 * Ranking, within the requested language only:
 *  0. the voice the parent chose, if it is installed,
 *  1. an exact match for a preferred locale (the device's own locale first),
 *  2. an enhanced voice,
 *  3. the order the device reports.
 */
export function pickVoice(
  voices: readonly VoiceInfo[],
  language: SpeechLanguage,
  { preferredLocales = [], preferredIdentifier }: VoicePreferences = {},
): VoiceInfo | null {
  const wanted = voiceLanguageFor(language);
  const matching = voices.filter(
    (voice) => typeof voice.identifier === 'string' && voice.identifier.length > 0 && primarySubtag(voice.language) === wanted,
  );
  if (matching.length === 0) return null;
  if (preferredIdentifier) {
    const chosen = matching.find((voice) => voice.identifier === preferredIdentifier);
    if (chosen) return chosen;
  }
  const locales = preferredLocales.map(normaliseTag).filter((tag) => primarySubtag(tag) === wanted);
  const rank = (voice: VoiceInfo) => {
    const tag = normaliseTag(voice.language);
    const localeIndex = locales.indexOf(tag);
    return [localeIndex === -1 ? locales.length : localeIndex, voice.quality === 'Enhanced' ? 0 : 1];
  };
  return [...matching].sort((a, b) => {
    const [la, qa] = rank(a);
    const [lb, qb] = rank(b);
    return la - lb || qa - qb;
  })[0]!;
}

export function missingVoiceMessage(language: SpeechLanguage): string {
  const label = language === 'ar' ? 'Arabic' : 'English';
  return `No ${label} voice is installed on this device, so this text cannot be read aloud. You can add a ${label} voice in the device's text-to-speech settings.`;
}
