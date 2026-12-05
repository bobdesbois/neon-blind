import { AVATARS, type AvatarId, couleurs } from '@neon-blind/shared';

import type { NomIcone } from '@/src/icones';

/** Icône de chaque avatar (symbole Apple sur iOS, icône Material sur Android). */
export const iconesAvatars: Record<AvatarId, NomIcone> = {
  musique: { ios: 'music.note', android: 'music_note', web: 'music_note' },
  micro: { ios: 'mic.fill', android: 'mic', web: 'mic' },
  casque: { ios: 'headphones', android: 'headphones', web: 'headphones' },
  vinyle: { ios: 'opticaldisc.fill', android: 'album', web: 'album' },
  etoile: { ios: 'star.fill', android: 'star', web: 'star' },
  eclair: { ios: 'bolt.fill', android: 'bolt', web: 'bolt' },
  flamme: { ios: 'flame.fill', android: 'local_fire_department', web: 'local_fire_department' },
  trophee: { ios: 'trophy.fill', android: 'emoji_events', web: 'emoji_events' },
  coeur: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  lune: { ios: 'moon.stars.fill', android: 'bedtime', web: 'bedtime' },
  manette: { ios: 'gamecontroller.fill', android: 'sports_esports', web: 'sports_esports' },
  patte: { ios: 'pawprint.fill', android: 'pets', web: 'pets' },
};

const TEINTES = [couleurs.rose, couleurs.cyan, couleurs.violet, couleurs.vert];

/** Couleur néon de chaque avatar (les teintes alternent dans l'ordre de la liste). */
export function couleurAvatar(avatar: AvatarId): string {
  return TEINTES[AVATARS.indexOf(avatar) % TEINTES.length] ?? couleurs.rose;
}
