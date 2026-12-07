import { AVATAR_DEFAUT, type AvatarId, estAvatar } from '@neon-blind/shared';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/src/supabase/client';
import { useCompte } from '@/src/supabase/Compte';

/** Ce que le joueur peut modifier dans son profil. */
export type Profil = {
  pseudo: string;
  avatar: AvatarId;
  /** Code pays ISO 3166-1 (ex. « FR »). */
  pays: string | null;
  /** Code région ISO 3166-2 (ex. « FR-BRE »). */
  region: string | null;
};

type EtatProfil = { statut: 'chargement' } | { statut: 'pret'; profil: Profil } | { statut: 'erreur' };

type ValeurContexte = {
  etat: EtatProfil;
  /** Relit le profil dans la base. */
  recharger: () => void;
  /** Enregistre le profil dans la base ; renvoie faux en cas d'échec (connexion…). */
  enregistrer: (profil: Profil) => Promise<boolean>;
};

const ContexteProfil = createContext<ValeurContexte | null>(null);

const COLONNES = 'pseudo, avatar, pays, region';

function depuisBase(ligne: { pseudo: string; avatar: string; pays: string | null; region: string | null }): Profil {
  return {
    pseudo: ligne.pseudo,
    avatar: estAvatar(ligne.avatar) ? ligne.avatar : AVATAR_DEFAUT,
    pays: ligne.pays,
    region: ligne.region,
  };
}

/**
 * Profil du joueur (table `profiles` de Supabase), partagé par tous les écrans :
 * l'accueil affiche l'avatar, l'écran Profil le modifie, et tout se met à jour ensemble.
 */
export function FournisseurProfil({ children }: { children: ReactNode }) {
  const compte = useCompte();
  const userId = compte.statut === 'connecte' ? compte.userId : null;
  const [etat, setEtat] = useState<EtatProfil>({ statut: 'chargement' });
  const [numeroLecture, setNumeroLecture] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let annule = false;
    supabase
      .from('profiles')
      .select(COLONNES)
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (annule) return;
        if (data) setEtat({ statut: 'pret', profil: depuisBase(data) });
        else {
          console.warn('Lecture du profil impossible', error?.message);
          setEtat({ statut: 'erreur' });
        }
      });
    return () => {
      annule = true;
    };
  }, [userId, numeroLecture]);

  const recharger = useCallback(() => {
    setEtat({ statut: 'chargement' });
    setNumeroLecture((n) => n + 1);
  }, []);

  // Profil illisible (ex. app ouverte sans réseau) : on réessaie à chaque retour dans l'app.
  const enErreur = etat.statut === 'erreur';
  useEffect(() => {
    if (!enErreur) return;
    const abonnement = AppState.addEventListener('change', (etatApp) => {
      if (etatApp === 'active') recharger();
    });
    return () => abonnement.remove();
  }, [enErreur, recharger]);

  const enregistrer = useCallback(
    async (profil: Profil) => {
      if (!userId) return false;
      const { data, error } = await supabase
        .from('profiles')
        .update({ pseudo: profil.pseudo, avatar: profil.avatar, pays: profil.pays, region: profil.region })
        .eq('id', userId)
        .select(COLONNES)
        .single();
      if (!data) {
        console.warn('Enregistrement du profil impossible', error?.message);
        return false;
      }
      setEtat({ statut: 'pret', profil: depuisBase(data) });
      return true;
    },
    [userId],
  );

  const valeur = useMemo(() => ({ etat, recharger, enregistrer }), [etat, recharger, enregistrer]);
  return <ContexteProfil.Provider value={valeur}>{children}</ContexteProfil.Provider>;
}

/** Profil du joueur, avec de quoi le relire et l'enregistrer. */
export function useProfil(): ValeurContexte {
  const valeur = useContext(ContexteProfil);
  if (!valeur) throw new Error('useProfil doit être utilisé sous <FournisseurProfil>.');
  return valeur;
}
