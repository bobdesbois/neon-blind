import {
  DUREE_REVELATION_S,
  PARTIE_EN_LIGNE,
  type PhaseEnLigne,
  phaseEnLigne,
  type Reponse,
} from '@neon-blind/shared';
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef, useState } from 'react';

import { recupererPochette } from '@/src/audio/deezer';
import { useLecteurExtrait } from '@/src/audio/useLecteurExtrait';
import { useCompte } from '@/src/supabase/Compte';
import {
  demanderExtrait,
  lireManches,
  lireResultats,
  lireRevelation,
  type MancheEnLigne,
  mesurerDecalage,
  repondreArtisteEnLigne,
  repondreTitreEnLigne,
  type ResultatsEnLigne,
  type Revelation,
  terminerSalon,
} from '@/src/supabase/partieEnLigne';

/** Mes réponses à une manche, telles que la base les a validées. */
export type ReponsesManche = {
  titre: Reponse | null;
  /** Les 4 choix d'artiste, reçus avec le résultat du titre. */
  choixArtistes: string[] | null;
  artiste: Reponse | null;
  /** Une réponse est en route vers la base. */
  envoi: boolean;
  /** La base a refusé (trop tard) : plus de réponse possible à cette manche. */
  close: boolean;
};

const AUCUNE_REPONSE: ReponsesManche = { titre: null, choixArtistes: null, artiste: null, envoi: false, close: false };

/** Fréquence de mise à jour de l'heure (et donc de la phase de jeu). */
const TIC_MS = 100;
/** Délai minimal entre deux relectures de l'horaire (choix pas encore reçus…). */
const RELECTURE_MIN_MS = 1500;
/** Délai entre deux demandes de révélation (pas encore disponible, réseau…). */
const RELECTURE_REVELATION_MS = 700;
/** Délai entre deux demandes des résultats de fin de partie. */
const RELECTURE_RESULTATS_MS = 1500;
const PRECHARGEMENT_MS = PARTIE_EN_LIGNE.prechargementS * 1000;

/**
 * Chef d'orchestre d'une partie en ligne. La base a fixé l'horaire de toutes les manches ;
 * chaque téléphone le suit sur l'horloge du serveur :
 *  - règle sa montre sur celle du serveur (décalage mesuré au début) ;
 *  - charge l'extrait de la manche suivante pendant la révélation (ou la préparation) ;
 *  - le lance pile à l'heure de départ, et l'arrête à la fin de l'écoute ;
 *  - envoie les réponses à la base, qui dit juste ou faux et compte les points ;
 *  - à la fin de l'écoute, demande la révélation (réponse + classement provisoire) ;
 *  - à la fin, demande à la base de clore la partie, puis les résultats (classement final, relevé).
 */
