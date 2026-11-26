import type { Messages } from './en';

/** Country names from the data source are English; show them in the UI language when known. */
export function countryName(name: string | null | undefined, t: Messages): string | null {
  if (!name) return null;
  return t.countries[name] ?? name;
}
