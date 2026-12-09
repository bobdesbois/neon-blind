import { DUREE_REVELATION_S, PARTIE_EN_LIGNE, type PhaseEnLigne, phaseEnLigne } from '@neon-blind/shared';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useLecteurExtrait } from '@/src/audio/useLecteurExtrait';
import {
  demanderExtrait,
  lireManches,
  type MancheEnLigne,
  mesurerDecalage,
  terminerSalon,
} from '@/src/supabase/partieEnLigne';

/** Fréquence de mise à jour de l'heure (et donc de la phase de jeu). */
const TIC_MS = 100;
/** Délai minimal entre deux relectures de l'horaire (choix pas encore reçus…). */
const RELECTURE_MIN_MS = 1500;
const PRECHARGEMENT_MS = PARTIE_EN_LIGNE.prechargementS * 1000;

/**
 * Chef d'orchestre d'une partie en ligne. La base a fixé l'horaire de toutes les manches ;
 * chaque téléphone le suit sur l'horloge du serveur :
 *  - règle sa montre sur celle du serveur (décalage mesuré au début) ;
 *  - charge l'extrait de la manche suivante pendant la révélation (ou la préparation) ;
 *  - le lance pile à l'heure de départ, et l'arrête à la fin de l'écoute ;
 *  - à la fin, demande à la base de clore la partie.
 */
