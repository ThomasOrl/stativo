/**
 * Le monde de démo de Stativo.
 *
 * Tous les clubs, compétitions, stades et joueurs ici sont FICTIFS. Le mode démo
 * sert à présenter le produit sans clé de fournisseur, et ne doit jamais attribuer
 * de résultats inventés à de vrais clubs.
 */
import type { ClubColors, CompetitionType, Venue } from '../../../../shared/domain';

export interface DemoClub {
  id: string;
  name: string;
  shortName: string;
  country: string;
  colors: ClubColors;
  /** Note de 0 à 100 utilisée par le simulateur de matchs. */
  strength: number;
  venue: Venue;
  founded: number;
  /** Les clubs de championnat sont cherchables ; ceux de division inférieure n'apparaissent qu'en coupe. */
  leagueId: string | null;
}

export interface DemoCompetition {
  id: string;
  name: string;
  type: CompetitionType;
  country: string | null;
}

export const DEMO_COMPETITIONS: Record<string, DemoCompetition> = {
  'demo-apd': { id: 'demo-apd', name: 'Albion Premier Division', type: 'league', country: 'England' },
  'demo-acc': { id: 'demo-acc', name: 'Albion Challenge Cup', type: 'cup', country: 'England' },
  'demo-lso': { id: 'demo-lso', name: 'Liga Solaris', type: 'league', country: 'Spain' },
  'demo-cso': { id: 'demo-cso', name: 'Copa Solaris', type: 'cup', country: 'Spain' },
  'demo-ccc': { id: 'demo-ccc', name: 'Continental Champions Cup', type: 'continental', country: null },
};

export const COUNTRY_FLAGS: Record<string, string> = {
  England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  Spain: '🇪🇸',
};

function club(
  id: string,
  name: string,
  shortName: string,
  country: string,
  leagueId: string | null,
  primary: string,
  secondary: string,
  strength: number,
  venue: [string, string, number],
  founded: number,
  accent?: string,
): DemoClub {
  return {
    id,
    name,
    shortName,
    country,
    leagueId,
    colors: accent ? { primary, secondary, accent } : { primary, secondary },
    strength,
    venue: { name: venue[0], city: venue[1], capacity: venue[2] },
    founded,
  };
}

const ENG = 'England';
const ESP = 'Spain';

