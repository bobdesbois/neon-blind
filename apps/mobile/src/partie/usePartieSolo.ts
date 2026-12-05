import {
  CATALOGUE_TEST,
  creerPartie,
  demarrerEcoute,
  DUREE_ECOUTE_S,
  DUREE_REVELATION_S,
  mancheCourante,
  NOMBRE_MANCHES,
  type Partie,
  passerMancheSuivante,
  plusRienARepondre,
  remplacerMorceauCourant,
  repondreArtiste,
  repondreTitre,
  terminerEcoute,
  type ThemeId,
} from '@neon-blind/shared';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';

import { useLecteurExtrait } from '@/src/audio/useLecteurExtrait';

/** En Solo, une fois qu'il n'y a plus rien à répondre, on passe à la révélation après ce court délai. */
const DELAI_APRES_DERNIERE_REPONSE_MS = 1500;

function vibrer(juste: boolean) {
  Haptics.notificationAsync(
    juste ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
  ).catch(() => {
    // Pas de vibreur : tant pis.
  });
}

/**
 * Chef d'orchestre d'une partie Solo : relie les règles du jeu (packages/shared) au son et au temps.
 *
 * Pour chaque manche :
 *  1. préparation : charge l'extrait (et précharge celui de la manche suivante), puis le joue ;
 *     si l'extrait est indisponible, le morceau est remplacé ;
 *  2. écoute : le chrono part au VRAI démarrage du son ; il s'arrête à la fin du temps,
 *     ou peu après la dernière réponse possible ;
 *  3. révélation pendant quelques secondes (la musique continue), puis manche suivante.
 */
export function usePartieSolo(theme: ThemeId) {
  const creer = useCallback(
    () =>
      creerPartie(
        CATALOGUE_TEST,
        { theme, nombreManches: NOMBRE_MANCHES.defaut, dureeEcouteS: DUREE_ECOUTE_S.defaut },
        Math.random,
      ),
    [theme],
  );
  const [partie, setPartie] = useState<Partie>(creer);

  const lecteur = useLecteurExtrait({
    onDemarrage: (debutMs) => setPartie((p) => demarrerEcoute(p, debutMs)),
  });
  const { charger, precharger, jouer, mettreEnPause, etat: etatLecteur, pochettes } = lecteur;

  const { phase, indexManche } = partie;
  const manche = phase === 'terminee' ? null : mancheCourante(partie);
  const idCourant = manche?.morceau.deezerId ?? null;
  const idSuivant = partie.manches[indexManche + 1]?.morceau.deezerId ?? null;
  const debutEcouteMs = manche?.debutEcouteMs ?? null;
  const dureeEcouteMs = partie.reglages.dureeEcouteS * 1000;
  const toutEstRepondu = manche ? plusRienARepondre(manche) : false;

  // 1. Préparation : on charge l'extrait de la manche et on précharge celui de la suivante.
  useEffect(() => {
    if (phase !== 'preparation' || idCourant === null) return;
    void charger(idCourant);
    if (idSuivant !== null) void precharger(idSuivant);
  }, [phase, idCourant, idSuivant, charger, precharger]);

  // Dès que l'extrait est prêt, on le joue (le chrono partira à son vrai démarrage).
  useEffect(() => {
    if (phase === 'preparation' && etatLecteur === 'pret') jouer();
  }, [phase, etatLecteur, jouer]);

  // Extrait indisponible : on le remplace par un autre morceau du thème.
  useEffect(() => {
    if (phase === 'preparation' && etatLecteur === 'erreur') {
      setPartie((p) => remplacerMorceauCourant(p, CATALOGUE_TEST, Math.random));
    }
  }, [phase, etatLecteur]);

  // 2. Écoute : fin du chrono, ou fin anticipée quand il n'y a plus rien à répondre.
  useEffect(() => {
    if (phase !== 'ecoute' || debutEcouteMs === null) return;
    const restant = debutEcouteMs + dureeEcouteMs - Date.now();
    const delai = toutEstRepondu ? Math.min(restant, DELAI_APRES_DERNIERE_REPONSE_MS) : restant;
    const minuterie = setTimeout(() => setPartie(terminerEcoute), Math.max(0, delai));
    return () => clearTimeout(minuterie);
  }, [phase, debutEcouteMs, dureeEcouteMs, toutEstRepondu]);

  // 3. Révélation : quelques secondes, puis manche suivante (ou fin de partie).
  useEffect(() => {
    if (phase !== 'revelation') return;
    const minuterie = setTimeout(() => setPartie(passerMancheSuivante), DUREE_REVELATION_S * 1000);
    return () => clearTimeout(minuterie);
  }, [phase, indexManche]);

  // Fin de partie : on coupe le son.
  useEffect(() => {
    if (phase === 'terminee') mettreEnPause();
  }, [phase, mettreEnPause]);

  const choisirTitre = (choix: string) => {
    const maintenant = Date.now();
    const apres = repondreTitre(partie, choix, maintenant);
    if (apres === partie) return; // réponse refusée (déjà répondu, trop tard…)
    vibrer(mancheCourante(apres).reponseTitre?.juste === true);
    setPartie((p) => repondreTitre(p, choix, maintenant));
  };

  const choisirArtiste = (choix: string) => {
    const maintenant = Date.now();
    const apres = repondreArtiste(partie, choix, maintenant);
    if (apres === partie) return;
    vibrer(mancheCourante(apres).reponseArtiste?.juste === true);
    setPartie((p) => repondreArtiste(p, choix, maintenant));
  };

  const rejouer = () => setPartie(creer());

  return {
    partie,
    manche,
    /** Vrai pendant que la musique joue (pour animer l'onde). */
    musiqueEnCours: etatLecteur === 'lecture',
    /** Pochette de l'album de la manche en cours (à montrer seulement à la révélation). */
    pochette: idCourant === null ? null : (pochettes.get(idCourant) ?? null),
    /** Pochettes de tous les morceaux joués (pour l'écran Résultats). */
    pochettes,
    choisirTitre,
    choisirArtiste,
    rejouer,
  };
}
