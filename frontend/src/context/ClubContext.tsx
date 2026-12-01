import type { ClubSummary } from '@shared/domain';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useClubInfo } from '@/hooks/useFootballData';
import { readJson, removeKey, writeJson } from '@/utils/storage';

/**
 * Mode personnel : le club favori vit dans le LocalStorage. Le format est petit et
 * versionné, pour pouvoir plus tard le synchroniser avec un profil utilisateur
 * (mode multi-utilisateur) sans toucher aux composants qui l'utilisent.
 */
const STORAGE_KEY = 'stativo:favourite-club:v1';

export interface FavouriteClub {
  /** Fournisseur auquel appartient l'identifiant : un identifiant de club n'a pas de sens d'un fournisseur à l'autre. */
  source: string;
  club: ClubSummary;
  selectedAt: string;
}

function isFavouriteClub(value: unknown): value is FavouriteClub {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<FavouriteClub>;
  return typeof v.source === 'string' && typeof v.club?.id === 'string' && typeof v.club.name === 'string';
}

interface ClubContextValue {
  favourite: FavouriteClub | null;
  club: ClubSummary | null;
  selectClub: (club: ClubSummary, source: string) => void;
  clearClub: () => void;
}

const ClubContext = createContext<ClubContextValue | null>(null);

export function ClubProvider({ children }: { children: ReactNode }) {
  const [favourite, setFavourite] = useState<FavouriteClub | null>(() => readJson(STORAGE_KEY, isFavouriteClub));

  const selectClub = useCallback((club: ClubSummary, source: string) => {
    const next: FavouriteClub = { source, club, selectedAt: new Date().toISOString() };
    writeJson(STORAGE_KEY, next);
    setFavourite(next);
  }, []);

  const clearClub = useCallback(() => {
    removeKey(STORAGE_KEY);
    setFavourite(null);
  }, []);

  /** Le club est enregistré tel qu'il était au moment du choix : ses couleurs suivent celles du serveur. */
  const refreshColors = useCallback((colors: ClubSummary['colors']) => {
    setFavourite((current) => {
      if (!current || JSON.stringify(current.club.colors) === JSON.stringify(colors)) return current;
      const next: FavouriteClub = { ...current, club: { ...current.club, colors } };
      writeJson(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ favourite, club: favourite?.club ?? null, selectClub, clearClub }), [favourite, selectClub, clearClub]);
  return (
    <ClubContext.Provider value={value}>
      {favourite && <ColorSync clubId={favourite.club.id} onColors={refreshColors} />}
      {children}
    </ClubContext.Provider>
  );
}

/**
 * Relit le club favori une fois par jour (cache de la requête) pour reprendre ses couleurs quand
 * le serveur en a de nouvelles : un appareil configuré avant n'aurait sinon jamais les couleurs.
 */
function ColorSync({ clubId, onColors }: { clubId: string; onColors: (colors: ClubSummary['colors']) => void }) {
  const { data } = useClubInfo(clubId);
  const colors = data?.data.colors;
  useEffect(() => {
    if (colors !== undefined) onColors(colors);
  }, [colors, onColors]);
  return null;
}

export function useClub(): ClubContextValue {
  const ctx = useContext(ClubContext);
  if (!ctx) throw new Error('useClub must be used inside <ClubProvider>');
  return ctx;
}

/** Pour les pages affichées derrière la garde « club choisi ». */
export function useSelectedClub(): ClubSummary {
  const { club } = useClub();
  if (!club) throw new Error('No club selected');
  return club;
}
