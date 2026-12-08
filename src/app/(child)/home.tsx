import { Redirect } from 'expo-router';

import { ChildHome } from '@/components/child-home-screen';
import { useJourney } from '@/providers/journey-provider';
import { getSelectedProfile } from '@/types/journey';

export default function ChildHomeScreen() {
  const { journey } = useJourney();
  const profile = getSelectedProfile(journey);

  if (!journey.session || !profile) return <Redirect href="/profiles" />;

  return <ChildHome profile={profile} />;
}
