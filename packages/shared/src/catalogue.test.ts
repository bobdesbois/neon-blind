import { describe, expect, it } from 'vitest';

import { appartientAuTheme, decennieDe, manchesMax, type Morceau, sansDoublons, themeJouable } from './catalogue';

function morceau(id: number, artiste: string, annee: number | null, themes: Morceau['themes'] = []): Morceau {
  return { deezerId: id, titre: `Titre ${id}`, artiste, annee, themes };
}

describe('décennies', () => {
  it('range une année dans sa décennie', () => {
    expect(decennieDe(1987)).toBe(1980);
    expect(decennieDe(2000)).toBe(2000);
    expect(decennieDe(2024)).toBe(2020);
  });

  it('ignore les années hors des thèmes (avant 1970)', () => {
    expect(decennieDe(1965)).toBeNull();
  });
});

describe('appartenance à un thème', () => {
  const bo = morceau(1, 'Survivor', 1982, ['films']);

  it('« Tous styles » contient tous les morceaux', () => {
    expect(appartientAuTheme(bo, 'tous-styles')).toBe(true);
  });

  it('un thème principal suit la liste du morceau', () => {
    expect(appartientAuTheme(bo, 'films')).toBe(true);
    expect(appartientAuTheme(bo, 'dessins-animes')).toBe(false);
    expect(appartientAuTheme(bo, 'style-rock')).toBe(false);
  });

  it('la décennie est déduite de l’année', () => {
    expect(appartientAuTheme(bo, 'decennie-1980')).toBe(true);
    expect(appartientAuTheme(bo, 'decennie-1990')).toBe(false);
  });

  it('sans année, le morceau n’est dans aucune décennie', () => {
    expect(appartientAuTheme(morceau(2, 'X', null), 'decennie-1980')).toBe(false);
  });
});

describe('thème jouable : au moins 10 morceaux et 4 artistes différents', () => {
  const artistes = ['A', 'B', 'C', 'D', 'E'];
  const dixMorceaux = Array.from({ length: 10 }, (_, i) => morceau(i, artistes[i % 5]!, 1990, ['films']));

  it('10 morceaux et 5 artistes : jouable', () => {
    expect(themeJouable(dixMorceaux, 'films')).toBe(true);
  });

  it('autant de manches possibles que de morceaux dans le thème', () => {
    expect(manchesMax(dixMorceaux, 'films')).toBe(10);
    expect(manchesMax(dixMorceaux, 'dessins-animes')).toBe(0);
  });

  it('9 morceaux : pas jouable', () => {
    expect(themeJouable(dixMorceaux.slice(0, 9), 'films')).toBe(false);
  });

  it('seulement 3 artistes différents : pas jouable', () => {
    const troisArtistes = Array.from({ length: 12 }, (_, i) => morceau(i, artistes[i % 3]!, 1990, ['films']));
    expect(themeJouable(troisArtistes, 'films')).toBe(false);
  });

  it('thème vide : pas jouable', () => {
    expect(themeJouable(dixMorceaux, 'style-rock')).toBe(false);
  });
});

describe('suppression des doublons', () => {
  it('ne tient pas compte des majuscules ni des espaces autour', () => {
    expect(sansDoublons(['Queen', 'queen ', 'ABBA'])).toEqual(['Queen', 'ABBA']);
  });
});
