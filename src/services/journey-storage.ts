import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  createEmptyJourney,
  JOURNEY_SCHEMA_VERSION,
  type AvatarId,
  type ChildProfile,
  type JourneySnapshot,
} from '@/types/journey';

export type JourneyStorageOwner =
  | { mode: 'demo'; parentId: 'local-demo-parent' }
  | { mode: 'google'; parentId: string };

export const DEMO_JOURNEY_OWNER = {
  mode: 'demo',
  parentId: 'local-demo-parent',
} as const satisfies JourneyStorageOwner;

const LEGACY_DEMO_STORAGE_KEY = 'little-deen:journey:v1';
const GOOGLE_STORAGE_PREFIX = 'little-deen:journey:v2:google:';
const AVATAR_IDS = new Set<AvatarId>([
  'boy',
  'girl',
  // Saved by earlier versions of the app.
  'moon',
  'star',
  'lantern',
  'book',
  'garden',
  'arch',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getStorageKey(owner: JourneyStorageOwner): string {
  if (owner.mode === 'demo') return LEGACY_DEMO_STORAGE_KEY;
  return `${GOOGLE_STORAGE_PREFIX}${encodeURIComponent(owner.parentId)}`;
}

function isSessionForOwner(value: unknown, owner: JourneyStorageOwner): boolean {
  if (!isRecord(value) || typeof value.startedAt !== 'string') return false;

  if (owner.mode === 'demo') {
    return value.mode === 'demo' && value.parentId === 'local-demo-parent';
  }

  return (
    value.mode === 'google' &&
    value.parentId === owner.parentId &&
    (value.email === undefined || typeof value.email === 'string') &&
    (value.displayName === undefined || typeof value.displayName === 'string')
  );
}

function isChildProfile(value: unknown, owner: JourneyStorageOwner): value is ChildProfile {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    value.parentId === owner.parentId &&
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

function isJourneySnapshot(value: unknown, owner: JourneyStorageOwner): value is JourneySnapshot {
  if (!isRecord(value) || value.schemaVersion !== JOURNEY_SCHEMA_VERSION) return false;
  if (value.session !== null && !isSessionForOwner(value.session, owner)) return false;
  if (!Array.isArray(value.profiles) || !value.profiles.every((profile) => isChildProfile(profile, owner))) {
    return false;
  }
  if (value.selectedProfileId !== null && typeof value.selectedProfileId !== 'string') return false;
  if (
    typeof value.selectedProfileId === 'string' &&
    !value.profiles.some((profile) => profile.id === value.selectedProfileId)
  ) {
    return false;
  }
  return true;
}

export async function readJourneyFor(owner: JourneyStorageOwner): Promise<JourneySnapshot> {
  let serialized: string | null;
  try {
    serialized = await AsyncStorage.getItem(getStorageKey(owner));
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

  if (!isJourneySnapshot(parsed, owner)) {
    throw new Error('Saved Little Deen data has an unsupported format. Nothing was deleted.');
  }

  return parsed;
}

export async function writeJourneyFor(
  owner: JourneyStorageOwner,
  journey: JourneySnapshot,
): Promise<void> {
  if (!isJourneySnapshot(journey, owner)) {
    throw new Error('This family profile data does not match the active parent account.');
  }

  try {
    await AsyncStorage.setItem(getStorageKey(owner), JSON.stringify(journey));
  } catch {
    throw new Error('Little Deen could not save this change on the device.');
  }
}

export async function clearDemoSession(): Promise<void> {
  const demoJourney = await readJourneyFor(DEMO_JOURNEY_OWNER);
  if (!demoJourney.session && !demoJourney.selectedProfileId) return;

  await writeJourneyFor(DEMO_JOURNEY_OWNER, {
    ...demoJourney,
    session: null,
    selectedProfileId: null,
  });
}
