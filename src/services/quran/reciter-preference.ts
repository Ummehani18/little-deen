import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * The chosen Quran reciter, saved on this device next to the reading-voice choice
 * (`voice-preferences.ts`). It is a household setting: the Parent Dashboard and the Surah screen
 * change the same value, and it holds no child data, so no child's progress is shared through it.
 */
const STORAGE_KEY = 'little-deen:quran-reciter:v1';

let chosen: number | null = null;
let loaded: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** Reads the saved reciter once. Safe to call many times. */
export function loadReciterPreference(): Promise<void> {
  loaded ??= AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      const id = typeof parsed === 'object' && parsed !== null ? (parsed as { reciterId?: unknown }).reciterId : undefined;
      if (Number.isInteger(id) && (id as number) > 0) {
        chosen = id as number;
        notify();
      }
    })
    .catch(() => undefined);
  return loaded;
}

export function getReciterChoice(): number | null {
  return chosen;
}

export async function setReciterChoice(reciterId: number): Promise<void> {
  if (!Number.isInteger(reciterId) || reciterId <= 0) return;
  chosen = reciterId;
  notify();
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ reciterId }));
  } catch {
    // The choice still applies for this session.
  }
}

export function subscribeReciterChoice(listener: () => void): () => void {
  listeners.add(listener);
  void loadReciterPreference();
  return () => {
    listeners.delete(listener);
  };
}
