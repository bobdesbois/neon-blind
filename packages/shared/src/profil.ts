/**
 * Règles du profil (cahier des charges §7). Les mêmes contrôles sont refaits par la base
 * (supabase/migrations : contraintes de la table profiles).
 */

/** Longueur du pseudo, en caractères. */
export const PSEUDO = { min: 2, max: 20 } as const;

/** Lettres (accents compris), chiffres, espace et - _ . ' */
const CARACTERES_PSEUDO = /^[\p{L}\p{N} _.'-]+$/u;

/** Avatars au choix (pas de photo : rien à stocker ni à modérer). L'app associe une icône à chacun. */
export const AVATARS = [
  'musique',
  'micro',
  'casque',
  'vinyle',
  'etoile',
  'eclair',
  'flamme',
  'trophee',
  'coeur',
  'lune',
  'manette',
  'patte',
] as const;
export type AvatarId = (typeof AVATARS)[number];
export const AVATAR_DEFAUT: AvatarId = 'musique';

export function estAvatar(valeur: string): valeur is AvatarId {
  return (AVATARS as readonly string[]).includes(valeur);
}

/** Pseudo tel qu'il sera enregistré : sans espaces au début ni à la fin, espaces multiples réduits. */
export function nettoyerPseudo(pseudo: string): string {
  return pseudo.trim().replace(/\s+/g, ' ');
}

export type ErreurPseudo = 'tropCourt' | 'tropLong' | 'caracteres';

/** Problème du pseudo (après nettoyage), ou null s'il est valable. */
export function erreurPseudo(pseudo: string): ErreurPseudo | null {
  const propre = nettoyerPseudo(pseudo);
  const longueur = [...propre].length;
  if (longueur < PSEUDO.min) return 'tropCourt';
  if (longueur > PSEUDO.max) return 'tropLong';
  if (!CARACTERES_PSEUDO.test(propre)) return 'caracteres';
  return null;
}
