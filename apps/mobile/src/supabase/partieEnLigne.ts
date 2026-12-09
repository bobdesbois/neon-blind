import type { HoraireManche } from '@neon-blind/shared';

import { ExtraitIndisponible, type InfosExtrait } from '@/src/audio/deezer';
import { supabase } from '@/src/supabase/client';

/**
 * Partie en ligne : horaire des manches, extraits et fin de partie. Tout vient de la base
 * (supabase/migrations/…_manches_en_ligne.sql) et de l'Edge Function « extrait ».
 * Le téléphone ne connaît jamais le morceau joué avant la révélation.
 */

/** Une manche vue du téléphone : son horaire (heure du serveur) et ses 4 choix, une fois connus. */
export type MancheEnLigne = HoraireManche & { choixTitres: string[] | null };

type ManchesBase = {
  maintenant: string;
  manches: { numero: number; debut_le: string; fin_ecoute_le: string; choix_titres: string[] | null }[];
};

/** Horaire de toutes les manches du salon (null en cas d'échec : on réessaiera). */
export async function lireManches(salonId: string): Promise<MancheEnLigne[] | null> {
  const { data, error } = await supabase.rpc('manches_salon', { p_room: salonId });
  if (error || !data) {
    console.warn('Manches illisibles', error?.message);
    return null;
  }
  return (data as unknown as ManchesBase).manches.map((m) => ({
    numero: m.numero,
    debutMs: Date.parse(m.debut_le),
    finEcouteMs: Date.parse(m.fin_ecoute_le),
    choixTitres: m.choix_titres,
  }));
}

/**
 * Avance de l'horloge du serveur sur celle du téléphone, en ms (heure serveur = Date.now() + décalage).
 * Plusieurs mesures ; on garde la plus rapide (l'aller-retour le plus court est le plus fiable).
 */
export async function mesurerDecalage(mesures = 4): Promise<number | null> {
  let meilleure: { allerRetour: number; decalage: number } | null = null;
  for (let i = 0; i < mesures; i++) {
    const envoi = Date.now();
    const { data, error } = await supabase.rpc('heure_serveur');
    const reception = Date.now();
    if (error || !data) continue;
    const allerRetour = reception - envoi;
    // L'heure du serveur a été lue à peu près au milieu de l'aller-retour.
    const decalage = Date.parse(data) - (envoi + reception) / 2;
    if (!meilleure || allerRetour < meilleure.allerRetour) meilleure = { allerRetour, decalage };
  }
  return meilleure?.decalage ?? null;
}

/**
 * Extrait d'une manche, demandé à l'Edge Function « extrait » (qui vérifie qu'on est dans le salon
 * et que c'est le moment). Pas de pochette : elle trahirait la réponse.
 */
export async function demanderExtrait(salonId: string, numero: number): Promise<InfosExtrait> {
  const { data, error } = await supabase.functions.invoke<{ url?: string }>('extrait', {
    body: { salon: salonId, manche: numero },
  });
  if (error || !data?.url) {
    throw new ExtraitIndisponible(numero, error?.message ?? 'réponse vide');
  }
  return { url: data.url, pochette: null };
}

/** Fin de partie : la base l'accepte une fois la dernière révélation passée. */
export async function terminerSalon(salonId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('terminer_salon', { p_room: salonId });
  if (error) console.warn('Fin de partie refusée', error.message);
  return data === true;
}
