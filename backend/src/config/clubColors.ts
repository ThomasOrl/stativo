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

/**
 * Indexé par slug d'équipe SportScore (tel qu'il apparaît dans les classements). Couvre tous les
 * clubs des championnats parcourables (config/sportscore.ts), dans l'ordre du maillot : la première
 * couleur vive devient l'accent. Relevé le 2026-12-01 à partir des maillots, recoupé avec les
 * couleurs extraites des écussons SportScore.
 */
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
  // Angleterre
  'aston-villa': { primary: '#670E36', secondary: '#95BFE5' },
  'bournemouth-afc': { primary: '#DA291C', secondary: '#000000' },
  brentford: { primary: '#E30613', secondary: '#FFFFFF', accent: '#000000' },
  'brighton-hove-albion': { primary: '#0057B8', secondary: '#FFFFFF' },
  'coventry-city': { primary: '#5BC2E7', secondary: '#FFFFFF' },
  'crystal-palace': { primary: '#1B458F', secondary: '#C4122E' },
  everton: { primary: '#003399', secondary: '#FFFFFF' },
  fulham: { primary: '#FFFFFF', secondary: '#000000', accent: '#CC0000' },
  'hull-city': { primary: '#F5A12D', secondary: '#000000' },
  'ipswich-town': { primary: '#0044A9', secondary: '#FFFFFF', accent: '#DE2C37' },
  'leeds-united': { primary: '#FFFFFF', secondary: '#1D428A', accent: '#FFCD00' },
  'newcastle-united': { primary: '#000000', secondary: '#FFFFFF' },
  'nottingham-forest': { primary: '#DD0000', secondary: '#FFFFFF' },
  sunderland: { primary: '#EB172B', secondary: '#FFFFFF', accent: '#000000' },
  // Espagne
  'athletic-club': { primary: '#EE2523', secondary: '#FFFFFF', accent: '#000000' },
  'ca-osasuna': { primary: '#D91A21', secondary: '#0A346F' },
  'deportivo-alaves': { primary: '#0761AF', secondary: '#FFFFFF' },
  'elche-cf': { primary: '#FFFFFF', secondary: '#05642C' },
  getafe: { primary: '#005999', secondary: '#FFFFFF' },
  levante: { primary: '#B4053F', secondary: '#005BAC' },
  malaga: { primary: '#0B5AA8', secondary: '#FFFFFF' },
  'racing-santander': { primary: '#FFFFFF', secondary: '#008F39', accent: '#000000' },
  'rayo-vallecano': { primary: '#FFFFFF', secondary: '#E53027' },
  'rc-celta': { primary: '#8AC3EE', secondary: '#FFFFFF', accent: '#D70133' },
  'rc-deportivo': { primary: '#FFFFFF', secondary: '#0067B1' },
  'rcd-espanyol-de-barcelona': { primary: '#007FC8', secondary: '#FFFFFF' },
  'real-betis': { primary: '#00954C', secondary: '#FFFFFF' },
  'real-sociedad': { primary: '#0067B1', secondary: '#FFFFFF' },
  'sevilla-fc': { primary: '#FFFFFF', secondary: '#D71920' },
  'valencia-cf': { primary: '#FFFFFF', secondary: '#000000', accent: '#EE3524' },
  'villarreal-cf': { primary: '#FFE114', secondary: '#005187' },
  // Italie
  'as-roma': { primary: '#8E1F2F', secondary: '#F0BC42' },
  atalanta: { primary: '#1E71B8', secondary: '#000000' },
  bologna: { primary: '#A21C26', secondary: '#1A2F48' },
  cagliari: { primary: '#B01028', secondary: '#002350' },
  como: { primary: '#10416A', secondary: '#FFFFFF' },
  fiorentina: { primary: '#482E92', secondary: '#FFFFFF' },
  frosinone: { primary: '#F9DC05', secondary: '#034895' },
  genoa: { primary: '#AB141C', secondary: '#022942' },
  lazio: { primary: '#85D8F8', secondary: '#FFFFFF' },
  lecce: { primary: '#D4021D', secondary: '#FCD116' },
  monza: { primary: '#E2001A', secondary: '#FFFFFF' },
  parma: { primary: '#FFFFFF', secondary: '#000000', accent: '#263489' },
  sassuolo: { primary: '#00A752', secondary: '#000000' },
  torino: { primary: '#8A1E03', secondary: '#FFFFFF' },
  udinese: { primary: '#FFFFFF', secondary: '#000000' },
  venezia: { primary: '#000000', secondary: '#F47C20', accent: '#00754A' },
  // Allemagne
  '1-fc-union-berlin': { primary: '#EB1923', secondary: '#FFFFFF' },
  '1-fsv-mainz-05': { primary: '#C3141E', secondary: '#FFFFFF' },
  'bayer-04-leverkusen': { primary: '#E32221', secondary: '#000000' },
  'borussia-monchengladbach': { primary: '#FFFFFF', secondary: '#000000', accent: '#009B48' },
  'eintracht-frankfurt': { primary: '#000000', secondary: '#E1000F', accent: '#FFFFFF' },
  'fc-augsburg': { primary: '#BA3733', secondary: '#46714D', accent: '#FFFFFF' },
  'fc-koln': { primary: '#FFFFFF', secondary: '#ED1C24' },
  'hamburger-sv': { primary: '#FFFFFF', secondary: '#1E5CB3', accent: '#000000' },
  'rb-leipzig': { primary: '#FFFFFF', secondary: '#DD0741', accent: '#001F47' },
  'sc-freiburg': { primary: '#E2001A', secondary: '#FFFFFF' },
  'sc-paderborn-07': { primary: '#0069B4', secondary: '#000000' },
  'schalke-04': { primary: '#004D9D', secondary: '#FFFFFF' },
  'sv-07-elversberg': { primary: '#FFFFFF', secondary: '#000000' },
  'sv-werder-bremen': { primary: '#1D9053', secondary: '#FFFFFF' },
  'tsg-hoffenheim': { primary: '#1C63B7', secondary: '#FFFFFF' },
  'vfb-stuttgart': { primary: '#FFFFFF', secondary: '#E32219' },
  // France
  'aj-auxerre': { primary: '#FFFFFF', secondary: '#1E509D' },
  'angers-sco': { primary: '#000000', secondary: '#FFFFFF' },
  'as-monaco': { primary: '#E51B22', secondary: '#FFFFFF' },
  'havre-athletic-club': { primary: '#92C2E5', secondary: '#1A243E' },
  'le-mans': { primary: '#D70D14', secondary: '#ECB407', accent: '#000000' },
  lorient: { primary: '#E8660B', secondary: '#000000' },
  'losc-lille': { primary: '#E01F14', secondary: '#24216B' },
  lyon: { primary: '#FFFFFF', secondary: '#1024AA', accent: '#E52331' },
  'ogc-nice': { primary: '#E30613', secondary: '#000000' },
  'paris-fc': { primary: '#0C1435', secondary: '#0584BE' },
  'rc-lens': { primary: '#D7171F', secondary: '#FDC700' },
  'rc-strasbourg-alsace': { primary: '#039FE2', secondary: '#FFFFFF' },
  'stade-brestois-29': { primary: '#EA1D25', secondary: '#FFFFFF' },
  'stade-rennais-fc': { primary: '#E23528', secondary: '#000000' },
  'toulouse-fc': { primary: '#5B2A86', secondary: '#FFFFFF' },
  troyes: { primary: '#0560A5', secondary: '#FFFFFF' },
  // Pays-Bas
  'ado-den-haag': { primary: '#086227', secondary: '#F7DE03' },
  'az-alkmaar': { primary: '#D80121', secondary: '#FFFFFF' },
  'excelsior-sbv': { primary: '#E1011A', secondary: '#000000' },
  'fc-twente-enschede': { primary: '#DD0628', secondary: '#FFFFFF' },
  'fc-utrecht': { primary: '#EA222E', secondary: '#FFFFFF' },
  feyenoord: { primary: '#ED1C24', secondary: '#FFFFFF', accent: '#000000' },
  'fortuna-sittard': { primary: '#F9D616', secondary: '#036448' },
  'go-ahead-eagles': { primary: '#D23122', secondary: '#F9DA26' },
  groningen: { primary: '#038E5B', secondary: '#FFFFFF' },
  'nec-nijmegen': { primary: '#E30613', secondary: '#009A44', accent: '#000000' },
  'pec-zwolle': { primary: '#055CAB', secondary: '#FFFFFF' },
  'sc-cambuur-leeuwarden': { primary: '#F4E118', secondary: '#005BAC' },
  'sc-heerenveen': { primary: '#084A8C', secondary: '#FFFFFF' },
  'sc-telstar': { primary: '#FFFFFF', secondary: '#016DB5', accent: '#D7011B' },
  'sparta-rotterdam': { primary: '#E30613', secondary: '#FFFFFF' },
  'willem-ii': { primary: '#C8102E', secondary: '#FFFFFF', accent: '#1A2A6C' },
};

export function colorsForSportScoreTeam(slug: string): ClubColors | null {
  return SPORTSCORE_COLORS[slug] ?? null;
}
