import { describe, expect, it } from 'vitest';

import { PAYS, pourRecherche, rechercher, regionDuPays, trouverPays, trouverRegion } from './pays';
import { AVATARS, erreurPseudo, estAvatar, nettoyerPseudo } from './profil';

describe('pseudo', () => {
  it('nettoie les espaces en trop', () => {
    expect(nettoyerPseudo('  Néon   Thomas ')).toBe('Néon Thomas');
  });

  it('accepte lettres accentuées, chiffres et - _ . \'', () => {
    expect(erreurPseudo('Zoé_42')).toBeNull();
    expect(erreurPseudo("D'Artagnan-3.0")).toBeNull();
  });

  it('refuse trop court, trop long ou caractères spéciaux', () => {
    expect(erreurPseudo(' a ')).toBe('tropCourt');
    expect(erreurPseudo('x'.repeat(21))).toBe('tropLong');
    expect(erreurPseudo('Moi<script>')).toBe('caracteres');
    expect(erreurPseudo('😎 cool')).toBe('caracteres');
  });
});

describe('avatars', () => {
  it('12 avatars différents, reconnus', () => {
    expect(new Set(AVATARS).size).toBe(12);
    expect(estAvatar('micro')).toBe(true);
    expect(estAvatar('photo')).toBe(false);
  });
});

describe('pays et régions', () => {
  it('liste complète, codes uniques', () => {
    expect(PAYS.length).toBeGreaterThan(240);
    expect(new Set(PAYS.map((p) => p.code)).size).toBe(PAYS.length);
  });

  it('noms en français, régions du premier niveau', () => {
    expect(trouverPays('DE')?.nom).toBe('Allemagne');
    expect(trouverRegion('FR-BRE')?.nom).toBe('Bretagne');
    expect(trouverPays('FR')?.regions.some((r) => r.nom === 'Auvergne-Rhône-Alpes')).toBe(true);
    // Pas les départements :
    expect(trouverRegion('FR-35')).toBeUndefined();
  });

  it('une région doit appartenir au pays choisi', () => {
    expect(regionDuPays('FR', 'FR-BRE')).toBe(true);
    expect(regionDuPays('BE', 'FR-BRE')).toBe(false);
    expect(regionDuPays(null, 'FR-BRE')).toBe(false);
    expect(regionDuPays('FR', null)).toBe(true);
  });

  it('recherche sans accents ni majuscules', () => {
    expect(pourRecherche(' Île-de-France ')).toBe('ile-de-france');
    expect(rechercher(PAYS, 'etats-u').map((p) => p.code)).toContain('US');
    expect(rechercher(trouverPays('FR')?.regions ?? [], 'rhone').map((r) => r.code)).toEqual(['FR-ARA']);
  });
});
