import { preload, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ExtraitIndisponible, recupererUrlExtrait } from '@/src/audio/deezer';

/** Si l'extrait n'a pas démarré au bout de ce délai après « jouer », on le considère en échec. */
const DELAI_MAX_DEMARRAGE_MS = 8000;
/** Au démarrage d'un extrait, sa position est forcément proche de 0 (en secondes). */
const POSITION_MAX_DEMARRAGE_S = 3;

export type EtatLecteur = 'vide' | 'chargement' | 'pret' | 'lecture' | 'pause' | 'erreur';

type Options = {
  /**
   * Appelé quand le son démarre VRAIMENT (pas au moment de l'appui) :
   * `debutMs` = heure du début de l'extrait, sert de départ au chrono de la manche.
   */
  onDemarrage?: (debutMs: number) => void;
};

/**
 * Lecteur d'extraits Deezer : charge un morceau, précharge le suivant, joue,
 * et repère l'instant réel où le son démarre.
 */
export function useLecteurExtrait({ onDemarrage }: Options = {}) {
  // Mises à jour de l'état toutes les 50 ms : assez précis pour le chrono.
  const lecteur = useAudioPlayer(null, { updateInterval: 50 });
  const statut = useAudioPlayerStatus(lecteur);

  const [source, setSource] = useState<string | null>(null);
  const [chargementUrl, setChargementUrl] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [debutMs, setDebutMs] = useState<number | null>(null);

  /** Adresses déjà demandées à Deezer (préchargement), par identifiant de morceau. */
  const urlsPrechargees = useRef(new Map<number, string>());
  /** Numéro du dernier chargement demandé : ignore les réponses d'un chargement dépassé. */
  const numeroChargement = useRef(0);
  const minuterieEchec = useRef<ReturnType<typeof setTimeout> | null>(null);
  const surDemarrage = useRef(onDemarrage);
  surDemarrage.current = onDemarrage;

  const annulerMinuterie = () => {
    if (minuterieEchec.current) {
      clearTimeout(minuterieEchec.current);
      minuterieEchec.current = null;
    }
  };

  /** Charge l'extrait d'un morceau (sans le jouer). */
  const charger = useCallback(
    async (deezerId: number) => {
      const numero = ++numeroChargement.current;
      annulerMinuterie();
      lecteur.pause();
      setErreur(null);
      setDebutMs(null);
      setChargementUrl(true);
      try {
        const url = urlsPrechargees.current.get(deezerId) ?? (await recupererUrlExtrait(deezerId));
        urlsPrechargees.current.delete(deezerId);
        if (numero !== numeroChargement.current) return; // un autre chargement a été demandé entre-temps
        lecteur.replace(url);
        setSource(url);
      } catch (e) {
        if (numero !== numeroChargement.current) return;
        setErreur(e instanceof ExtraitIndisponible ? e.message : 'Erreur inattendue au chargement');
      } finally {
        if (numero === numeroChargement.current) setChargementUrl(false);
      }
    },
    [lecteur],
  );

  /** Prépare l'extrait d'un morceau à l'avance (pour la manche suivante). Les échecs sont ignorés ici. */
  const precharger = useCallback(async (deezerId: number) => {
    try {
      const url = await recupererUrlExtrait(deezerId);
      urlsPrechargees.current.set(deezerId, url);
      await preload(url);
    } catch {
      // On réessaiera au moment de charger ce morceau.
    }
  }, []);

  const jouer = useCallback(() => {
    if (!source) return;
    lecteur.play();
    annulerMinuterie();
    minuterieEchec.current = setTimeout(() => {
      lecteur.pause();
      setErreur('L’extrait ne démarre pas (connexion trop lente ?)');
    }, DELAI_MAX_DEMARRAGE_MS);
  }, [lecteur, source]);

  const mettreEnPause = useCallback(() => {
    annulerMinuterie();
    lecteur.pause();
  }, [lecteur]);

  // Repère le vrai démarrage : le son joue et la position a avancé.
  // Heure de début = maintenant − position déjà jouée.
  // La position doit être proche de 0 : on ignore un état périmé de l'extrait précédent.
  useEffect(() => {
    if (debutMs === null && statut.playing && statut.currentTime > 0 && statut.currentTime < POSITION_MAX_DEMARRAGE_S) {
      annulerMinuterie();
      const debut = Date.now() - statut.currentTime * 1000;
      setDebutMs(debut);
      surDemarrage.current?.(debut);
    }
  }, [debutMs, statut.playing, statut.currentTime]);

  useEffect(() => annulerMinuterie, []);

  let etat: EtatLecteur;
  if (erreur) etat = 'erreur';
  else if (chargementUrl) etat = 'chargement';
  else if (!source) etat = 'vide';
  else if (statut.playing) etat = 'lecture';
  else if (!statut.isLoaded) etat = 'chargement';
  else etat = debutMs === null ? 'pret' : 'pause';

  return {
    etat,
    erreur,
    /** Heure du vrai démarrage de l'extrait (null tant qu'il n'a pas démarré). */
    debutMs,
    positionS: statut.currentTime,
    dureeS: statut.duration,
    charger,
    precharger,
    jouer,
    mettreEnPause,
  };
}
