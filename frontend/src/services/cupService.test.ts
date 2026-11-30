import { describe, expect, it } from 'vitest';
import { initialDay, isDayKey, neighbours } from './cupService';

const days = ['2026-11-24', '2026-11-25', '2026-12-08', '2026-12-09'];

describe('initialDay', () => {
  it('garde aujourd’hui quand il y a des matchs', () => {
    expect(initialDay(days, '2026-11-25')).toBe('2026-11-25');
  });
  it('passe à la prochaine journée quand aujourd’hui est vide', () => {
    expect(initialDay(days, '2026-11-30')).toBe('2026-12-08');
  });
  it('revient à la dernière journée quand plus rien n’est prévu', () => {
    expect(initialDay(days, '2027-02-01')).toBe('2026-12-09');
  });
  it('renvoie null sans aucun match', () => {
    expect(initialDay([], '2026-11-30')).toBeNull();
  });
});

describe('neighbours', () => {
  it('donne la journée précédente et la suivante', () => {
    expect(neighbours(days, '2026-12-08')).toEqual({ previous: '2026-11-25', next: '2026-12-09' });
  });
  it('fonctionne aussi depuis un jour sans match', () => {
    expect(neighbours(days, '2026-11-30')).toEqual({ previous: '2026-11-25', next: '2026-12-08' });
  });
  it('s’arrête aux bornes', () => {
    expect(neighbours(days, '2026-11-24').previous).toBeNull();
    expect(neighbours(days, '2026-12-09').next).toBeNull();
  });
});

describe('isDayKey', () => {
  it('accepte une date AAAA-MM-JJ et refuse le reste', () => {
    expect(isDayKey('2026-12-08')).toBe(true);
    expect(isDayKey('2026-12')).toBe(false);
    expect(isDayKey(null)).toBe(false);
  });
});
