import { type Partie, versEnregistrementSolo } from '@neon-blind/shared';
import { useEffect, useRef, useState } from 'react';

import { enregistrerPartieSolo } from '@/src/supabase/partiesSolo';

export type EtatEnregistrement = 'aucun' | 'envoi' | 'enregistree' | 'enAttente';

/**
 * Enregistre la partie dans la base dès qu'elle est terminée (une seule fois par partie).
 * `partie` vaut null tant qu'il n'y a rien à enregistrer (partie en cours, ou stoppée faute de connexion).
 */
export function useEnregistrementSolo(idPartie: string, partie: Partie | null): EtatEnregistrement {
  const [etat, setEtat] = useState<EtatEnregistrement>('aucun');
  /** Dernière partie confiée à l'envoi : on ne la confie jamais deux fois. */
  const derniereEnvoyee = useRef<string | null>(null);
  /** Partie actuellement à l'écran. */
  const idActuel = useRef(idPartie);
  idActuel.current = idPartie;

  useEffect(() => {
    if (!partie || derniereEnvoyee.current === idPartie) return;
    derniereEnvoyee.current = idPartie;
    setEtat('envoi');
    // On n'affiche la réponse que si elle concerne toujours la partie à l'écran (pas après « Rejouer »).
    const afficher = (nouvel: EtatEnregistrement) => {
      if (idActuel.current === idPartie) setEtat(nouvel);
    };
    enregistrerPartieSolo(versEnregistrementSolo(partie, idPartie, Date.now()))
      .then((enregistree) => afficher(enregistree ? 'enregistree' : 'enAttente'))
      .catch(() => afficher('enAttente'));
  }, [idPartie, partie]);

  // Nouvelle partie (Rejouer) : on repart de zéro.
  useEffect(() => {
    if (!partie) setEtat('aucun');
  }, [partie]);

  return etat;
}
