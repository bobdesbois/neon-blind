/**
 * Format d'une partie Solo envoyée à la base (fonction Postgres `enregistrer_partie_solo`,
 * voir supabase/migrations). Clés en snake_case : c'est le format de la base.
 *
 * Le téléphone envoie seulement le détail des manches ; la base recalcule elle-même
 * le score et les totaux, et vérifie que chaque manche est plausible.
 */

import type { Manche, Partie, Reponse } from './partie';
import type { ThemeId } from './themes-musicaux';

export type MancheEnregistree = {
  numero: number;
  deezer_id: number;
  /** null : pas de réponse (temps écoulé). */
  titre_juste: boolean | null;
  temps_titre_ms: number | null;
  points_titre: number;
  artiste_juste: boolean | null;
  temps_artiste_ms: number | null;
  points_artiste: number;
};

export type PartieSoloEnregistree = {
  /** Identifiant unique créé par le téléphone : une partie renvoyée deux fois n'est enregistrée qu'une fois. */
  id: string;
  theme: ThemeId;
  duree_ecoute_s: number;
  /** Fin de la partie (date ISO), même si l'envoi se fait plus tard (hors connexion). */
  jouee_le: string;
  manches: MancheEnregistree[];
};

function detail(reponse: Reponse | null) {
  return {
    juste: reponse ? reponse.juste : null,
    tempsMs: reponse ? Math.round(reponse.tempsMs) : null,
    points: reponse?.points ?? 0,
  };
}

function versMancheEnregistree(manche: Manche, index: number): MancheEnregistree {
  const titre = detail(manche.reponseTitre);
  const artiste = detail(manche.reponseArtiste);
  return {
    numero: index + 1,
    deezer_id: manche.morceau.deezerId,
    titre_juste: titre.juste,
    temps_titre_ms: titre.tempsMs,
    points_titre: titre.points,
    artiste_juste: artiste.juste,
    temps_artiste_ms: artiste.tempsMs,
    points_artiste: artiste.points,
  };
}

/** Fiche d'une partie Solo terminée, prête à être envoyée à la base. */
export function versEnregistrementSolo(partie: Partie, id: string, finMs: number): PartieSoloEnregistree {
  return {
    id,
    theme: partie.reglages.theme,
    duree_ecoute_s: partie.reglages.dureeEcouteS,
    jouee_le: new Date(finMs).toISOString(),
    manches: partie.manches.map(versMancheEnregistree),
  };
}
