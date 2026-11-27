import { Navigate, Outlet } from 'react-router';
import { useEffect } from 'react';
import { useClub } from '@/context/ClubContext';
import { useProviderInfo } from '@/hooks/useFootballData';

/**
 * Envoie les nouveaux visiteurs vers l'accueil. Réinitialise aussi le club favori quand
 * le serveur a changé de fournisseur (par exemple démo → API réelle) : les identifiants ne se transposent pas.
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
