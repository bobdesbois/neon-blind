import { AVATAR_DEFAUT, type AvatarId, estAvatar, type HoraireManche, type Reponse } from '@neon-blind/shared';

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

/** Résultat d'une réponse, calculé par la base. */
export type ResultatReponse = { juste: boolean; points: number; tempsMs: number };

/** Échec d'une réponse : trop tard (définitif) ou problème de connexion (on peut réessayer). */
export type EchecReponse = 'trop_tard' | 'reseau';

type ReponseBase = { juste: boolean; points: number; temps_ms: number; choix_artistes?: string[] | null };

function echec(error: { message: string }): EchecReponse {
  console.warn('Réponse refusée', error.message);
  return error.message === 'reseau' || !error.message.match(/^[a-z_]+$/) ? 'reseau' : 'trop_tard';
}

/** Réponse au titre ; la base renvoie juste/faux, les points et les 4 choix d'artiste. */
export async function repondreTitreEnLigne(
  salonId: string,
  numero: number,
  choix: string,
  tempsMs: number,
): Promise<{ resultat: ResultatReponse; choixArtistes: string[] } | EchecReponse> {
  const { data, error } = await supabase.rpc('repondre_titre', {
    p_room: salonId,
    p_numero: numero,
    p_choix: choix,
    p_temps_ms: Math.round(tempsMs),
  });
  if (error || !data) return echec(error ?? { message: 'reseau' });
  const base = data as unknown as ReponseBase;
  return {
    resultat: { juste: base.juste, points: base.points, tempsMs: base.temps_ms },
    choixArtistes: base.choix_artistes ?? [],
  };
}

/** Réponse à l'artiste (après le titre). */
export async function repondreArtisteEnLigne(
  salonId: string,
  numero: number,
  choix: string,
  tempsMs: number,
): Promise<ResultatReponse | EchecReponse> {
  const { data, error } = await supabase.rpc('repondre_artiste', {
    p_room: salonId,
    p_numero: numero,
    p_choix: choix,
    p_temps_ms: Math.round(tempsMs),
  });
  if (error || !data) return echec(error ?? { message: 'reseau' });
  const base = data as unknown as ReponseBase;
  return { juste: base.juste, points: base.points, tempsMs: base.temps_ms };
}

export type LigneClassement = {
  /** Rang (partagé en cas d'égalité parfaite). */
  rang: number;
  userId: string;
  pseudo: string;
  avatar: AvatarId;
  /** Score cumulé jusqu'à cette manche. */
  score: number;
  /** Points gagnés à cette manche. */
  pointsManche: number;
  titresTrouves: number;
  artistesTrouves: number;
  /** Cumul des temps des réponses justes : départage les égalités de points. */
  tempsJustesMs: number;
};

type LigneClassementBase = {
  rang: number;
  user_id: string;
  pseudo: string;
  avatar: string;
  score: number;
  points_manche: number;
  titres_trouves: number;
  artistes_trouves: number;
  temps_justes_ms: number;
};

function versClassement(lignes: LigneClassementBase[]): LigneClassement[] {
  return lignes.map((c) => ({
    rang: c.rang,
    userId: c.user_id,
    pseudo: c.pseudo,
    avatar: estAvatar(c.avatar) ? c.avatar : AVATAR_DEFAUT,
    score: c.score,
    pointsManche: c.points_manche,
    titresTrouves: c.titres_trouves,
    artistesTrouves: c.artistes_trouves,
    tempsJustesMs: c.temps_justes_ms,
  }));
}

export type Revelation = {
  numero: number;
  deezerId: number;
  titre: string;
  artiste: string;
  annee: number | null;
  classement: LigneClassement[];
};

type RevelationBase = {
  numero: number;
  deezer_id: number;
  titre: string;
  artiste: string;
  annee: number | null;
  classement: LigneClassementBase[];
};

/** Révélation d'une manche (disponible une fois l'écoute finie), ou null (trop tôt, réseau…). */
export async function lireRevelation(salonId: string, numero: number): Promise<Revelation | null> {
  const { data, error } = await supabase.rpc('revelation_manche', { p_room: salonId, p_numero: numero });
  if (error || !data) {
    if (error) console.warn('Révélation illisible', error.message);
    return null;
  }
  const base = data as unknown as RevelationBase;
  return {
    numero: base.numero,
    deezerId: base.deezer_id,
    titre: base.titre,
    artiste: base.artiste,
    annee: base.annee,
    classement: versClassement(base.classement),
  };
}

/** Une manche dans le relevé de fin de partie : le morceau et mes réponses. */
export type MancheResultat = {
  numero: number;
  deezerId: number;
  titre: string;
  artiste: string;
  annee: number | null;
  reponseTitre: Reponse | null;
  reponseArtiste: Reponse | null;
};

export type ResultatsEnLigne = {
  /** Classement final (égalités départagées par la base). */
  classement: LigneClassement[];
  /** Mon relevé, manche par manche. */
  manches: MancheResultat[];
};

type ResultatsBase = {
  classement: LigneClassementBase[];
  manches: {
    numero: number;
    deezer_id: number;
    titre: string;
    artiste: string;
    annee: number | null;
    titre_choix: string | null;
    titre_juste: boolean | null;
    temps_titre_ms: number | null;
    points_titre: number | null;
    artiste_choix: string | null;
    artiste_juste: boolean | null;
    temps_artiste_ms: number | null;
    points_artiste: number | null;
  }[];
};

function versReponse(
  choix: string | null,
  juste: boolean | null,
  tempsMs: number | null,
  points: number | null,
): Reponse | null {
  return choix === null ? null : { choix, juste: juste === true, tempsMs: tempsMs ?? 0, points: points ?? 0 };
}

/** Résultats de la partie (disponibles une fois la dernière écoute finie), ou null (trop tôt, réseau…). */
export async function lireResultats(salonId: string): Promise<ResultatsEnLigne | null> {
  const { data, error } = await supabase.rpc('resultats_salon', { p_room: salonId });
  if (error || !data) {
    if (error) console.warn('Résultats illisibles', error.message);
    return null;
  }
  const base = data as unknown as ResultatsBase;
  return {
    classement: versClassement(base.classement),
    manches: base.manches.map((m) => ({
      numero: m.numero,
      deezerId: m.deezer_id,
      titre: m.titre,
      artiste: m.artiste,
      annee: m.annee,
      reponseTitre: versReponse(m.titre_choix, m.titre_juste, m.temps_titre_ms, m.points_titre),
      reponseArtiste: versReponse(m.artiste_choix, m.artiste_juste, m.temps_artiste_ms, m.points_artiste),
    })),
  };
}
