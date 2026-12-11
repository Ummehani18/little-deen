export const JOURNEY_SCHEMA_VERSION = 1;

/** Avatars a parent can choose today. */
export type SelectableAvatarId = 'boy' | 'girl';

/**
 * Earlier versions offered six decorative avatars. Profiles saved with those ids stay valid and
 * keep their avatar, so no data migration is needed.
 */
export type LegacyAvatarId = 'moon' | 'star' | 'lantern' | 'book' | 'garden' | 'arch';

export type AvatarId = SelectableAvatarId | LegacyAvatarId;

export const MIN_CHILD_AGE = 4;
export const MAX_CHILD_AGE = 12;

export type DemoParentSession = {
  mode: 'demo';
  parentId: 'local-demo-parent';
  startedAt: string;
};

export type GoogleParentSession = {
  mode: 'google';
  /** Stable Google subject identifier. This app uses it only for local storage namespacing. */
  parentId: string;
  email?: string;
  displayName?: string;
  startedAt: string;
};

export type ParentSession = DemoParentSession | GoogleParentSession;

export type ChildProfile = {
  id: string;
  parentId: string;
  displayName: string;
  age: number;
  avatarId: AvatarId;
  createdAt: string;
  updatedAt: string;
};

export type ProfileInput = Pick<ChildProfile, 'displayName' | 'age' | 'avatarId'>;

export type JourneySnapshot = {
  schemaVersion: typeof JOURNEY_SCHEMA_VERSION;
  session: ParentSession | null;
  profiles: ChildProfile[];
  selectedProfileId: string | null;
};

export function createEmptyJourney(): JourneySnapshot {
  return {
    schemaVersion: JOURNEY_SCHEMA_VERSION,
    session: null,
    profiles: [],
    selectedProfileId: null,
  };
}

export function getSelectedProfile(journey: JourneySnapshot): ChildProfile | null {
  if (!journey.selectedProfileId) return null;
  return journey.profiles.find((profile) => profile.id === journey.selectedProfileId) ?? null;
}
