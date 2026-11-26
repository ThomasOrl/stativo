import { CLUB_BY_ID, DEMO_COMPETITIONS } from './world';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Relative luminance check to pick legible text on a colour. */
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 165;
}

function crest(primary: string, secondary: string, initials: string): string {
  const text = isLight(primary) ? secondary : '#FFFFFF';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" role="img" aria-label="${esc(initials)} crest">
  <defs><clipPath id="s"><path d="M32 2 60 10v24c0 17-12 29-28 36C16 63 4 51 4 34V10Z"/></clipPath></defs>
  <g clip-path="url(#s)">
    <rect width="64" height="72" fill="${primary}"/>
    <path d="M40 0h10L24 72H14Z" fill="${secondary}" opacity=".9"/>
  </g>
  <path d="M32 2 60 10v24c0 17-12 29-28 36C16 63 4 51 4 34V10Z" fill="none" stroke="${secondary}" stroke-width="3"/>
  <text x="32" y="42" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="16" fill="${text}" stroke="${primary}" stroke-width="3" paint-order="stroke">${esc(initials)}</text>
</svg>`;
}

function competitionBadge(name: string, type: string): string {
  const palette: Record<string, [string, string]> = {
    league: ['#4DA3FF', '#0B1220'],
    cup: ['#F5B942', '#0B1220'],
    continental: ['#A78BFA', '#0B1220'],
  };
  const [bg, fg] = palette[type] ?? ['#94A3B8', '#0B1220'];
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${esc(name)}">
  <circle cx="32" cy="32" r="30" fill="${bg}"/>
  <circle cx="32" cy="32" r="24" fill="none" stroke="${fg}" stroke-opacity=".35" stroke-width="2"/>
  <text x="32" y="38" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="16" fill="${fg}">${esc(initials)}</text>
</svg>`;
}

export function demoLogoSvg(id: string): string | null {
  const club = CLUB_BY_ID.get(id);
  if (club) return crest(club.colors.primary, club.colors.secondary, club.shortName);
  const comp = DEMO_COMPETITIONS[id];
  if (comp) return competitionBadge(comp.name, comp.type);
  return null;
}
