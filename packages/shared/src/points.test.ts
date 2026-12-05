import { describe, expect, it } from 'vitest';

import { pointsArtiste, pointsTitre } from './points';

const QUINZE_S = 15_000;

describe('points du titre : 500 + 500 × (temps restant / durée)', () => {
  it('réponse instantanée : 1000 points', () => {
    expect(pointsTitre(QUINZE_S, QUINZE_S)).toBe(1000);
  });

  it('réponse en 3 s sur 15 s (12 s restantes) : 900 points', () => {
    expect(pointsTitre(12_000, QUINZE_S)).toBe(900);
  });

  it('réponse à la toute fin : 500 points', () => {
    expect(pointsTitre(0, QUINZE_S)).toBe(500);
  });

  it('arrondit au point près', () => {
    // 500 + 500 × 10/15 = 833,33…
    expect(pointsTitre(10_000, QUINZE_S)).toBe(833);
  });

  it('ne dépasse jamais les bornes, même avec des temps incohérents', () => {
    expect(pointsTitre(20_000, QUINZE_S)).toBe(1000);
    expect(pointsTitre(-5_000, QUINZE_S)).toBe(500);
  });
});

describe('points de l’artiste : 250 + 250 × (temps restant / durée)', () => {
  it('réponse instantanée : 500 points', () => {
    expect(pointsArtiste(QUINZE_S, QUINZE_S)).toBe(500);
  });

  it('12 s restantes sur 15 : 450 points', () => {
    expect(pointsArtiste(12_000, QUINZE_S)).toBe(450);
  });

  it('à la toute fin : 250 points', () => {
    expect(pointsArtiste(0, QUINZE_S)).toBe(250);
  });
});
