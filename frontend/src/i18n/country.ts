import type { Messages } from './en';

/** Les noms de pays de la source sont en anglais ; on les affiche dans la langue de l'interface quand on les connaît. */
export function countryName(name: string | null | undefined, t: Messages): string | null {
  if (!name) return null;
  return t.countries[name] ?? name;
}
