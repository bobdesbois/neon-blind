import { type AvatarId, AVATAR_DEFAUT, estAvatar, textes, type ThemeId } from '@neon-blind/shared';

import { supabase } from '@/src/supabase/client';

/**
 * Actions sur les salons en ligne. Tout passe par des fonctions de la base
 * (supabase/migrations/…_salons.sql), qui vérifient et décident ; l'app n'écrit jamais
 * directement dans les tables.
 */

export type JoueurSalon = { userId: string; pseudo: string; avatar: AvatarId };

export type StatutSalon = 'attente' | 'en_cours' | 'terminee' | 'abandonnee';

export type Salon = {
  id: string;
  code: string;
  prive: boolean;
  theme: string;
  dureeEcouteS: number;
  nombreManches: number;
  createur: string;
  statut: StatutSalon;
  /** Départ automatique (salon public), en ms sur l'horloge du serveur. */
  departPrevuMs: number | null;
  joueurs: JoueurSalon[];
  /** Partie finie : salon de la revanche proposée (null s'il n'y en a pas). */
  revanche: string | null;
  /** Qui a proposé la revanche. */
  revanchePar: string | null;
};

/** Ce que renvoie la fonction `etat_salon` (format de la base). */
type EtatSalonBase = {
  id: string;
  code: string;
  prive: boolean;
  theme: string;
  duree_ecoute_s: number;
  nombre_manches: number;
  createur: string;
  statut: StatutSalon;
  depart_prevu_le: string | null;
  revanche: string | null;
  revanche_par: string | null;
  maintenant: string;
  joueurs: { user_id: string; pseudo: string; avatar: string }[];
};

/** Résultat d'une action : l'identifiant du salon, ou le message d'erreur à afficher. */
export type Resultat = { ok: true; salonId: string } | { ok: false; message: string };

type Erreurs = typeof textes.enLigne.erreurs;

/** Message lisible d'un refus de la base (« salon_complet »…) ou d'un problème de connexion. */
function messageErreur(erreur: { message: string } | null): string {
  const erreurs: Erreurs = textes.enLigne.erreurs;
  const code = erreur?.message as keyof Erreurs | undefined;
  return code && code in erreurs ? erreurs[code] : erreurs.autre;
}

function resultat(data: string | null, error: { message: string } | null): Resultat {
  if (error || !data) {
    if (error) console.warn('Salon : action refusée', error.message);
    return { ok: false, message: messageErreur(error) };
  }
  return { ok: true, salonId: data };
}

export async function rejoindrePartieRapide(theme: ThemeId): Promise<Resultat> {
  const { data, error } = await supabase.rpc('rejoindre_partie_rapide', { p_theme: theme });
  return resultat(data, error);
}

/** Salon privé, avec les réglages choisis par son créateur (vérifiés par la base). */
export async function creerSalonPrive(theme: ThemeId, dureeEcouteS: number, nombreManches: number): Promise<Resultat> {
  const { data, error } = await supabase.rpc('creer_salon_prive', {
    p_theme: theme,
    p_duree_ecoute_s: dureeEcouteS,
    p_nombre_manches: nombreManches,
  });
  return resultat(data, error);
}

export async function rejoindreSalon(code: string): Promise<Resultat> {
  const { data, error } = await supabase.rpc('rejoindre_salon', { p_code: code });
  return resultat(data, error);
}

export async function quitterSalon(salonId: string): Promise<void> {
  const { error } = await supabase.rpc('quitter_salon', { p_room: salonId });
  if (error) console.warn('Salon : départ impossible', error.message);
}

/** Demande le départ de la partie ; la base n'accepte que si c'est permis. */
export async function lancerSalon(salonId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('lancer_salon', { p_room: salonId });
  if (error) console.warn('Salon : départ refusé', error.message);
  return data === true;
}

/**
 * « Rejouer » après une partie : rejoint la revanche déjà proposée par un autre joueur, sinon en crée
 * une (mêmes réglages). Renvoie le salon de la revanche.
 */
export async function rejouerSalon(salonId: string): Promise<Resultat> {
  const { data, error } = await supabase.rpc('rejouer_salon', { p_room: salonId });
  return resultat(data, error);
}

/** « Je suis toujours là » (salle d'attente). Faux : on n'est plus dans le salon ; null : pas de réseau. */
export async function signalerPresence(salonId: string): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('signaler_presence', { p_room: salonId });
  if (error) {
    console.warn('Salon : signe de vie impossible', error.message);
    return null;
  }
  return data === true;
}

export type MaPartie = { id: string; code: string; theme: string; statut: 'attente' | 'en_cours' };

/** Mon salon en cours (salle d'attente ou partie pas finie), à reprendre ; null s'il n'y en a pas. */
export async function maPartieEnCours(): Promise<MaPartie | null> {
  const { data, error } = await supabase.rpc('ma_partie_en_cours');
  if (error || !data) {
    if (error) console.warn('Salon : partie en cours illisible', error.message);
    return null;
  }
  return data as unknown as MaPartie;
}

export type Lecture =
  | { statut: 'trouve'; salon: Salon; /** Heure serveur − heure du téléphone, en ms. */ decalageMs: number }
  | { statut: 'absent' }
  | { statut: 'erreur' };

/** Lit l'état du salon, et en profite pour mesurer l'avance (ou le retard) de l'horloge du téléphone. */
export async function lireSalon(salonId: string): Promise<Lecture> {
  const envoi = Date.now();
  const { data, error } = await supabase.rpc('etat_salon', { p_room: salonId });
  const reception = Date.now();
  if (error) {
    console.warn('Salon : lecture impossible', error.message);
    return { statut: 'erreur' };
  }
  if (!data) return { statut: 'absent' };

  const base = data as unknown as EtatSalonBase;
  // L'heure du serveur a été lue à peu près au milieu de l'aller-retour.
  const decalageMs = Date.parse(base.maintenant) - (envoi + reception) / 2;
  return {
    statut: 'trouve',
    decalageMs,
    salon: {
      id: base.id,
      code: base.code,
      prive: base.prive,
      theme: base.theme,
      dureeEcouteS: base.duree_ecoute_s,
      nombreManches: base.nombre_manches,
      createur: base.createur,
      statut: base.statut,
      departPrevuMs: base.depart_prevu_le ? Date.parse(base.depart_prevu_le) : null,
      revanche: base.revanche,
      revanchePar: base.revanche_par,
      joueurs: base.joueurs.map((j) => ({
        userId: j.user_id,
        pseudo: j.pseudo,
        avatar: estAvatar(j.avatar) ? j.avatar : AVATAR_DEFAUT,
      })),
    },
  };
}
