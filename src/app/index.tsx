import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { router, type Href } from 'expo-router';

import { LittleDeenSplash } from '@/components/splash-screen';
import { useJourney } from '@/providers/journey-provider';
import { getSelectedProfile } from '@/types/journey';

/**
 * How long the finished splash (tree, title and tagline) stays on screen before the app moves
 * on. It counts from the moment the animation has finished, not from when the splash appears.
 */
const COMPLETED_SPLASH_HOLD_MS = 2000;

export default function EntryScreen() {
  const { journey, status, error, restore } = useJourney();
  const [retrying, setRetrying] = useState(false);
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [holdElapsed, setHoldElapsed] = useState(false);
  const hasNavigated = useRef(false);
  const destination = useMemo(() => {
    if (!journey.session) return '/auth';
    if (journey.profiles.length === 0) return '/profiles/new';
    if (getSelectedProfile(journey)) return '/home';
    return '/profiles';
  }, [journey]);

  // Stable, so the splash animation is never restarted while the session is restored.
  const handleSequenceComplete = useCallback(() => setSequenceComplete(true), []);

  useEffect(() => {
    if (!sequenceComplete) return;
    const timer = setTimeout(() => setHoldElapsed(true), COMPLETED_SPLASH_HOLD_MS);
    return () => clearTimeout(timer);
  }, [sequenceComplete]);

  useEffect(() => {
    if (status === 'ready' && holdElapsed && !hasNavigated.current) {
      hasNavigated.current = true;
      router.replace(destination as Href);
    }
  }, [destination, holdElapsed, status]);

  async function handleRetry() {
    setRetrying(true);
    await restore();
    setRetrying(false);
  }

  return (
    <LittleDeenSplash
      onSequenceComplete={handleSequenceComplete}
      error={status === 'error' ? error : null}
      onRetry={status === 'error' ? handleRetry : undefined}
      retrying={retrying}
    />
  );
}
