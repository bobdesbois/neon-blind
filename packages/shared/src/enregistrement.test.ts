import { describe, expect, it } from 'vitest';

import { creerAlea } from './alea';
import { CATALOGUE_TEST } from './catalogue-test';
import { versEnregistrementSolo } from './enregistrement';
import {
  creerPartie,
  demarrerEcoute,
  mancheCourante,
  type Partie,
  passerMancheSuivante,
  repondreArtiste,
  repondreTitre,
  terminerEcoute,
} from './partie';

/** Joue une manche : départ à 0 ms, puis les réponses données, puis révélation et manche suivante. */
function jouerManche(partie: Partie, reponses: { titre?: 'bon' | 'faux'; artiste?: 'bon' | 'faux' }): Partie {
  let p = demarrerEcoute(partie, 0);
  const manche = mancheCourante(p);
  if (reponses.titre) {
    const choix =
      reponses.titre === 'bon' ? manche.morceau.titre : manche.choixTitres.find((t) => t !== manche.morceau.titre)!;
    p = repondreTitre(p, choix, 3000);
  }
  if (reponses.artiste) {
    const choix =
      reponses.artiste === 'bon'
        ? manche.morceau.artiste
        : manche.choixArtistes.find((a) => a !== manche.morceau.artiste)!;
    p = repondreArtiste(p, choix, 6000);
  }
  return passerMancheSuivante(terminerEcoute(p));
}

describe('fiche d’une partie Solo à enregistrer', () => {
  it('reprend chaque manche : réponse juste, fausse ou absente, temps et points', () => {
    let partie = creerPartie(
      CATALOGUE_TEST,
      { theme: 'films', nombreManches: 3, dureeEcouteS: 15 },
      creerAlea(7),
    );
    partie = jouerManche(partie, { titre: 'bon', artiste: 'bon' });
    partie = jouerManche(partie, { titre: 'faux', artiste: 'bon' });
    partie = jouerManche(partie, {});
    expect(partie.phase).toBe('terminee');

    const fiche = versEnregistrementSolo(partie, 'id-test', Date.UTC(2026, 11, 6, 20, 30));
    expect(fiche).toMatchObject({
      id: 'id-test',
      theme: 'films',
      duree_ecoute_s: 15,
      jouee_le: '2026-12-06T20:30:00.000Z',
    });
    expect(fiche.manches).toHaveLength(3);
    expect(fiche.manches[0]).toMatchObject({
      numero: 1,
      deezer_id: partie.manches[0]!.morceau.deezerId,
      titre_juste: true,
      temps_titre_ms: 3000,
      points_titre: 900,
      artiste_juste: true,
      temps_artiste_ms: 6000,
      points_artiste: 400,
    });
    expect(fiche.manches[1]).toMatchObject({ titre_juste: false, points_titre: 0, artiste_juste: true, points_artiste: 400 });
    expect(fiche.manches[2]).toMatchObject({
      titre_juste: null,
      temps_titre_ms: null,
      points_titre: 0,
      artiste_juste: null,
      temps_artiste_ms: null,
      points_artiste: 0,
    });
  });
});
