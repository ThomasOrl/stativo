/**
 * SportScore has no league or club directory endpoint, so onboarding browses
 * these competitions (their standings list the clubs). Slugs were checked
 * against the live API on 2026-11-26; slugs that look obvious are often wrong
 * there (e.g. "bayern-munich" is a legends team), so always verify new ones.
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
