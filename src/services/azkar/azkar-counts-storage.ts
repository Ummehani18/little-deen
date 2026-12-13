import AsyncStorage from '@react-native-async-storage/async-storage';

import { createEmptyCounts, parseCounts, type AzkarCounts } from './azkar-counts';

/**
 * Local storage for each child's Daily Azkar counts, next to their learning progress
 * (`progress-storage.ts`) and following the same rules: on this device only, and separate for
 * every parent account and every child.
 */
function countsKey(ownerKey: string, childId: string): string {
  return `little-deen:azkar-counts:v1:${ownerKey}:${encodeURIComponent(childId)}`;
}

export async function readAzkarCounts(ownerKey: string, childId: string): Promise<AzkarCounts> {
  const serialized = await AsyncStorage.getItem(countsKey(ownerKey, childId));
  if (serialized === null) return createEmptyCounts(childId);
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    parsed = null;
  }
  return parseCounts(parsed, childId) ?? createEmptyCounts(childId);
}

export async function writeAzkarCounts(ownerKey: string, counts: AzkarCounts): Promise<void> {
  await AsyncStorage.setItem(countsKey(ownerKey, counts.childId), JSON.stringify(counts));
}

export async function removeAzkarCounts(ownerKey: string, childId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(countsKey(ownerKey, childId));
  } catch {
    // The profile is already gone. Leftover counts are harmless.
  }
}
