import { describe, expect, it } from 'vitest';

import { formaterDate, formaterHeure, formaterNombre, formaterPourcentage, formaterSecondes } from './format';

describe('mise en forme', () => {
  it('sépare les milliers par une espace fine', () => {
    expect(formaterNombre(0)).toBe('0');
    expect(formaterNombre(850)).toBe('850');
    expect(formaterNombre(5170)).toBe('5 170');
    expect(formaterNombre(1234567)).toBe('1 234 567');
  });

  it('affiche les secondes avec une virgule et un chiffre après', () => {
    expect(formaterSecondes(2430)).toBe('2,4');
    expect(formaterSecondes(15000)).toBe('15,0');
  });

  it('affiche un pourcentage arrondi', () => {
    expect(formaterPourcentage(0.742)).toBe('74\u202f%');
    expect(formaterPourcentage(1)).toBe('100\u202f%');
  });

  it('affiche une date courte, avec l’année seulement si elle diffère', () => {
    const aujourdhui = new Date(2026, 11, 6);
    expect(formaterDate(new Date(2026, 11, 6, 23, 8), aujourdhui)).toBe('6 déc.');
    expect(formaterDate(new Date(2026, 4, 1), aujourdhui)).toBe('1 mai');
    expect(formaterDate(new Date(2025, 0, 15), aujourdhui)).toBe('15 janv. 2025');
    expect(formaterHeure(new Date(2026, 11, 6, 9, 5))).toBe('9 h 05');
  });
});
