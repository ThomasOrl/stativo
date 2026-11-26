import { Navigate, Outlet } from 'react-router';
import { useEffect } from 'react';
import { useClub } from '@/context/ClubContext';
import { useProviderInfo } from '@/hooks/useFootballData';

/**
 * Sends first-time visitors to onboarding. Also resets the favourite when the
 * server switched provider (e.g. demo → real API): ids don't carry across.
 */
export function RequireClub() {
  const { favourite, clearClub } = useClub();
  const { data: provider } = useProviderInfo();
  const mismatch = Boolean(favourite && provider && favourite.source !== provider.source);

  useEffect(() => {
    if (mismatch) clearClub();
  }, [mismatch, clearClub]);

  if (!favourite || mismatch) return <Navigate to="/welcome" replace />;
  return <Outlet />;
}
