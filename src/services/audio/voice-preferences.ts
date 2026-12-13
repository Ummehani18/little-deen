import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The reading voice a parent chose for English and for Arabic, saved on this device.
 *
 * Only identifiers of voices the device reported are stored. A stored voice that is no longer
 * installed is ignored by voice selection, which then chooses automatically, so a stale choice
 * can never pick a voice in another language or fail silently.
 */
export type VoiceLanguage = 'en' | 'ar';
export type VoiceChoices = Partial<Record<VoiceLanguage, string>>;

const STORAGE_KEY = 'little-deen:voice-preferences:v1';

let choices: VoiceChoices = {};
let loaded: Promise<void> | null = null;
const listeners = new Set<(next: VoiceChoices) => void>();

function isChoices(value: unknown): value is VoiceChoices {
  if (typeof value !== 'object' || value === null) return false;
  return Object.entries(value).every(
    ([key, id]) => (key === 'en' || key === 'ar') && (id === undefined || (typeof id === 'string' && id.length > 0)),
  );
}

/** Reads the saved choices once. Safe to call many times. */
export function loadVoicePreferences(): Promise<void> {
  loaded ??= AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (isChoices(parsed)) {
        choices = parsed;
        for (const listener of listeners) listener(choices);
      }
    })
    .catch(() => undefined);
  return loaded;
}

export function getVoiceChoices(): VoiceChoices {
  return choices;
}

export function getPreferredVoice(language: VoiceLanguage): string | undefined {
  return choices[language];
}

/** `null` returns the language to automatic voice selection. */
export async function setPreferredVoice(language: VoiceLanguage, identifier: string | null): Promise<void> {
  const next = { ...choices };
  if (identifier) next[language] = identifier;
  else delete next[language];
  choices = next;
  for (const listener of listeners) listener(choices);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The choice still applies for this session.
  }
}

export function subscribeVoiceChoices(listener: (next: VoiceChoices) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
