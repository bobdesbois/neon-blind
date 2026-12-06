import { describe, expect, it } from 'vitest';

import { ajusterDureeEcoute, ajusterNombreManches } from './regles';

describe('ajustement des réglages retenus', () => {
  it('durée d’écoute : dans les limites et sur un cran de 5 s', () => {
    expect(ajusterDureeEcoute(20)).toBe(20);
    expect(ajusterDureeEcoute(17)).toBe(15);
    expect(ajusterDureeEcoute(2)).toBe(5);
    expect(ajusterDureeEcoute(99)).toBe(30);
    expect(ajusterDureeEcoute(Number.NaN)).toBe(15);
  });

  it('manches : le plus grand choix possible pour le thème', () => {
    expect(ajusterNombreManches(15, 71)).toBe(15);
    expect(ajusterNombreManches(20, 13)).toBe(10);
    expect(ajusterNombreManches(12, 71)).toBe(10);
    expect(ajusterNombreManches(3, 71)).toBe(5);
  });
});
