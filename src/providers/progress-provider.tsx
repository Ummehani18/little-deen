import type { PropsWithChildren } from 'react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';

import { useJourney } from '@/providers/journey-provider';
import { removeAzkarCounts } from '@/services/azkar/azkar-counts-storage';
import { ownerKeyFor } from '@/services/owner-key';
import { readProgress, removeProgress, writeProgress } from '@/services/progress-storage';
import {
  createEmptyProgress,
  recordAyahPracticed,
  recordDhikrSession,
  recordLearnCompletion,
  recordReadingPosition,
  type AyahPracticeResult,
  type DhikrSessionInput,
  type LearnCompletion,
  type ProgressSnapshot,
  type RewardResult,
} from '@/services/progress/progress-model';
import { addUsageSession } from '@/services/progress/usage-model';

type ProgressStatus = 'none' | 'loading' | 'ready' | 'error';

type ProgressContextValue = {
  /** The selected child's progress. Empty while loading or when no child is selected. */
  progress: ProgressSnapshot;
  childId: string | null;
  status: ProgressStatus;
  error: string | null;
  completeLearn: (completion: LearnCompletion) => Promise<RewardResult>;
  saveDhikrSession: (input: DhikrSessionInput) => Promise<RewardResult>;
  saveAyahPracticed: (input: {
    surah: number;
    ayah: number;
    ayahCount: number;
    title: string;
  }) => Promise<AyahPracticeResult>;
  /** Remembers the ayah the child is on. Never earns Dates. */
  saveReadingPosition: (input: { surah: number; ayah: number; ayahCount: number }) => Promise<void>;
  recordUsage: (start: Date, end: Date) => Promise<void>;
  /** Removes a deleted profile's saved progress. */
  deleteChildProgress: (childId: string) => Promise<void>;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

const USAGE_CHECKPOINT_MS = 30_000;
const EMPTY = createEmptyProgress('');

type LoadState = { key: string; snapshot: ProgressSnapshot; status: 'ready' | 'error'; error: string | null };

export function ProgressProvider({ children }: PropsWithChildren) {
  const { journey } = useJourney();
  const ownerKey = ownerKeyFor(journey.session);
  const selectedId = ownerKey ? journey.selectedProfileId : null;
  const activeChildId =
    selectedId && journey.profiles.some((profile) => profile.id === selectedId) ? selectedId : null;
  const key = ownerKey && activeChildId ? `${ownerKey}|${activeChildId}` : null;

  // What has been loaded so far. It is only trusted when its key matches the selected child, so
  // switching children never shows or saves another child's data.
  const [loaded, setLoaded] = useState<LoadState | null>(null);
  const keyRef = useRef<string | null>(null);
  const loadedKeyRef = useRef<string | null>(null);
  const snapshotRef = useRef<ProgressSnapshot>(EMPTY);
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    keyRef.current = key;
    loadedKeyRef.current = null;
    snapshotRef.current = EMPTY;
    if (!ownerKey || !activeChildId || !key) return;
    readProgress(ownerKey, activeChildId).then(
      (snapshot) => {
        if (cancelled) return;
        snapshotRef.current = snapshot;
        loadedKeyRef.current = key;
        setLoaded({ key, snapshot, status: 'ready', error: null });
      },
      (readError: unknown) => {
        if (cancelled) return;
        const snapshot = createEmptyProgress(activeChildId);
        snapshotRef.current = snapshot;
        // Saving stays off after a read error, so unreadable data is never overwritten.
        setLoaded({
          key,
          snapshot,
          status: 'error',
          error: readError instanceof Error ? readError.message : 'Saved progress could not be read.',
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, ownerKey, activeChildId]);

  const current = loaded && loaded.key === key ? loaded : null;
  const status: ProgressStatus = key === null ? 'none' : current ? current.status : 'loading';
  const emptyForChild = useMemo(
    () => (activeChildId ? createEmptyProgress(activeChildId) : EMPTY),
    [activeChildId],
  );
  const snapshot = current ? current.snapshot : emptyForChild;

  /** Applies a change to the latest snapshot and saves it. Changes are applied one at a time. */
  const apply = useCallback(
    <T extends { snapshot: ProgressSnapshot }>(change: (latest: ProgressSnapshot) => T): Promise<T> => {
      const operation = writeQueue.current.then(async () => {
        const startedFor = keyRef.current;
        if (!startedFor || !ownerKey || loadedKeyRef.current !== startedFor) {
          throw new Error('Progress is not ready yet. Please try again in a moment.');
        }
        const latest = snapshotRef.current;
        const result = change(latest);
        if (result.snapshot !== latest) {
          await writeProgress(ownerKey, result.snapshot);
          if (keyRef.current === startedFor) {
            snapshotRef.current = result.snapshot;
            setLoaded((existing) =>
              existing && existing.key === startedFor
                ? { ...existing, snapshot: result.snapshot, error: null }
                : existing,
            );
          }
        }
        return result;
      });
      writeQueue.current = operation.then(
        () => undefined,
        () => undefined,
      );
      return operation;
    },
    [ownerKey],
  );

  const completeLearn = useCallback(
    (completion: LearnCompletion) => apply((latest) => recordLearnCompletion(latest, completion, new Date())),
    [apply],
  );
  const saveDhikrSession = useCallback(
    (input: DhikrSessionInput) => apply((latest) => recordDhikrSession(latest, input, new Date())),
    [apply],
  );
  const saveAyahPracticed = useCallback(
    (input: { surah: number; ayah: number; ayahCount: number; title: string }) =>
      apply((latest) => recordAyahPracticed(latest, input, new Date())),
    [apply],
  );
  const saveReadingPosition = useCallback(
    async (input: { surah: number; ayah: number; ayahCount: number }) => {
      await apply((latest) => recordReadingPosition(latest, input, new Date()));
    },
    [apply],
  );
  const recordUsage = useCallback(
    async (start: Date, end: Date) => {
      await apply((latest) => {
        const usage = addUsageSession(latest.usage, start, end);
        const unchanged =
          usage.length === latest.usage.length && usage.at(-1)?.end === latest.usage.at(-1)?.end;
        return { snapshot: unchanged ? latest : { ...latest, usage } };
      });
    },
    [apply],
  );
  const deleteChildProgress = useCallback(
    async (deletedChildId: string) => {
      if (ownerKey) {
        await removeProgress(ownerKey, deletedChildId);
        // The deleted child's Daily Azkar counts go too.
        await removeAzkarCounts(ownerKey, deletedChildId);
      }
    },
    [ownerKey],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      progress: snapshot,
      childId: activeChildId,
      status,
      error: current?.error ?? null,
      completeLearn,
      saveDhikrSession,
      saveAyahPracticed,
      saveReadingPosition,
      recordUsage,
      deleteChildProgress,
    }),
    [snapshot, activeChildId, status, current, completeLearn, saveDhikrSession, saveAyahPracticed, saveReadingPosition, recordUsage, deleteChildProgress],
  );

  return (
    <ProgressContext.Provider value={value}>
      <UsageTracker active={status === 'ready'} resetKey={key} recordUsage={recordUsage} />
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress(): ProgressContextValue {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('useProgress must be used within ProgressProvider.');
  return context;
}

/**
 * Times how long Little Deen is open with a child selected. A visit starts when the app is in
 * the foreground and ends when it goes to the background, the child changes or the app closes.
 * While it runs, the visit is saved every 30 seconds so a force-closed app still keeps its time.
 */
function UsageTracker({
  active,
  resetKey,
  recordUsage,
}: {
  active: boolean;
  resetKey: string | null;
  recordUsage: (start: Date, end: Date) => Promise<void>;
}) {
  useEffect(() => {
    if (!active) return;
    let start: Date | null = AppState.currentState === 'active' ? new Date() : null;
    let timer: ReturnType<typeof setInterval> | null = null;

    const save = () => {
      if (start) void recordUsage(start, new Date()).catch(() => undefined);
    };
    const begin = () => {
      start = new Date();
      timer = setInterval(save, USAGE_CHECKPOINT_MS);
    };
    const end = () => {
      if (timer) clearInterval(timer);
      timer = null;
      save();
      start = null;
    };

    if (start) begin();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active' && !start) begin();
      else if (next !== 'active' && start) end();
    });
    return () => {
      subscription.remove();
      if (start) end();
    };
    // resetKey restarts the visit when a different child is selected.
  }, [active, resetKey, recordUsage]);

  return null;
}
