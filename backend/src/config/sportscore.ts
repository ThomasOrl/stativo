/**
 * SportScore n'a ni annuaire de ligues ni annuaire de clubs : l'accueil parcourt
 * donc ces compétitions (leurs classements listent les clubs). Slugs vérifiés sur
 * l'API réelle le 2026-11-26. Les slugs « évidents » sont souvent faux là-bas
 * (par exemple « bayern-munich » est une équipe de légendes) : toujours vérifier les nouveaux.
 */
export interface SportScoreLeague {
  slug: string;
  country: string;
  flag: string;
}

export const SPORTSCORE_LEAGUES: readonly SportScoreLeague[] = [
  { slug: 'english-premier-league', country: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { slug: 'spanish-la-liga', country: 'Spain', flag: '🇪🇸' },
  { slug: 'italian-serie-a', country: 'Italy', flag: '🇮🇹' },
  { slug: 'bundesliga', country: 'Germany', flag: '🇩🇪' },
  { slug: 'french-ligue-1', country: 'France', flag: '🇫🇷' },
  { slug: 'netherlands-eredivisie', country: 'Netherlands', flag: '🇳🇱' },
];
