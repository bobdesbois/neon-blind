import {
  CATALOGUE_TEST,
  creerPartie,
  demarrerEcoute,
  DUREE_REVELATION_S,
  mancheCourante,
  type Partie,
  passerMancheSuivante,
  plusRienARepondre,
  remplacerMorceauCourant,
  repondreArtiste,
  type ReglagesPartie,
  repondreTitre,
  terminerEcoute,
} from '@neon-blind/shared';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useLecteurExtrait } from '@/src/audio/useLecteurExtrait';

/** En Solo, une fois qu'il n'y a plus rien à répondre, on passe à la révélation après ce court délai. */
const DELAI_APRES_DERNIERE_REPONSE_MS = 1500;
/**
 * Après autant d'extraits impossibles à jouer d'affilée, on arrête la partie :
 * c'est sûrement la connexion (et on évite de bombarder Deezer de demandes).
 */
const ECHECS_MAX_D_AFFILEE = 3;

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
export function usePartieSolo({ theme, nombreManches, dureeEcouteS }: ReglagesPartie) {
  const creer = useCallback(
    () => creerPartie(CATALOGUE_TEST, { theme, nombreManches, dureeEcouteS }, Math.random),
    [theme, nombreManches, dureeEcouteS],
  );
  const [partie, setPartie] = useState<Partie>(creer);
  /** Identifiant unique de la partie (pour l'enregistrer une seule fois dans la base). */
  const [idPartie, setIdPartie] = useState(randomUUID);
  /** Vrai quand trop d'extraits ont échoué d'affilée : la partie est stoppée. */
  const [connexionPerdue, setConnexionPerdue] = useState(false);
  const echecsDAffilee = useRef(0);

  const lecteur = useLecteurExtrait({
    onDemarrage: (debutMs) => {
      echecsDAffilee.current = 0;
      setPartie((p) => demarrerEcoute(p, debutMs));
    },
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
  // Trop d'échecs d'affilée : on s'arrête (problème de connexion).
  useEffect(() => {
    if (phase !== 'preparation' || etatLecteur !== 'erreur') return;
    echecsDAffilee.current += 1;
    if (echecsDAffilee.current >= ECHECS_MAX_D_AFFILEE) {
      setConnexionPerdue(true);
      return;
    }
    setPartie((p) => remplacerMorceauCourant(p, CATALOGUE_TEST, Math.random));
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

  const rejouer = () => {
    echecsDAffilee.current = 0;
    setConnexionPerdue(false);
    setPartie(creer());
    setIdPartie(randomUUID());
  };

  return {
    partie,
    idPartie,
    manche,
    /** Les extraits ne se chargent plus (connexion ?) : la partie est stoppée, on peut réessayer. */
    connexionPerdue,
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
