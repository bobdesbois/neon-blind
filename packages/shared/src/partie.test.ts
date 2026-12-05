import { describe, expect, it } from 'vitest';

import { creerAlea } from './alea';
import { type Morceau, normaliser } from './catalogue';
import {
  creerPartie,
  demarrerEcoute,
  mancheCourante,
  type Partie,
  passerMancheSuivante,
  plusRienARepondre,
  pointsManche,
  remplacerMorceauCourant,
  repondreArtiste,
  repondreTitre,
  resumerPartie,
  terminerEcoute,
} from './partie';

/** Faux catalogue : 12 musiques de films (6 artistes) et 3 de dessins animés. */
const ARTISTES = ['Survivor', 'Queen', 'Bonnie Tyler', 'Kenny Loggins', 'Irene Cara', 'Berlin'];
const CATALOGUE: Morceau[] = [
  ...Array.from({ length: 12 }, (_, i): Morceau => ({
    deezerId: i + 1,
    titre: `Film ${i + 1}`,
    artiste: ARTISTES[i % ARTISTES.length]!,
    annee: 1980 + i,
    themes: ['films'],
  })),
  ...Array.from({ length: 3 }, (_, i): Morceau => ({
    deezerId: 100 + i,
    titre: `Générique ${i + 1}`,
    artiste: `Chanteur ${i + 1}`,
    annee: 2010,
    themes: ['dessins-animes'],
  })),
];

const REGLAGES = { theme: 'films', nombreManches: 10, dureeEcouteS: 15 } as const;

function nouvellePartie(graine = 42): Partie {
  return creerPartie(CATALOGUE, REGLAGES, creerAlea(graine));
}

/** Démarre l'écoute de la manche courante à l'instant 0. */
function ecouter(partie: Partie): Partie {
  return demarrerEcoute(partie, 0);
}

function bonTitre(partie: Partie): string {
  return mancheCourante(partie).morceau.titre;
}

function mauvaisTitre(partie: Partie): string {
  const manche = mancheCourante(partie);
  return manche.choixTitres.find((t) => t !== manche.morceau.titre)!;
}

describe('création d’une partie', () => {
  it('prépare 10 manches avec 10 morceaux différents du thème', () => {
    const partie = nouvellePartie();
    expect(partie.manches).toHaveLength(10);
    const ids = partie.manches.map((m) => m.morceau.deezerId);
    expect(new Set(ids).size).toBe(10);
    expect(partie.manches.every((m) => m.morceau.themes.includes('films'))).toBe(true);
    expect(partie.phase).toBe('preparation');
  });

  it('propose 4 titres différents, dont le bon, tous du même thème', () => {
    const titresFilms = new Set(CATALOGUE.filter((m) => m.themes.includes('films')).map((m) => m.titre));
    for (const manche of nouvellePartie().manches) {
      expect(manche.choixTitres).toHaveLength(4);
      expect(new Set(manche.choixTitres.map(normaliser)).size).toBe(4);
      expect(manche.choixTitres).toContain(manche.morceau.titre);
      expect(manche.choixTitres.every((t) => titresFilms.has(t))).toBe(true);
    }
  });

  it('propose 4 artistes différents, dont le bon', () => {
    for (const manche of nouvellePartie().manches) {
      expect(manche.choixArtistes).toHaveLength(4);
      expect(new Set(manche.choixArtistes.map(normaliser)).size).toBe(4);
      expect(manche.choixArtistes).toContain(manche.morceau.artiste);
    }
  });

  it('le bon titre n’est pas toujours à la même place', () => {
    const positions = nouvellePartie().manches.map((m) => m.choixTitres.indexOf(m.morceau.titre));
    expect(new Set(positions).size).toBeGreaterThan(1);
  });

  it('la même graine donne la même partie (tirages reproductibles)', () => {
    expect(nouvellePartie(7)).toEqual(nouvellePartie(7));
  });

  it('réduit le nombre de manches s’il n’y a pas assez de morceaux', () => {
    const partie = creerPartie(CATALOGUE, { ...REGLAGES, nombreManches: 20 }, creerAlea(1));
    expect(partie.manches).toHaveLength(12);
  });

  it('ramène la durée d’écoute entre 5 et 30 s', () => {
    expect(creerPartie(CATALOGUE, { ...REGLAGES, dureeEcouteS: 2 }, creerAlea(1)).reglages.dureeEcouteS).toBe(5);
    expect(creerPartie(CATALOGUE, { ...REGLAGES, dureeEcouteS: 99 }, creerAlea(1)).reglages.dureeEcouteS).toBe(30);
  });

  it('refuse un thème trop peu fourni', () => {
    expect(() => creerPartie(CATALOGUE, { ...REGLAGES, theme: 'dessins-animes' }, creerAlea(1))).toThrow();
  });
});

