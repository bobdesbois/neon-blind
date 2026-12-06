import { useEffect } from 'react';

import { useCompte } from '@/src/supabase/Compte';
import { envoyerPartiesEnAttente } from '@/src/supabase/partiesSolo';

/** Dès que le compte est connecté, envoie les parties jouées hors connexion. N'affiche rien. */
export function EnvoiEnAttente() {
  const compte = useCompte();
  const connecte = compte.statut === 'connecte';

  useEffect(() => {
    if (connecte) {
      envoyerPartiesEnAttente().catch((e: unknown) => console.warn('Envoi des parties en attente impossible', e));
    }
  }, [connecte]);

  return null;
}
