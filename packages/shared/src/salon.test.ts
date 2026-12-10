import { describe, expect, it } from 'vitest';

import { classerJoueurs, codeComplet, departPossible, nettoyerCode, phaseEnLigne, SALON, secondesAvantDepart } from './salon';

describe('nettoyerCode', () => {
  it('met en majuscules et retire espaces et caractères impossibles', () => {
    expect(nettoyerCode(' k7-nx ')).toBe('K7NX');
    expect(nettoyerCode('io01ab')).toBe('AB');
  });

  it('garde au plus 4 caractères', () => {
    expect(nettoyerCode('ABCDEFG')).toBe('ABCD');
  });
});

describe('codeComplet', () => {
  it('exige 4 caractères permis', () => {
    expect(codeComplet('K7NX')).toBe(true);
    expect(codeComplet('K7N')).toBe(false);
    expect(codeComplet('K7NO')).toBe(false);
    expect(codeComplet('k7nx')).toBe(false);
  });
});

describe('departPossible', () => {
  const base = { prive: false, nombreJoueurs: 2, estCreateur: false, departPrevuMs: 20_000, maintenantMs: 0 };

  it('salon public : seulement une fois le délai écoulé, à 2 joueurs ou plus', () => {
    expect(departPossible(base)).toBe(false);
    expect(departPossible({ ...base, maintenantMs: 20_000 })).toBe(true);
    expect(departPossible({ ...base, nombreJoueurs: 1, maintenantMs: 99_000 })).toBe(false);
  });

  it('salon privé : seulement à la demande du créateur, à 2 joueurs ou plus', () => {
    const prive = { ...base, prive: true, departPrevuMs: null };
    expect(departPossible(prive)).toBe(false);
    expect(departPossible({ ...prive, estCreateur: true })).toBe(true);
    expect(departPossible({ ...prive, estCreateur: true, nombreJoueurs: 1 })).toBe(false);
  });

  it('salon plein : départ immédiat', () => {
    expect(departPossible({ ...base, nombreJoueurs: SALON.joueursMax })).toBe(true);
  });
});

describe('secondesAvantDepart', () => {
  it('arrondit au-dessus et ne descend pas sous zéro', () => {
    expect(secondesAvantDepart(20_000, 0)).toBe(20);
    expect(secondesAvantDepart(20_000, 19_001)).toBe(1);
    expect(secondesAvantDepart(20_000, 25_000)).toBe(0);
  });
});

describe('phaseEnLigne', () => {
  // 2 manches de 15 s, révélation de 8 s : manche 1 de 5 000 à 20 000, manche 2 de 28 000 à 43 000.
  const horaire = [
    { numero: 1, debutMs: 5_000, finEcouteMs: 20_000 },
    { numero: 2, debutMs: 28_000, finEcouteMs: 43_000 },
  ];
  const phase = (maintenantMs: number) => phaseEnLigne(horaire, maintenantMs, 8);

  it('suit l’horaire : préparation, écoute, révélation, manche suivante, fin', () => {
    expect(phase(0)).toEqual({ phase: 'preparation' });
    expect(phase(5_000)).toEqual({ phase: 'ecoute', numero: 1 });
    expect(phase(19_999)).toEqual({ phase: 'ecoute', numero: 1 });
    expect(phase(20_000)).toEqual({ phase: 'revelation', numero: 1 });
    expect(phase(28_000)).toEqual({ phase: 'ecoute', numero: 2 });
    expect(phase(43_000)).toEqual({ phase: 'revelation', numero: 2 });
    expect(phase(51_000)).toEqual({ phase: 'terminee' });
  });

  it('sans horaire : préparation', () => {
    expect(phaseEnLigne([], 99_000, 8)).toEqual({ phase: 'preparation' });
  });
});

describe('classerJoueurs', () => {
  const joueur = (userId: string, score: number, tempsJustesMs: number) => ({ userId, pseudo: userId, score, tempsJustesMs });

  it('classe par score, puis par temps de réponse justes cumulé', () => {
    const classement = classerJoueurs([joueur('a', 900, 3000), joueur('b', 1500, 9000), joueur('c', 900, 2000)]);
    expect(classement.map((j) => [j.userId, j.rang])).toEqual([
      ['b', 1],
      ['c', 2],
      ['a', 3],
    ]);
  });

  it('égalité parfaite : même rang', () => {
    const classement = classerJoueurs([joueur('b', 500, 1000), joueur('a', 500, 1000), joueur('c', 0, 0)]);
    expect(classement.map((j) => [j.userId, j.rang])).toEqual([
      ['a', 1],
      ['b', 1],
      ['c', 3],
    ]);
  });
});
