import { useCallback, useEffect, useRef, useState } from 'react';

import { useJourney } from '@/providers/journey-provider';
import { useProgress } from '@/providers/progress-provider';
import { createEmptyCounts, type AzkarCounts } from '@/services/azkar/azkar-counts';
import { readAzkarCounts, writeAzkarCounts } from '@/services/azkar/azkar-counts-storage';
import { ownerKeyFor } from '@/services/owner-key';

type Loaded = { key: string; counts: AzkarCounts; readOnly?: boolean };

/**
 * The selected child's Daily Azkar counts. Like the progress provider, loaded data is only used
 * when its key matches the selected parent account and child, so switching children never shows
 * or saves another child's counts. Changes are applied in order and saved straight away.
 */
export function useAzkarCounts() {
  const { journey } = useJourney();
  const { childId } = useProgress();
  const ownerKey = ownerKeyFor(journey.session);
  const key = ownerKey && childId ? `${ownerKey}|${childId}` : null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const latest = useRef<Loaded | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    latest.current = null;
    if (!ownerKey || !childId || !key) return;
    readAzkarCounts(ownerKey, childId).then(
      (counts) => {
        if (cancelled) return;
        latest.current = { key, counts };
        setLoaded(latest.current);
      },
      () => {
        if (cancelled) return;
        // Unreadable storage: count for this visit only, and never save over the stored data.
        latest.current = { key, counts: createEmptyCounts(childId), readOnly: true };
        setLoaded(latest.current);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [key, ownerKey, childId]);

  const current = loaded && loaded.key === key ? loaded : null;

  const change = useCallback(
    (update: (counts: AzkarCounts) => AzkarCounts) => {
      const base = latest.current;
      if (!base || base.key !== key || !ownerKey) return;
      const next = update(base.counts);
      if (next === base.counts) return;
      latest.current = { ...base, counts: next };
      setLoaded(latest.current);
      if (base.readOnly) return;
      queue.current = queue.current.then(() => writeAzkarCounts(ownerKey, next).catch(() => undefined));
    },
    [key, ownerKey],
  );

  return {
    status: key === null ? ('none' as const) : current ? ('ready' as const) : ('loading' as const),
    counts: current?.counts ?? null,
    change,
  };
}
