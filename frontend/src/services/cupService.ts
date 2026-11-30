import type { Fixture } from '@shared/domain';
import { dayKeyOf, fixturesByDay } from './calendarService';

export { fixturesByDay };

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
export const isDayKey = (value: string | null): value is string => value !== null && DAY_KEY.test(value);

/** Jours (locaux) qui ont au moins un match, du plus ancien au plus récent. */
export function matchDays(fixtures: Fixture[]): string[] {
  return [...new Set(fixtures.map((f) => dayKeyOf(new Date(f.kickoff))))].sort();
}

/**
 * Le jour affiché à l'ouverture : aujourd'hui s'il y a des matchs, sinon la prochaine journée,
 * sinon la dernière jouée. null quand la compétition n'a aucun match connu.
 */
export function initialDay(days: string[], todayKey: string): string | null {
  if (days.includes(todayKey)) return todayKey;
  return days.find((d) => d > todayKey) ?? days.at(-1) ?? null;
}

/** Journée précédente et suivante parmi les jours de match, pour la navigation. */
export function neighbours(days: string[], day: string): { previous: string | null; next: string | null } {
  return {
    previous: [...days].reverse().find((d) => d < day) ?? null,
    next: days.find((d) => d > day) ?? null,
  };
}

/** Date locale (midi, pour éviter tout saut d'heure) d'une clé de jour, pour l'afficher. */
export const dayDate = (key: string) => new Date(`${key}T12:00:00`);
