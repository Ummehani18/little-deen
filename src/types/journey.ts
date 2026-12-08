export const JOURNEY_SCHEMA_VERSION = 1;

export type AvatarId = 'moon' | 'star' | 'lantern' | 'book' | 'garden' | 'arch';

export type DemoParentSession = {
  mode: 'demo';
  parentId: 'local-demo-parent';
  startedAt: string;
};

export type ChildProfile = {
  id: string;
  parentId: DemoParentSession['parentId'];
  displayName: string;
  age: number;
  avatarId: AvatarId;
  createdAt: string;
  updatedAt: string;
};

export type ProfileInput = Pick<ChildProfile, 'displayName' | 'age' | 'avatarId'>;

export type JourneySnapshot = {
  schemaVersion: typeof JOURNEY_SCHEMA_VERSION;
  session: DemoParentSession | null;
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
