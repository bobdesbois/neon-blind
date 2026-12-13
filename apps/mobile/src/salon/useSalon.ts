import { departPossible, SALON } from '@neon-blind/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/src/supabase/client';
import { useCompte } from '@/src/supabase/Compte';
import { lancerSalon, lireSalon, type Salon, signalerPresence } from '@/src/supabase/salons';

export type EtatSalon =
  | { statut: 'chargement' }
  | { statut: 'pret'; salon: Salon }
  /** On n'est pas (ou plus) membre de ce salon. */
  | { statut: 'absent' }
  | { statut: 'erreur' };

/** Relecture de secours, au cas où une annonce en direct se perdrait. */
const RELECTURE_MS = 10_000;
/** Fréquence de mise à jour du compte à rebours. */
const TIC_MS = 250;

/**
 * Suit un salon en direct :
 *  - relit son état à chaque annonce de la base (arrivée, départ, démarrage…) ;
 *  - sait qui a l'app ouverte sur ce salon (Presence) ;
 *  - en attente, donne signe de vie à la base (sinon elle nous retire au bout d'un moment) ;
 *  - tient l'heure du serveur à jour pour le compte à rebours ;
 *  - salon public : à la fin du délai, demande le départ (tous les téléphones le font,
 *    la base n'accepte qu'une fois).
 */
export function useSalon(salonId: string | null) {
  const compte = useCompte();
  const userId = compte.statut === 'connecte' ? compte.userId : null;
  const [etat, setEtat] = useState<EtatSalon>({ statut: 'chargement' });
  const [presents, setPresents] = useState<ReadonlySet<string>>(new Set());
  /** Heure serveur − heure du téléphone, en ms (mesurée à chaque lecture). */
  const decalage = useRef(0);
  const [maintenantServeurMs, setMaintenantServeurMs] = useState(() => Date.now());
  /** Numéro de la dernière lecture : on ignore les réponses d'une lecture dépassée. */
  const numeroLecture = useRef(0);

  const charger = useCallback(async () => {
    if (!salonId) return;
    const numero = ++numeroLecture.current;
    const lecture = await lireSalon(salonId);
    if (numero !== numeroLecture.current) return;
    if (lecture.statut === 'trouve') {
      decalage.current = lecture.decalageMs;
      setMaintenantServeurMs(Date.now() + lecture.decalageMs);
      setEtat({ statut: 'pret', salon: lecture.salon });
    } else if (lecture.statut === 'absent') {
      setEtat({ statut: 'absent' });
    } else {
      // Réseau en panne : on garde ce qui est affiché, s'il y a quelque chose.
      setEtat((avant) => (avant.statut === 'pret' ? avant : { statut: 'erreur' }));
    }
  }, [salonId]);

  // Première lecture.
  useEffect(() => {
    void charger();
  }, [charger]);

  // Canal en direct du salon : annonces de la base + présence des joueurs.
  useEffect(() => {
    if (!salonId || !userId) return;
    let actif = true;
    const canal = supabase.channel(`salon:${salonId}`, {
      config: { private: true, presence: { key: userId, enabled: true } },
    });
    canal
      .on('broadcast', { event: 'salon_modifie' }, () => void charger())
      .on('presence', { event: 'sync' }, () => setPresents(new Set(Object.keys(canal.presenceState()))));

    // Canal privé : la base vérifie le compte du joueur, il faut donc lui donner sa clé de session.
    void supabase.realtime.setAuth().then(() => {
      if (!actif) return;
      canal.subscribe((statut) => {
        if (statut === 'SUBSCRIBED') {
          void canal.track({ depuis: Date.now() });
          void charger(); // rattrape ce qui a pu changer avant l'abonnement
        }
      });
    });

    return () => {
      actif = false;
      void supabase.removeChannel(canal);
    };
  }, [salonId, userId, charger]);

  const salon = etat.statut === 'pret' ? etat.salon : null;
  const enAttente = salon?.statut === 'attente';

  // Relecture de secours, et à chaque retour dans l'app.
  useEffect(() => {
    if (!enAttente) return;
    const minuterie = setInterval(() => void charger(), RELECTURE_MS);
    const abonnement = AppState.addEventListener('change', (etatApp) => {
      if (etatApp === 'active') void charger();
    });
    return () => {
      clearInterval(minuterie);
      abonnement.remove();
    };
  }, [enAttente, charger]);

  // Signe de vie (salle d'attente) : tout de suite, régulièrement, et à chaque retour dans l'app.
  // Si la base nous a retirés entre-temps (app restée trop longtemps en arrière-plan), on relit.
  useEffect(() => {
    if (!enAttente || !salonId) return;
    const signaler = () =>
      void signalerPresence(salonId).then((present) => {
        if (present === false) void charger();
      });
    signaler();
    const minuterie = setInterval(signaler, SALON.signeDeVieS * 1000);
    const abonnement = AppState.addEventListener('change', (etatApp) => {
      if (etatApp === 'active') signaler();
    });
    return () => {
      clearInterval(minuterie);
      abonnement.remove();
    };
  }, [enAttente, salonId, charger]);

  // Compte à rebours (salon public).
  const avecCompteARebours = enAttente && salon?.departPrevuMs != null;
  useEffect(() => {
    if (!avecCompteARebours) return;
    const minuterie = setInterval(() => setMaintenantServeurMs(Date.now() + decalage.current), TIC_MS);
    return () => clearInterval(minuterie);
  }, [avecCompteARebours]);

  // Fin du délai d'un salon public : on demande le départ (une fois par heure de départ prévue).
  const demandeEnCours = useRef<string | null>(null);
  const departAutomatique =
    salon !== null &&
    enAttente &&
    !salon.prive &&
    departPossible({
      prive: false,
      nombreJoueurs: salon.joueurs.length,
      estCreateur: false,
      departPrevuMs: salon.departPrevuMs,
      maintenantMs: maintenantServeurMs,
    });
  useEffect(() => {
    if (!departAutomatique || !salon) return;
    const cle = `${salon.id}:${salon.departPrevuMs}`;
    if (demandeEnCours.current === cle) return;
    demandeEnCours.current = cle;
    void lancerSalon(salon.id).then((demarre) => {
      if (demarre) void charger();
      // Refus (horloge du téléphone un peu en avance ?) : on redemandera un peu plus tard.
      else setTimeout(() => (demandeEnCours.current = null), 1000);
    });
    // maintenantServeurMs : après un refus, on réessaie au tic suivant (une fois la pause passée).
  }, [departAutomatique, salon, maintenantServeurMs, charger]);

  /** « Lancer maintenant » (créateur d'un salon privé). */
  const lancer = useCallback(async () => {
    if (!salonId) return;
    await lancerSalon(salonId);
    await charger();
  }, [salonId, charger]);

  return { etat, userId, presents, maintenantServeurMs, lancer, recharger: charger };
}