export const DEMO_CLUBS: DemoClub[] = [
  // Albion Premier Division (Angleterre)
  club('demo-northbridge', 'Northbridge Athletic', 'NBA', ENG, 'demo-apd', '#C8102E', '#0B1F3A', 86, ['The Foundry', 'Northbridge', 41200], 1886),
  club('demo-kingsport', 'Kingsport Rovers', 'KPR', ENG, 'demo-apd', '#1D4ED8', '#FACC15', 83, ['Harbourside Stadium', 'Kingsport', 38500], 1892),
  club('demo-ashford', 'Ashford Harbour FC', 'ASH', ENG, 'demo-apd', '#0E7490', '#F8FAFC', 74, ['Quay Lane', 'Ashford', 27000], 1901),
  club('demo-redmoor', 'Redmoor United', 'RED', ENG, 'demo-apd', '#B91C1C', '#FFFFFF', 79, ['Moorgate Park', 'Redmoor', 33400], 1878),
  club('demo-falcon', 'Falcon Vale', 'FAL', ENG, 'demo-apd', '#6D28D9', '#FDE68A', 70, ['Eyrie Road', 'Falcon Vale', 21800], 1905),
  club('demo-stonebridge', 'Stonebridge City', 'STC', ENG, 'demo-apd', '#38BDF8', '#0F172A', 81, ['Granite Park', 'Stonebridge', 45100], 1880),
  club('demo-westhaven', 'Westhaven Town', 'WHT', ENG, 'demo-apd', '#15803D', '#F8FAFC', 66, ['Lighthouse Ground', 'Westhaven', 18600], 1897),
  club('demo-calder', 'Calder Rangers', 'CAL', ENG, 'demo-apd', '#1E3A8A', '#DC2626', 72, ['Calder Bank', 'Calder', 24300], 1889),
  club('demo-ironmouth', 'Ironmouth Wanderers', 'IRW', ENG, 'demo-apd', '#F97316', '#111827', 68, ['The Anvil', 'Ironmouth', 22100], 1910),
  club('demo-marlow', 'Marlow Heath', 'MAH', ENG, 'demo-apd', '#0F766E', '#FBBF24', 63, ['Heathfield', 'Marlow', 15900], 1921),

  // Liga Solaris (Espagne)
  club('demo-costa-azul', 'Real Costa Azul', 'RCA', ESP, 'demo-lso', '#FFFFFF', '#1E2A5A', 88, ['Estadio del Faro', 'Costa Azul', 72000], 1902, '#C9A227'),
  club('demo-montserra', 'Atlético Montserra', 'ATM', ESP, 'demo-lso', '#CE1126', '#1B2A4A', 84, ['Estadio Montserra', 'Montserra', 61000], 1903),
  club('demo-valdeluna', 'CD Valdeluna', 'VAL', ESP, 'demo-lso', '#2563EB', '#9F1239', 82, ['Camp de Lluna', 'Valdeluna', 54000], 1899),
  club('demo-altamar', 'Sporting Altamar', 'ALT', ESP, 'demo-lso', '#16A34A', '#FFFFFF', 75, ['El Mirador', 'Altamar', 31000], 1923),
  club('demo-sierra-brava', 'UD Sierra Brava', 'USB', ESP, 'demo-lso', '#7C2D12', '#FDE68A', 69, ['Nuevo Peñascal', 'Sierra Brava', 22500], 1931),
  club('demo-puerto-sol', 'Racing Puerto Sol', 'RPS', ESP, 'demo-lso', '#0891B2', '#F8FAFC', 73, ['Estadio La Bahía', 'Puerto Sol', 28700], 1913),
  club('demo-torrealta', 'CF Torrealta', 'TOR', ESP, 'demo-lso', '#FACC15', '#111827', 71, ['Las Torres', 'Torrealta', 19800], 1926),
  club('demo-riomar', 'Deportivo Riomar', 'DRM', ESP, 'demo-lso', '#1D4ED8', '#FFFFFF', 76, ['Estadio Riomar', 'Riomar', 32600], 1906),
  club('demo-castellar', 'Unión Castellar', 'UCA', ESP, 'demo-lso', '#9333EA', '#F8FAFC', 64, ['Campo del Castillo', 'Castellar', 14200], 1940),
  club('demo-olivares', 'Club Olivares', 'OLI', ESP, 'demo-lso', '#65A30D', '#1F2937', 67, ['Los Olivos', 'Olivares', 17500], 1928),

  // Clubs de division inférieure (coupes nationales uniquement)
  club('demo-brackwater', 'Brackwater FC', 'BRK', ENG, null, '#334155', '#F8FAFC', 52, ['Mill Lane', 'Brackwater', 6200], 1912),
  club('demo-ellerby', 'Ellerby Town', 'ELL', ENG, null, '#A16207', '#111827', 50, ['Ellerby Rec', 'Ellerby', 4800], 1924),
  club('demo-hollins', 'Hollins Park', 'HOL', ENG, null, '#BE185D', '#F8FAFC', 55, ['Hollins Lane', 'Hollins', 7100], 1919),
  club('demo-saltmarsh', 'Saltmarsh United', 'SAL', ENG, null, '#0369A1', '#FDE047', 48, ['Tideway', 'Saltmarsh', 3900], 1932),
  club('demo-tenby', 'Tenby Cross', 'TEN', ENG, null, '#4D7C0F', '#F8FAFC', 51, ['Cross Street', 'Tenby', 5600], 1927),
  club('demo-wexley', 'Wexley Borough', 'WEX', ENG, null, '#7E22CE', '#FDE68A', 57, ['Borough Park', 'Wexley', 8800], 1908),
  club('demo-arenales', 'CD Arenales', 'ARE', ESP, null, '#EA580C', '#FFFFFF', 53, ['Campo Arenales', 'Arenales', 5400], 1935),
  club('demo-pinar', 'UD Pinar', 'PIN', ESP, null, '#166534', '#FDE68A', 49, ['El Pinar', 'Pinar', 4100], 1947),
  club('demo-robledo', 'CF Robledo', 'ROB', ESP, null, '#991B1B', '#F8FAFC', 54, ['Robledal', 'Robledo', 6300], 1929),
  club('demo-lomas', 'Atlético Lomas', 'LOM', ESP, null, '#DC2626', '#1E3A8A', 50, ['Las Lomas', 'Lomas', 4700], 1951),
  club('demo-vallecillo', 'SD Vallecillo', 'VLL', ESP, null, '#0284C7', '#F8FAFC', 47, ['Vallecillo', 'Vallecillo', 3500], 1944),
  club('demo-mirasierra', 'Real Mirasierra', 'MIR', ESP, null, '#F8FAFC', '#7C3AED', 56, ['Mirasierra', 'Mirasierra', 7900], 1916),
];

