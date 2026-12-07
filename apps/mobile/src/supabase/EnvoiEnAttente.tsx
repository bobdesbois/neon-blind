import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useCompte } from '@/src/supabase/Compte';
import { envoyerPartiesEnAttente } from '@/src/supabase/partiesSolo';

function envoyer() {
  envoyerPartiesEnAttente().catch((e: unknown) => console.warn('Envoi des parties en attente impossible', e));
}

/**
 * Envoie les parties jouées hors connexion : dès que le compte est connecté,
 * puis à chaque retour dans l'app (le réseau est peut-être revenu). N'affiche rien.
 */
export function EnvoiEnAttente() {
  const compte = useCompte();
  const connecte = compte.statut === 'connecte';

  useEffect(() => {
    if (!connecte) return;
    envoyer();
    const abonnement = AppState.addEventListener('change', (etatApp) => {
      if (etatApp === 'active') envoyer();
    });
    return () => abonnement.remove();
  }, [connecte]);

  return null;
}
