import { CLUB_BY_ID, DEMO_COMPETITIONS } from './world';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Luminosité perçue, pour choisir un texte lisible sur une couleur. */
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 165;
}

const SHIELD = 'M32 3 58 10.5v22.5c0 16-11 27.5-26 34C17 60.5 6 49 6 33V10.5Z';

/** Écusson fictif et sobre : bouclier plat, une bande sous les initiales, contour fin. */
function crest(primary: string, secondary: string, initials: string): string {
  const text = isLight(primary) ? (isLight(secondary) ? '#0B1220' : secondary) : '#FFFFFF';
  const outline = isLight(primary) ? '#0B1220' : primary;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" role="img" aria-label="${esc(initials)} crest">
  <defs><clipPath id="s"><path d="${SHIELD}"/></clipPath></defs>
  <g clip-path="url(#s)">
    <rect width="64" height="72" fill="${primary}"/>
    <rect y="50" width="64" height="7" fill="${secondary}" opacity=".9"/>
  </g>
  <path d="${SHIELD}" fill="none" stroke="${outline}" stroke-opacity=".25" stroke-width="1.5"/>
  <text x="32" y="40" text-anchor="middle" font-family="Helvetica Neue, Arial, sans-serif" font-weight="600" font-size="13" letter-spacing=".5" fill="${text}">${esc(initials)}</text>
</svg>`;
}

/** Badge de compétition neutre : anneau fin, initiales, légère teinte selon le type. */
function competitionBadge(name: string, type: string): string {
  const tint: Record<string, string> = { league: '#1D63D6', cup: '#B7791F', continental: '#6D28D9' };
  const accent = tint[type] ?? '#5B6576';
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${esc(name)}">
  <circle cx="32" cy="32" r="30.5" fill="#FFFFFF" stroke="#E4E7EC" stroke-width="1.5"/>
  <circle cx="32" cy="32" r="24" fill="none" stroke="${accent}" stroke-width="2"/>
  <text x="32" y="37" text-anchor="middle" font-family="Helvetica Neue, Arial, sans-serif" font-weight="600" font-size="13" letter-spacing=".5" fill="#0B1220">${esc(initials)}</text>
</svg>`;
}

export function demoLogoSvg(id: string): string | null {
  const club = CLUB_BY_ID.get(id);
  if (club) return crest(club.colors.primary, club.colors.secondary, club.shortName);
  const comp = DEMO_COMPETITIONS[id];
  if (comp) return competitionBadge(comp.name, comp.type);
  return null;
}