describe('déroulé d’une manche', () => {
  it('on ne peut pas répondre avant le démarrage de l’extrait', () => {
    const partie = nouvellePartie();
    expect(repondreTitre(partie, bonTitre(partie), 1000)).toBe(partie);
  });

  it('bon titre en 3 s sur 15 : 900 points', () => {
    let partie = ecouter(nouvellePartie());
    partie = repondreTitre(partie, bonTitre(partie), 3000);
    expect(mancheCourante(partie).reponseTitre).toEqual({
      choix: bonTitre(partie),
      juste: true,
      tempsMs: 3000,
      points: 900,
    });
  });

  it('une seule tentative pour le titre', () => {
    let partie = ecouter(nouvellePartie());
    partie = repondreTitre(partie, mauvaisTitre(partie), 2000);
    const apresSecondeTentative = repondreTitre(partie, bonTitre(partie), 3000);
    expect(apresSecondeTentative).toBe(partie);
    expect(mancheCourante(partie).reponseTitre?.points).toBe(0);
  });

  it('après un bon titre, l’artiste juste rapporte 250 + 250 × temps restant / durée', () => {
    let partie = ecouter(nouvellePartie());
    partie = repondreTitre(partie, bonTitre(partie), 3000);
    partie = repondreArtiste(partie, mancheCourante(partie).morceau.artiste, 6000);
    // 9 s restantes sur 15 : 250 + 150 = 400
    expect(mancheCourante(partie).reponseArtiste?.points).toBe(400);
    expect(plusRienARepondre(mancheCourante(partie))).toBe(true);
  });

  it('après un mauvais titre, on peut quand même trouver l’artiste', () => {
    let partie = ecouter(nouvellePartie());
    partie = repondreTitre(partie, mauvaisTitre(partie), 2000);
    expect(mancheCourante(partie).reponseTitre?.points).toBe(0);
    expect(plusRienARepondre(mancheCourante(partie))).toBe(false);
    partie = repondreArtiste(partie, mancheCourante(partie).morceau.artiste, 6000);
    expect(mancheCourante(partie).reponseArtiste?.points).toBe(400);
    expect(pointsManche(mancheCourante(partie))).toBe(400);
    expect(plusRienARepondre(mancheCourante(partie))).toBe(true);
  });

  it('impossible de répondre à l’artiste avant le titre', () => {
    const partie = ecouter(nouvellePartie());
    expect(repondreArtiste(partie, mancheCourante(partie).morceau.artiste, 1000)).toBe(partie);
  });

  it('une réponse après la fin du chrono est ignorée', () => {
    const partie = ecouter(nouvellePartie());
    expect(repondreTitre(partie, bonTitre(partie), 15_000)).toBe(partie);
    expect(repondreTitre(partie, bonTitre(partie), 20_000)).toBe(partie);
  });

  it('plus de réponse possible pendant la révélation', () => {
    const partie = terminerEcoute(ecouter(nouvellePartie()));
    expect(partie.phase).toBe('revelation');
    expect(repondreTitre(partie, bonTitre(partie), 1000)).toBe(partie);
  });
});

describe('extrait impossible à jouer', () => {
  it('remplace le morceau par un autre du thème, jamais utilisé, et l’écarte', () => {
    const partie = nouvellePartie();
    const ancien = mancheCourante(partie).morceau.deezerId;
    const apres = remplacerMorceauCourant(partie, CATALOGUE, creerAlea(3));
    const nouveau = mancheCourante(apres).morceau;
    expect(nouveau.deezerId).not.toBe(ancien);
    expect(nouveau.themes).toContain('films');
    expect(partie.manches.some((m) => m.morceau.deezerId === nouveau.deezerId)).toBe(false);
    expect(apres.ecartes).toEqual([ancien]);
    expect(apres.manches).toHaveLength(10);
  });

  it('retire la manche quand il n’y a plus de morceau de rechange', () => {
    // 12 musiques de films, 10 manches : 2 remplacements possibles, puis plus rien.
    let partie = nouvellePartie();
    partie = remplacerMorceauCourant(partie, CATALOGUE, creerAlea(1));
    partie = remplacerMorceauCourant(partie, CATALOGUE, creerAlea(2));
    expect(partie.manches).toHaveLength(10);
    partie = remplacerMorceauCourant(partie, CATALOGUE, creerAlea(3));
    expect(partie.manches).toHaveLength(9);
    expect(partie.phase).toBe('preparation');
    expect(partie.ecartes).toHaveLength(3);
  });

  it('ne fait rien une fois l’écoute commencée', () => {
    const partie = ecouter(nouvellePartie());
    expect(remplacerMorceauCourant(partie, CATALOGUE, creerAlea(1))).toBe(partie);
  });
});

describe('partie complète', () => {
  it('10 manches, puis « terminée », avec le bon bilan', () => {
    let partie = nouvellePartie();

    for (let i = 0; i < 10; i++) {
      expect(partie.indexManche).toBe(i);
      partie = ecouter(partie);
      if (i % 2 === 0) {
        // Une manche sur deux : titre en 3 s (900) puis artiste en 6 s (400).
        partie = repondreTitre(partie, bonTitre(partie), 3000);
        partie = repondreArtiste(partie, mancheCourante(partie).morceau.artiste, 6000);
      } else {
        // L'autre : mauvais titre.
        partie = repondreTitre(partie, mauvaisTitre(partie), 2000);
      }
      partie = passerMancheSuivante(terminerEcoute(partie));
    }

    expect(partie.phase).toBe('terminee');
    expect(resumerPartie(partie)).toEqual({
      score: 5 * (900 + 400),
      nombreManches: 10,
      titresTrouves: 5,
      artistesTrouves: 5,
      tempsMoyenTitreMs: 3000,
      cumulTempsJustesMs: 5 * (3000 + 6000),
      // Titre : 900 − 500 de base ; artiste : 400 − 250 de base.
      bonusVitesse: 5 * (400 + 150),
    });
  });

  it('on ne passe pas à la manche suivante sans révélation', () => {
    const partie = ecouter(nouvellePartie());
    expect(passerMancheSuivante(partie)).toBe(partie);
  });
});
