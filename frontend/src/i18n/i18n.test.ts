import { describe, expect, it } from 'vitest';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';

/** Rassemble tous les chemins de clés, pour qu'une traduction manquante fasse échouer le test. */
function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`]));
}

describe('dictionaries', () => {
  it('French and Spanish cover every English key', () => {
    expect(keys(fr).sort()).toEqual(keys(en).sort());
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });

  it('format ordinals per language', () => {
    expect([en.ordinal(1), en.ordinal(2), en.ordinal(11), en.ordinal(23)]).toEqual(['1st', '2nd', '11th', '23rd']);
    expect([fr.ordinal(1), fr.ordinal(4)]).toEqual(['1er', '4e']);
    expect(es.ordinal(3)).toBe('3.º');
  });

  it('localise result letters', () => {
    expect(Object.values(fr.result.letter)).toEqual(['V', 'N', 'D']);
    expect(Object.values(es.result.letter)).toEqual(['G', 'E', 'P']);
  });
});
