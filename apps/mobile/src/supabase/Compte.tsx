import type { Session } from '@supabase/supabase-js';
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/src/supabase/client';

/** Nouvelle tentative de connexion après ce délai quand le réseau manque. */
const DELAI_NOUVEL_ESSAI_MS = 20_000;

export type EtatCompte =
  | { statut: 'connexion' }
  | { statut: 'connecte'; userId: string; invite: boolean }
  | { statut: 'horsLigne' };

const ContexteCompte = createContext<EtatCompte>({ statut: 'connexion' });

function depuisSession(session: Session): EtatCompte {
  return { statut: 'connecte', userId: session.user.id, invite: session.user.is_anonymous === true };
}

/**
 * Compte du joueur, disponible dans toute l'app.
 * - Au tout premier lancement : un compte « invité » (anonyme) est créé, sans rien demander.
 * - Ensuite : le compte retenu sur le téléphone est repris.
 * - Sans réseau : on n'en crée surtout pas un autre ; on réessaie plus tard.
 */
export function FournisseurCompte({ children }: { children: ReactNode }) {
  const [etat, setEtatAffiche] = useState<EtatCompte>({ statut: 'connexion' });
  /** Copie de l'état, lisible depuis les écouteurs ci-dessous. */
  const etatActuel = useRef(etat);
  const setEtat = (nouvel: EtatCompte) => {
    etatActuel.current = nouvel;
    setEtatAffiche(nouvel);
  };

  useEffect(() => {
    let annule = false;
    let minuterie: ReturnType<typeof setTimeout> | null = null;

    const seConnecter = async () => {
      if (minuterie) clearTimeout(minuterie);
      minuterie = null;

      const { data, error } = await supabase.auth.getSession();
      if (annule) return;
      if (data.session) {
        setEtat(depuisSession(data.session));
        return;
      }
      // Pas de compte retenu sur ce téléphone (et pas d'erreur) : on crée le compte invité.
      if (!error) {
        const creation = await supabase.auth.signInAnonymously();
        if (annule) return;
        if (creation.data.session) {
          setEtat(depuisSession(creation.data.session));
          return;
        }
        console.warn('Création du compte invité impossible', creation.error?.message);
      } else {
        console.warn('Lecture du compte impossible', error.message);
      }
      setEtat({ statut: 'horsLigne' });
      minuterie = setTimeout(() => void seConnecter(), DELAI_NOUVEL_ESSAI_MS);
    };

    void seConnecter();

    // Suit les changements (connexion renouvelée, compte supprimé…).
    const { data: abonnement } = supabase.auth.onAuthStateChange((evenement, session) => {
      if (session) setEtat(depuisSession(session));
      else if (evenement === 'SIGNED_OUT') {
        // Compte déconnecté (ex. supprimé depuis Supabase) : on repart avec un nouveau compte invité.
        // (Hors de l'écouteur : Supabase déconseille d'y appeler directement ses fonctions.)
        setEtat({ statut: 'connexion' });
        setTimeout(() => void seConnecter(), 0);
      }
    });

    // Retour dans l'app : si on était hors ligne, on réessaie tout de suite.
    const surRetour = AppState.addEventListener('change', (etatApp) => {
      if (etatApp === 'active' && etatActuel.current.statut === 'horsLigne') void seConnecter();
    });

    return () => {
      annule = true;
      if (minuterie) clearTimeout(minuterie);
      abonnement.subscription.unsubscribe();
      surRetour.remove();
    };
  }, []);

  return <ContexteCompte.Provider value={etat}>{children}</ContexteCompte.Provider>;
}

/** État du compte du joueur (connexion en cours, connecté, hors ligne). */
export function useCompte(): EtatCompte {
  return useContext(ContexteCompte);
}
