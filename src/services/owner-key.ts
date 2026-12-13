import type { ParentSession } from '@/types/journey';

/**
 * A short key for the parent account that owns saved data on this device. The demo parent and
 * each Google account keep their own data, the same way profile storage does.
 */
export function ownerKeyFor(session: ParentSession | null): string | null {
  if (!session) return null;
  return session.mode === 'demo' ? 'demo' : `google:${encodeURIComponent(session.parentId)}`;
}
