import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createEmptyProgress,
  parseProgress,
  type ProgressSnapshot,
} from '@/services/progress/progress-model';

/**
 * Local storage for each child's learning progress. It sits next to the existing profile
 * storage and follows the same rules: data stays on this device, and each parent account (or
 * the demo parent) keeps its own children's data. Nothing here is sent anywhere.
 */
function progressKey(ownerKey: string, childId: string): string {
  return `little-deen:progress:v1:${ownerKey}:${encodeURIComponent(childId)}`;
}

export async function readProgress(ownerKey: string, childId: string): Promise<ProgressSnapshot> {
  const key = progressKey(ownerKey, childId);
  let serialized: string | null;
  try {
    serialized = await AsyncStorage.getItem(key);
  } catch {
    throw new Error('Little Deen could not read saved progress on this device.');
  }
  if (serialized === null) return createEmptyProgress(childId);

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    parsed = null;
  }
  const snapshot = parseProgress(parsed, childId);
  if (snapshot) return snapshot;

  // Unreadable or from an unknown version. Keep a copy instead of overwriting it, then start fresh.
  try {
    await AsyncStorage.setItem(`${key}:unreadable`, serialized);
  } catch {
    // Keeping the copy is best effort.
  }
  return createEmptyProgress(childId);
}

export async function writeProgress(ownerKey: string, snapshot: ProgressSnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(progressKey(ownerKey, snapshot.childId), JSON.stringify(snapshot));
  } catch {
    throw new Error('Little Deen could not save progress on this device.');
  }
}

export async function removeProgress(ownerKey: string, childId: string): Promise<void> {
  const key = progressKey(ownerKey, childId);
  try {
    await AsyncStorage.multiRemove([key, `${key}:unreadable`]);
  } catch {
    // The profile is already gone. Leftover progress is harmless.
  }
}