export function usePartieEnLigne(salonId: string) {
  /** Heure serveur − heure du téléphone, en ms (null tant que pas mesuré). */
  const [decalage, setDecalage] = useState<number | null>(null);
  const [horaire, setHoraire] = useState<MancheEnLigne[]>([]);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  /** Mes réponses validées par la base, par numéro de manche. */
  const [reponses, setReponses] = useState<ReadonlyMap<number, ReponsesManche>>(new Map());
  const [revelations, setRevelations] = useState<ReadonlyMap<number, Revelation>>(new Map());
  const [pochettes, setPochettes] = useState<ReadonlyMap<number, string | null>>(new Map());
  const [resultats, setResultats] = useState<ResultatsEnLigne | null>(null);
  const compte = useCompte();
  const userId = compte.statut === 'connecte' ? compte.userId : null;

  const recuperer = useCallback((numero: number) => demanderExtrait(salonId, numero), [salonId]);
  const lecteur = useLecteurExtrait({ recuperer });
  const { charger, precharger, jouer, mettreEnPause, etat: etatLecteur } = lecteur;
  /** Heure du vrai démarrage du son en cours (pour le temps de réponse), toujours à jour. */
  const debutReel = useRef<number | null>(null);
  debutReel.current = lecteur.debutMs;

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

  // 6. Fin de l'écoute : on coupe le son à l'heure exacte de fin de SA manche.
  //    (Pas d'après `phase` : elle n'est mise à jour que tous les TIC_MS, et juste après le départ
  //    du son elle peut encore indiquer la révélation précédente, ce qui couperait le nouvel extrait.)
  useEffect(() => {
    if (etatLecteur !== 'lecture' || decalage === null) return;
    const enCours = horaire.find((m) => m.numero === jouee.current);
    if (!enCours) return;
    const reste = enCours.finEcouteMs - (Date.now() + decalage);
    if (reste <= 0) {
      mettreEnPause();
      return;
    }
    const minuterie = setTimeout(mettreEnPause, reste);
    return () => clearTimeout(minuterie);
  }, [etatLecteur, decalage, horaire, mettreEnPause]);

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

  // 8. Révélation : demandée à la base dès la fin de l'écoute (réessayée si pas encore prête).
  //    En reprenant une partie en pleine écoute, on demande aussi la révélation précédente : elle donne
  //    le classement et le score à jour.
  const numeroARevele =
    phase.phase === 'revelation'
      ? phase.numero
      : phase.phase === 'terminee'
        ? (horaire.at(-1)?.numero ?? null)
        : phase.phase === 'ecoute' && phase.numero > 1 && revelations.size === 0
          ? phase.numero - 1
          : null;
  const derniereDemandeRevelation = useRef(0);
  useEffect(() => {
    if (numeroARevele === null || revelations.has(numeroARevele)) return;
    if (Date.now() - derniereDemandeRevelation.current < RELECTURE_REVELATION_MS) return;
    derniereDemandeRevelation.current = Date.now();
    const numero = numeroARevele;
    void lireRevelation(salonId, numero).then((revelation) => {
      if (!revelation) return;
      setRevelations((avant) => new Map(avant).set(numero, revelation));
      void recupererPochette(revelation.deezerId).then((pochette) => {
        if (pochette) Image.prefetch(pochette).catch(() => undefined);
        setPochettes((avant) => new Map(avant).set(numero, pochette));
      });
    });
  }, [numeroARevele, revelations, maintenant, salonId]);

  // 8 bis. Fin de partie : résultats (classement final et mon relevé), puis les pochettes manquantes
  //    (manches dont on n'a pas vu la révélation).
  const derniereDemandeResultats = useRef(0);
  const pochettesConnues = useRef(pochettes);
  pochettesConnues.current = pochettes;
  useEffect(() => {
    if (!terminee || resultats) return;
    if (Date.now() - derniereDemandeResultats.current < RELECTURE_RESULTATS_MS) return;
    derniereDemandeResultats.current = Date.now();
    void lireResultats(salonId).then((lus) => {
      if (!lus) return;
      setResultats(lus);
      for (const m of lus.manches) {
        if (pochettesConnues.current.has(m.numero)) continue;
        void recupererPochette(m.deezerId).then((pochette) => {
          setPochettes((avant) => new Map(avant).set(m.numero, pochette));
        });
      }
    });
  }, [terminee, resultats, maintenant, salonId]);

  // 9. Réponses : envoyées à la base, qui renvoie juste/faux et les points.
  const majReponses = useCallback((numero: number, changement: Partial<ReponsesManche>) => {
    setReponses((avant) => new Map(avant).set(numero, { ...(avant.get(numero) ?? AUCUNE_REPONSE), ...changement }));
  }, []);
  /** Réponses en route (évite un double envoi sur deux appuis rapides). */
  const enRoute = useRef(new Set<string>());
  /** Temps de réponse mesuré par le téléphone : depuis le vrai démarrage du son (sinon depuis l'heure prévue). */
  const tempsTelephone = useCallback(
    (m: MancheEnLigne) => {
      const debut = chargee.current === m.numero ? debutReel.current : null;
      return debut !== null ? Date.now() - debut : Date.now() + (decalage ?? 0) - m.debutMs;
    },
    [decalage],
  );

  const mesReponses = manche ? (reponses.get(manche.numero) ?? AUCUNE_REPONSE) : AUCUNE_REPONSE;

  /** Réponse au titre (une seule par manche, pendant l'écoute). */
  const choisirTitre = useCallback(
    (choix: string) => {
      if (phase.phase !== 'ecoute' || !manche) return;
      const numero = manche.numero;
      const cle = `${numero}:titre`;
      if (mesReponses.titre || mesReponses.close || enRoute.current.has(cle)) return;
      enRoute.current.add(cle);
      majReponses(numero, { envoi: true });
      void repondreTitreEnLigne(salonId, numero, choix, tempsTelephone(manche)).then((resultat) => {
        enRoute.current.delete(cle);
        if (resultat === 'reseau') majReponses(numero, { envoi: false });
        else if (resultat === 'trop_tard') majReponses(numero, { envoi: false, close: true });
        else
          majReponses(numero, {
            envoi: false,
            titre: { choix, ...resultat.resultat },
            choixArtistes: resultat.choixArtistes,
          });
      });
    },
    [phase.phase, manche, mesReponses, salonId, tempsTelephone, majReponses],
  );

  /** Réponse à l'artiste (après le titre, juste ou faux). */
  const choisirArtiste = useCallback(
    (choix: string) => {
      if (phase.phase !== 'ecoute' || !manche) return;
      const numero = manche.numero;
      const cle = `${numero}:artiste`;
      if (!mesReponses.titre || mesReponses.artiste || mesReponses.close || enRoute.current.has(cle)) return;
      enRoute.current.add(cle);
      majReponses(numero, { envoi: true });
      void repondreArtisteEnLigne(salonId, numero, choix, tempsTelephone(manche)).then((resultat) => {
        enRoute.current.delete(cle);
        if (resultat === 'reseau') majReponses(numero, { envoi: false });
        else if (resultat === 'trop_tard') majReponses(numero, { envoi: false, close: true });
        else majReponses(numero, { envoi: false, artiste: { choix, ...resultat } });
      });
    },
    [phase.phase, manche, mesReponses, salonId, tempsTelephone, majReponses],
  );

  // 10. Mon score : celui de la dernière révélation, plus les points des manches pas encore révélées.
  const derniereRevelation = [...revelations.values()].reduce<Revelation | null>(
    (avant, r) => (!avant || r.numero > avant.numero ? r : avant),
    null,
  );
  const scoreRevele = derniereRevelation?.classement.find((c) => c.userId === userId)?.score ?? 0;
  let pointsEnAttente = 0;
  for (const [numero, r] of reponses) {
    if (numero > (derniereRevelation?.numero ?? 0)) pointsEnAttente += (r.titre?.points ?? 0) + (r.artiste?.points ?? 0);
  }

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
    /** Mes réponses à la manche en cours (validées par la base). */
    mesReponses,
    choisirTitre,
    choisirArtiste,
    /** Révélation de la manche en cours (null tant qu'elle n'est pas arrivée). */
    revelation: manche ? (revelations.get(manche.numero) ?? null) : null,
    pochette: manche ? (pochettes.get(manche.numero) ?? null) : null,
    /** Classement le plus récent (dernière manche révélée). */
    classement: derniereRevelation?.classement ?? [],
    score: scoreRevele + pointsEnAttente,
    userId,
    /** Fin de partie : classement final et mon relevé (null tant qu'ils ne sont pas arrivés). */
    resultats,
    /** Pochettes des morceaux, par numéro de manche. */
    pochettes,
  };
}
