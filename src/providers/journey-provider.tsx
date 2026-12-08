import type { PropsWithChildren } from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { readJourney, writeJourney } from '@/services/journey-storage';
import {
  createEmptyJourney,
  type ChildProfile,
  type JourneySnapshot,
  type ProfileInput,
} from '@/types/journey';

type JourneyStatus = 'loading' | 'ready' | 'error';
type JourneyUpdater = (current: JourneySnapshot) => JourneySnapshot;

type JourneyContextValue = {
  journey: JourneySnapshot;
  status: JourneyStatus;
  error: string | null;
  restore: () => Promise<void>;
  beginDemoSession: () => Promise<void>;
  signOut: () => Promise<void>;
  addProfile: (input: ProfileInput) => Promise<ChildProfile>;
  updateProfile: (id: string, input: ProfileInput) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  selectProfile: (id: string) => Promise<void>;
};

const JourneyContext = createContext<JourneyContextValue | null>(null);

function createProfileId(): string {
  return `child-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function validateProfileInput(input: ProfileInput): ProfileInput {
  const displayName = input.displayName.trim();
  if (!displayName) throw new Error('Add a display name for this profile.');
  if (displayName.length > 24) throw new Error('Use a display name of 24 characters or fewer.');
  if (!Number.isInteger(input.age) || input.age < 4 || input.age > 12) {
    throw new Error('Choose an age from 4 to 12.');
  }
  return { ...input, displayName };
}

export function JourneyProvider({ children }: PropsWithChildren) {
  const [journey, setJourney] = useState(createEmptyJourney);
  const [status, setStatus] = useState<JourneyStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const journeyRef = useRef(journey);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  const restore = useCallback(async () => {
    try {
      const savedJourney = await readJourney();
      journeyRef.current = savedJourney;
      setJourney(savedJourney);
      setError(null);
      setStatus('ready');
    } catch (restoreError) {
      setError(
        restoreError instanceof Error
          ? restoreError.message
          : 'Little Deen could not restore saved data.',
      );
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void readJourney()
      .then((savedJourney) => {
        if (!mounted) return;
        journeyRef.current = savedJourney;
        setJourney(savedJourney);
        setError(null);
        setStatus('ready');
      })
      .catch((restoreError: unknown) => {
        if (!mounted) return;
        setError(
          restoreError instanceof Error
            ? restoreError.message
            : 'Little Deen could not restore saved data.',
        );
        setStatus('error');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const commit = useCallback((updater: JourneyUpdater): Promise<JourneySnapshot> => {
    const operation = writeQueue.current.then(async () => {
      const nextJourney = updater(journeyRef.current);
      await writeJourney(nextJourney);
      journeyRef.current = nextJourney;
      setJourney(nextJourney);
      setError(null);
      return nextJourney;
    });
    writeQueue.current = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation.catch((writeError: unknown) => {
      setError(writeError instanceof Error ? writeError.message : 'This change could not be saved.');
      throw writeError;
    });
  }, []);

  const beginDemoSession = useCallback(async () => {
    await commit((current) => ({
      ...current,
      session: {
        mode: 'demo',
        parentId: 'local-demo-parent',
        startedAt: new Date().toISOString(),
      },
    }));
  }, [commit]);

  const signOut = useCallback(async () => {
    await commit((current) => ({
      ...current,
      session: null,
      selectedProfileId: null,
    }));
  }, [commit]);

  const addProfile = useCallback(
    async (input: ProfileInput) => {
      const validated = validateProfileInput(input);
      let createdProfile: ChildProfile | null = null;
      await commit((current) => {
        if (!current.session) throw new Error('Start a parent session before adding a profile.');
        const now = new Date().toISOString();
        createdProfile = {
          id: createProfileId(),
          parentId: current.session.parentId,
          ...validated,
          createdAt: now,
          updatedAt: now,
        };
        return { ...current, profiles: [...current.profiles, createdProfile] };
      });
      if (!createdProfile) throw new Error('The child profile could not be created.');
      return createdProfile;
    },
    [commit],
  );

  const updateProfile = useCallback(
    async (id: string, input: ProfileInput) => {
      const validated = validateProfileInput(input);
      await commit((current) => {
        if (!current.session) throw new Error('Start a parent session before editing a profile.');
        if (!current.profiles.some((profile) => profile.id === id)) {
          throw new Error('This child profile could not be found.');
        }
        return {
          ...current,
          profiles: current.profiles.map((profile) =>
            profile.id === id
              ? { ...profile, ...validated, updatedAt: new Date().toISOString() }
              : profile,
          ),
        };
      });
    },
    [commit],
  );

  const deleteProfile = useCallback(
    async (id: string) => {
      await commit((current) => {
        if (!current.session) throw new Error('Start a parent session before deleting a profile.');
        if (!current.profiles.some((profile) => profile.id === id)) {
          throw new Error('This child profile could not be found.');
        }
        return {
          ...current,
          profiles: current.profiles.filter((profile) => profile.id !== id),
          selectedProfileId: current.selectedProfileId === id ? null : current.selectedProfileId,
        };
      });
    },
    [commit],
  );

  const selectProfile = useCallback(
    async (id: string) => {
      await commit((current) => {
        if (!current.session) throw new Error('Start a parent session before choosing a profile.');
        const profile = current.profiles.find((candidate) => candidate.id === id);
        if (!profile || profile.parentId !== current.session.parentId) {
          throw new Error('This child profile could not be found.');
        }
        return { ...current, selectedProfileId: id };
      });
    },
    [commit],
  );

  const value = useMemo(
    () => ({
      journey,
      status,
      error,
      restore,
      beginDemoSession,
      signOut,
      addProfile,
      updateProfile,
      deleteProfile,
      selectProfile,
    }),
    [
      journey,
      status,
      error,
      restore,
      beginDemoSession,
      signOut,
      addProfile,
      updateProfile,
      deleteProfile,
      selectProfile,
    ],
  );

  return <JourneyContext.Provider value={value}>{children}</JourneyContext.Provider>;
}

export function useJourney(): JourneyContextValue {
  const context = useContext(JourneyContext);
  if (!context) throw new Error('useJourney must be used within JourneyProvider.');
  return context;
}
