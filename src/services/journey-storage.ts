import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createEmptyJourney,
  JOURNEY_SCHEMA_VERSION,
  type AvatarId,
  type ChildProfile,
  type JourneySnapshot,
} from '@/types/journey';

const JOURNEY_STORAGE_KEY = 'little-deen:journey:v1';
const AVATAR_IDS = new Set<AvatarId>(['moon', 'star', 'lantern', 'book', 'garden', 'arch']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isChildProfile(value: unknown): value is ChildProfile {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    value.parentId === 'local-demo-parent' &&
    typeof value.displayName === 'string' &&
    value.displayName.trim().length > 0 &&
    typeof value.age === 'number' &&
    Number.isInteger(value.age) &&
    value.age >= 4 &&
    value.age <= 12 &&
    typeof value.avatarId === 'string' &&
    AVATAR_IDS.has(value.avatarId as AvatarId) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  );
}

function isJourneySnapshot(value: unknown): value is JourneySnapshot {
  if (!isRecord(value) || value.schemaVersion !== JOURNEY_SCHEMA_VERSION) return false;
  if (value.session !== null) {
    if (
      !isRecord(value.session) ||
      value.session.mode !== 'demo' ||
      value.session.parentId !== 'local-demo-parent' ||
      typeof value.session.startedAt !== 'string'
    ) {
      return false;
    }
  }
  if (!Array.isArray(value.profiles) || !value.profiles.every(isChildProfile)) return false;
  if (value.selectedProfileId !== null && typeof value.selectedProfileId !== 'string') return false;
  if (
    typeof value.selectedProfileId === 'string' &&
    !value.profiles.some((profile) => profile.id === value.selectedProfileId)
  ) {
    return false;
  }
  return true;
}

export async function readJourney(): Promise<JourneySnapshot> {
  let serialized: string | null;
  try {
    serialized = await AsyncStorage.getItem(JOURNEY_STORAGE_KEY);
  } catch {
    throw new Error('Little Deen could not read saved profiles on this device.');
  }

  if (serialized === null) return createEmptyJourney();

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error('Saved Little Deen data could not be read. Nothing was deleted.');
  }

  if (!isJourneySnapshot(parsed)) {
    throw new Error('Saved Little Deen data has an unsupported format. Nothing was deleted.');
  }

  return parsed;
}

export async function writeJourney(journey: JourneySnapshot): Promise<void> {
  try {
    await AsyncStorage.setItem(JOURNEY_STORAGE_KEY, JSON.stringify(journey));
  } catch {
    throw new Error('Little Deen could not save this change on the device.');
  }
}
