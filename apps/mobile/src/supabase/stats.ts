import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { supabase } from '@/src/supabase/client';
import { useCompte } from '@/src/supabase/Compte';

/** Résumé renvoyé par la fonction Postgres `mes_stats_solo` (voir supabase/migrations). */
export type StatsSolo = {
  parties: number;
  manches: number;
  titres_trouves: number;
  artistes_trouves: number;
  temps_moyen_titre_ms: number | null;
  premiere_partie: string | null;
  plus_longue_serie: number;
  meilleur_score: { score: number; theme: string; jouee_le: string } | null;
  par_theme: { theme: string; parties: number; manches: number; titres_trouves: number }[];
  dernieres_parties: {
    id: string;
    theme: string;
    score: number;
    titres_trouves: number;
    nombre_manches: number;
    jouee_le: string;
  }[];
};

export type EtatStats =
  | { statut: 'chargement' }
  | { statut: 'pret'; stats: StatsSolo; actualisation: boolean }
  | { statut: 'erreur' };

/**
 * Stats Solo du joueur, recalculées par la base à chaque fois que l'écran redevient visible
 * (une partie vient d'être jouée ?). `actualiser` sert au « tirer pour rafraîchir ».
 */
export function useStatsSolo(): { etat: EtatStats; actualiser: () => void } {
  const compte = useCompte();
  const connecte = compte.statut === 'connecte';
  const [etat, setEtat] = useState<EtatStats>({ statut: 'chargement' });
  /** Numéro de la dernière demande : on ignore les réponses d'une demande dépassée. */
  const numeroDemande = useRef(0);

  const charger = useCallback(async () => {
    const numero = ++numeroDemande.current;
    // On garde les stats déjà affichées pendant le recalcul (pas de clignotement).
    setEtat((avant) => (avant.statut === 'pret' ? { ...avant, actualisation: true } : { statut: 'chargement' }));
    const { data, error } = await supabase.rpc('mes_stats_solo');
    if (numero !== numeroDemande.current) return;
    if (error || !data) {
      console.warn('Lecture des stats impossible', error?.message);
      setEtat((avant) => (avant.statut === 'pret' ? { ...avant, actualisation: false } : { statut: 'erreur' }));
      return;
    }
    setEtat({ statut: 'pret', stats: data as unknown as StatsSolo, actualisation: false });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (connecte) void charger();
    }, [connecte, charger]),
  );

  return { etat, actualiser: () => void charger() };
}
