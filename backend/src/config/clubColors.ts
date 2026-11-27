import type { ClubColors } from '../../../shared/domain';

/**
 * Les fournisseurs de données ne donnent pas les couleurs des clubs : Stativo
 * tient donc un petit registre, indexé par fournisseur + identifiant d'équipe.
 * Les clubs absents retombent sur l'encre de la marque côté frontend.
 *
 * Les clés sont les identifiants d'équipe API-Football (à revérifier si on change de fournisseur).
 */
const API_FOOTBALL_COLORS: Record<string, ClubColors> = {
  '529': { primary: '#004D98', secondary: '#A50044', accent: '#EDBB00' }, // FC Barcelona
  '541': { primary: '#FFFFFF', secondary: '#00529F', accent: '#FEBE10' }, // Real Madrid
  '530': { primary: '#CB3524', secondary: '#272E61', accent: '#FFFFFF' }, // Atlético de Madrid
  '40': { primary: '#C8102E', secondary: '#00B2A9', accent: '#F6EB61' }, // Liverpool
  '50': { primary: '#6CABDD', secondary: '#1C2C5B', accent: '#FFFFFF' }, // Manchester City
  '42': { primary: '#EF0107', secondary: '#063672', accent: '#9C824A' }, // Arsenal
  '157': { primary: '#DC052D', secondary: '#0066B2', accent: '#FFFFFF' }, // Bayern Munich
  '496': { primary: '#FFFFFF', secondary: '#000000', accent: '#C8A55A' }, // Juventus
  '85': { primary: '#004170', secondary: '#DA291C', accent: '#FFFFFF' }, // Paris Saint-Germain
};

export function colorsForApiFootballTeam(teamId: number | string): ClubColors | null {
  return API_FOOTBALL_COLORS[String(teamId)] ?? null;
}

/** Indexé par slug d'équipe SportScore (tel qu'il apparaît dans les classements). */
const SPORTSCORE_COLORS: Record<string, ClubColors> = {
  'fc-barcelona': { primary: '#004D98', secondary: '#A50044', accent: '#EDBB00' },
  'real-madrid': { primary: '#FFFFFF', secondary: '#00529F', accent: '#FEBE10' },
  'atletico-madrid': { primary: '#CB3524', secondary: '#272E61', accent: '#FFFFFF' },
  liverpool: { primary: '#C8102E', secondary: '#00B2A9', accent: '#F6EB61' },
  'manchester-city': { primary: '#6CABDD', secondary: '#1C2C5B', accent: '#FFFFFF' },
  arsenal: { primary: '#EF0107', secondary: '#063672', accent: '#9C824A' },
  chelsea: { primary: '#034694', secondary: '#FFFFFF', accent: '#DBA111' },
  'manchester-united': { primary: '#DA291C', secondary: '#000000', accent: '#FBE122' },
  'tottenham-hotspur': { primary: '#FFFFFF', secondary: '#132257' },
  'fc-bayern-munich': { primary: '#DC052D', secondary: '#0066B2', accent: '#FFFFFF' },
  'borussia-dortmund': { primary: '#FDE100', secondary: '#000000' },
  juventus: { primary: '#FFFFFF', secondary: '#000000', accent: '#C8A55A' },
  'inter-milan': { primary: '#010E80', secondary: '#000000', accent: '#FFFFFF' },
  'ac-milan': { primary: '#FB090B', secondary: '#000000', accent: '#FFFFFF' },
  napoli: { primary: '#12A0D7', secondary: '#003C82' },
  'paris-saint-germain': { primary: '#004170', secondary: '#DA291C', accent: '#FFFFFF' },
  marseille: { primary: '#2FAEE0', secondary: '#FFFFFF' },
  'afc-ajax': { primary: '#D2122E', secondary: '#FFFFFF' },
  'psv-eindhoven': { primary: '#ED1C24', secondary: '#FFFFFF' },
};

export function colorsForSportScoreTeam(slug: string): ClubColors | null {
  return SPORTSCORE_COLORS[slug] ?? null;
}
