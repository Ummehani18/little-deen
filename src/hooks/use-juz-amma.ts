import { useCallback, useEffect, useState } from 'react';

import { JUZ_AMMA, type SurahInfo } from '@/content/surahs';
import { loadJuzAmma } from '@/services/quran/content-services';

export type JuzAmmaState = {
  surahs: readonly SurahInfo[];
  /** `api`: names from the Quran API. `bundled`: the list stored in the app. */
  source: 'api' | 'bundled';
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  retry: () => void;
};

// The last list loaded in this session, so returning to the screen shows it at once.
let lastLoaded: readonly SurahInfo[] | null = null;

/**
 * The 37 Surahs of Juz Amma. The bundled list is shown straight away and whenever the API cannot
 * be reached, so a child can always see the Surahs and their saved progress. Both lists have the
 * same Surah numbers and verse counts; the API's is checked for that before it is used.
 */
export function useJuzAmma(): JuzAmmaState {
  const [state, setState] = useState<{ surahs: readonly SurahInfo[]; source: 'api' | 'bundled'; status: 'loading' | 'ready' | 'error'; error: string | null }>(
    () =>
      lastLoaded
        ? { surahs: lastLoaded, source: 'api', status: 'ready', error: null }
        : { surahs: JUZ_AMMA, source: 'bundled', status: 'loading', error: null },
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadJuzAmma().then((result) => {
      if (cancelled) return;
      if (result.status === 'ready') {
        lastLoaded = result.data;
        setState({ surahs: result.data, source: 'api', status: 'ready', error: null });
      } else {
        setState((previous) => ({
          surahs: previous.source === 'api' ? previous.surahs : JUZ_AMMA,
          source: previous.source,
          status: result.status === 'error' ? 'error' : 'ready',
          error: result.status === 'error' ? result.message : null,
        }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState((previous) => ({ ...previous, status: 'loading', error: null }));
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}
