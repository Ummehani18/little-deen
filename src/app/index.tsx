import { useEffect, useMemo, useState } from 'react';
import { router, type Href } from 'expo-router';

import { LittleDeenSplash } from '@/components/splash-screen';
import { useJourney } from '@/providers/journey-provider';
import { getSelectedProfile } from '@/types/journey';

export default function EntryScreen() {
  const { journey, status, error, restore } = useJourney();
  const [retrying, setRetrying] = useState(false);
  const [splashMinimumElapsed, setSplashMinimumElapsed] = useState(false);
  const destination = useMemo(() => {
    if (!journey.session) return '/auth';
    if (journey.profiles.length === 0) return '/profiles/new';
    if (getSelectedProfile(journey)) return '/home';
    return '/profiles';
  }, [journey]);

  useEffect(() => {
    const timer = setTimeout(() => setSplashMinimumElapsed(true), 3500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (status === 'ready' && splashMinimumElapsed) {
      router.replace(destination as Href);
    }
  }, [destination, splashMinimumElapsed, status]);

  async function handleRetry() {
    setRetrying(true);
    await restore();
    setRetrying(false);
  }

  return (
    <LittleDeenSplash
      error={status === 'error' ? error : null}
      onRetry={status === 'error' ? handleRetry : undefined}
      retrying={retrying}
    />
  );
}