export const CLUB_BY_ID = new Map(DEMO_CLUBS.map((c) => [c.id, c]));

export function requireClub(id: string): DemoClub {
  const club = CLUB_BY_ID.get(id);
  if (!club) throw new Error(`Unknown demo club ${id}`);
  return club;
}

export const LEAGUE_CLUBS = (leagueId: string) => DEMO_CLUBS.filter((c) => c.leagueId === leagueId);

export const CUP_FOR_COUNTRY: Record<string, string> = { England: 'demo-acc', Spain: 'demo-cso' };
export const LEAGUE_FOR_COUNTRY: Record<string, string> = { England: 'demo-apd', Spain: 'demo-lso' };

/** Groupes continentaux : les quatre meilleurs clubs de chaque championnat, mélangés. */
export const CONTINENTAL_GROUPS: Record<string, string[]> = {
  A: ['demo-costa-azul', 'demo-kingsport', 'demo-valdeluna', 'demo-redmoor'],
  B: ['demo-northbridge', 'demo-montserra', 'demo-stonebridge', 'demo-riomar'],
};

/** Réserves de noms pour générer des effectifs fictifs. */
export const NAME_POOLS: Record<string, { first: string[]; last: string[] }> = {
  England: {
    first: [
      'Jack',
      'Oliver',
      'Harry',
      'George',
      'Callum',
      'Reece',
      'Owen',
      'Ethan',
      'Lewis',
      'Mason',
      'Tom',
      'Ryan',
      'Kieran',
      'Declan',
      'Jordan',
      'Liam',
      'Aaron',
      'Joe',
      'Ben',
      'Sam',
    ],
    last: [
      'Hartley',
      'Pembroke',
      'Ashworth',
      'Kendall',
      'Whitlock',
      'Barlow',
      'Farrow',
      'Ridley',
      'Thornton',
      'Mercer',
      'Holloway',
      'Garside',
      'Pryce',
      'Lockwood',
      'Brennan',
      'Caldwell',
      'Dunmore',
      'Fenwick',
      'Marsden',
      'Oakes',
      'Rowntree',
      'Stanway',
      'Tilbury',
      'Wainwright',
    ],
  },
  Spain: {
    first: [
      'Álvaro',
      'Pablo',
      'Sergio',
      'Diego',
      'Javier',
      'Hugo',
      'Marcos',
      'Adrián',
      'Iker',
      'Raúl',
      'Unai',
      'Mikel',
      'Rubén',
      'Iván',
      'Daniel',
      'Óscar',
      'Gonzalo',
      'Nico',
      'Carlos',
      'Mario',
    ],
    last: [
      'Arriaga',
      'Bermejo',
      'Castaño',
      'Dorado',
      'Escudero',
      'Fuentes',
      'Galindo',
      'Herrán',
      'Ibarra',
      'Lozano',
      'Montero',
      'Navarro',
      'Olmedo',
      'Peralta',
      'Quintana',
      'Robles',
      'Salcedo',
      'Tejada',
      'Urrutia',
      'Valverde',
      'Zamora',
      'Cabrera',
      'Medina',
      'Ortega',
    ],
  },
  International: {
    first: ['Lucas', 'Mateo', 'Noah', 'Elias', 'Kofi', 'Yann', 'Luka', 'Rafael', 'Jonas', 'Théo', 'Sven', 'Andrés', 'Kenji', 'Amadou', 'Bruno', 'Milan'],
    last: [
      'Andersen',
      'Moreau',
      'Kovač',
      'Silva',
      'Mensah',
      'Lindqvist',
      'Dubois',
      'Novak',
      'Okafor',
      'Rossi',
      'Schneider',
      'Tanaka',
      'Diallo',
      'Ferreira',
      'Janssen',
      'Petrov',
    ],
  },
};

export const FOREIGN_NATIONALITIES = [
  'France',
  'Portugal',
  'Brazil',
  'Netherlands',
  'Germany',
  'Croatia',
  'Ghana',
  'Sweden',
  'Senegal',
  'Italy',
  'Japan',
  'Denmark',
  'Argentina',
  'Serbia',
];
