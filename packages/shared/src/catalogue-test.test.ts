import { describe, expect, it } from 'vitest';

import { normaliser, themeJouable } from './catalogue';
import { CATALOGUE_TEST } from './catalogue-test';
import { STYLES, THEMES_ATTRIBUABLES, THEMES_PRINCIPAUX } from './themes-musicaux';

describe('catalogue de test', () => {
  it('contient environ 50 à 80 morceaux', () => {
    expect(CATALOGUE_TEST.length).toBeGreaterThanOrEqual(50);
    expect(CATALOGUE_TEST.length).toBeLessThanOrEqual(80);
  });

  it('chaque morceau est complet', () => {
    for (const morceau of CATALOGUE_TEST) {
      expect(Number.isInteger(morceau.deezerId) && morceau.deezerId > 0).toBe(true);
      expect(morceau.titre.trim()).not.toBe('');
      expect(morceau.artiste.trim()).not.toBe('');
      expect(morceau.annee).toBeGreaterThanOrEqual(1950);
      expect(morceau.themes.every((t) => THEMES_ATTRIBUABLES.includes(t))).toBe(true);
    }
  });

  it('aucun morceau en double (même identifiant Deezer ou même titre + artiste)', () => {
    const ids = CATALOGUE_TEST.map((m) => m.deezerId);
    expect(new Set(ids).size).toBe(ids.length);
    const cles = CATALOGUE_TEST.map((m) => `${normaliser(m.titre)}|${normaliser(m.artiste)}`);
    expect(new Set(cles).size).toBe(cles.length);
  });

  it.each(THEMES_PRINCIPAUX)('le thème « %s » est jouable', (theme) => {
    expect(themeJouable(CATALOGUE_TEST, theme)).toBe(true);
  });

  it.each(STYLES)('le style « %s » est jouable', (style) => {
    expect(themeJouable(CATALOGUE_TEST, `style-${style}`)).toBe(true);
  });

  it.each([1970, 1980, 1990, 2000, 2010] as const)('les années %i sont jouables', (annee) => {
    expect(themeJouable(CATALOGUE_TEST, `decennie-${annee}`)).toBe(true);
  });
});