export function usePartieEnLigne(salonId: string) {
  /** Heure serveur − heure du téléphone, en ms (null tant que pas mesuré). */
  const [decalage, setDecalage] = useState<number | null>(null);
  const [horaire, setHoraire] = useState<MancheEnLigne[]>([]);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  /** Réponses choisies, par numéro de manche (vérifiées par la base à l'étape suivante). */
  const [reponses, setReponses] = useState<ReadonlyMap<number, string>>(new Map());

  const recuperer = useCallback((numero: number) => demanderExtrait(salonId, numero), [salonId]);
  const lecteur = useLecteurExtrait({ recuperer });
  const { charger, precharger, jouer, mettreEnPause, etat: etatLecteur } = lecteur;

  // 1. Réglage de l'horloge, puis horaire des manches.
  const derniereRelecture = useRef(0);
  const relire = useCallback(async () => {
    derniereRelecture.current = Date.now();
    const manches = await lireManches(salonId);
    if (manches) setHoraire(manches);
  }, [salonId]);

  useEffect(() => {
    let annule = false;
    void mesurerDecalage().then((mesure) => {
      if (annule) return;
      // Échec de la mesure : on fait comme si les deux horloges étaient d'accord.
      setDecalage(mesure ?? 0);
      void relire();
    });
    return () => {
      annule = true;
    };
  }, [relire]);

  // 2. L'heure du serveur, mise à jour en continu.
  useEffect(() => {
    if (decalage === null) return;
    setMaintenant(Date.now() + decalage);
    const minuterie = setInterval(() => setMaintenant(Date.now() + decalage), TIC_MS);
    return () => clearInterval(minuterie);
  }, [decalage]);

  const pret = decalage !== null && horaire.length > 0;
  const phase: PhaseEnLigne = pret ? phaseEnLigne(horaire, maintenant, DUREE_REVELATION_S) : { phase: 'preparation' };
  const numeroCourant = phase.phase === 'ecoute' || phase.phase === 'revelation' ? phase.numero : null;
  const manche = horaire.find((m) => m.numero === numeroCourant) ?? null;
  const prochaine = horaire.find((m) => m.debutMs > maintenant) ?? null;
  const fenetreProchaineOuverte = prochaine !== null && maintenant >= prochaine.debutMs - PRECHARGEMENT_MS;

  // 3. Relecture de l'horaire : au début (si raté), et quand les choix d'une manche deviennent disponibles.
  const besoinRelire =
    decalage !== null &&
    (horaire.length === 0 ||
      horaire.some((m) => m.choixTitres === null && maintenant >= m.debutMs - PRECHARGEMENT_MS));
  useEffect(() => {
    if (besoinRelire && Date.now() - derniereRelecture.current >= RELECTURE_MIN_MS) void relire();
  }, [besoinRelire, maintenant, relire]);

  // 4. Chargement des extraits.
  //    Écoute : la manche en cours (si elle n'est pas déjà prête) ; la suivante est seulement préchargée,
  //    pour ne pas couper le son. Préparation et révélation : la manche suivante, dès qu'elle est disponible.
  const chargee = useRef<number | null>(null);
  const prechargee = useRef<number | null>(null);
  useEffect(() => {
    if (!pret) return;
    let cible: number | null = null;
    if (phase.phase === 'ecoute') cible = phase.numero;
    else if (phase.phase !== 'terminee' && prochaine && fenetreProchaineOuverte) cible = prochaine.numero;
    if (cible !== null && chargee.current !== cible) {
      chargee.current = cible;
      void charger(cible);
    }
    if (phase.phase === 'ecoute' && prochaine && fenetreProchaineOuverte && prechargee.current !== prochaine.numero) {
      prechargee.current = prochaine.numero;
      void precharger(prochaine.numero);
    }
  }, [pret, phase, prochaine, fenetreProchaineOuverte, charger, precharger]);

  // 5. Départ du son pile à l'heure du serveur (ou tout de suite si l'extrait arrive en retard).
  const jouee = useRef<number | null>(null);
  useEffect(() => {
    const numero = chargee.current;
    if (decalage === null || etatLecteur !== 'pret' || numero === null || jouee.current === numero) return;
    const cible = horaire.find((m) => m.numero === numero);
    if (!cible) return;
    const heureServeur = Date.now() + decalage;
    if (heureServeur >= cible.finEcouteMs - 500) return; // trop tard pour cette manche
    const minuterie = setTimeout(
      () => {
        jouee.current = numero;
        jouer();
      },
      Math.max(0, cible.debutMs - heureServeur),
    );
    return () => clearTimeout(minuterie);
  }, [decalage, etatLecteur, horaire, jouer]);

  // 6. Fin de l'écoute : on coupe le son.
  const ecouteFinie = phase.phase === 'revelation' || phase.phase === 'terminee';
  useEffect(() => {
    if (ecouteFinie && etatLecteur === 'lecture') mettreEnPause();
  }, [ecouteFinie, etatLecteur, mettreEnPause]);

  // 7. Fin de partie : on la signale à la base (refusée si l'horloge du téléphone est en avance : on réessaie).
  const finDemandee = useRef(false);
  const terminee = phase.phase === 'terminee';
  useEffect(() => {
    if (!terminee || finDemandee.current) return;
    finDemandee.current = true;
    void terminerSalon(salonId).then((ok) => {
      if (!ok) setTimeout(() => (finDemandee.current = false), 2000);
    });
  }, [terminee, maintenant, salonId]);

  /** Réponse au titre (une seule par manche, pendant l'écoute). */
  const choisirTitre = useCallback(
    (choix: string) => {
      if (phase.phase !== 'ecoute') return;
      const numero = phase.numero;
      setReponses((avant) => (avant.has(numero) ? avant : new Map(avant).set(numero, choix)));
    },
    [phase],
  );

  return {
    /** Horloge réglée et horaire reçu. */
    pret,
    phase,
    /** Manche en cours d'écoute ou de révélation. */
    manche,
    /** Prochaine manche à démarrer (null après la dernière). */
    prochaine,
    /** Heure du serveur, en ms. */
    maintenantMs: maintenant,
    /** Pour convertir une heure du serveur en heure du téléphone : heure serveur − décalage. */
    decalageMs: decalage ?? 0,
    musiqueEnCours: etatLecteur === 'lecture',
    extraitEnErreur: etatLecteur === 'erreur',
    reponse: manche ? (reponses.get(manche.numero) ?? null) : null,
    choisirTitre,
  };
}
