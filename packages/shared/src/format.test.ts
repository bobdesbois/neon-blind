import { describe, expect, it } from 'vitest';

import { formaterNombre, formaterSecondes } from './format';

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
});
