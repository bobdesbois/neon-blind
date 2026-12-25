import { type ThemeId, type ThemePrincipal, THEMES_PRINCIPAUX } from '@neon-blind/shared';
import type { SymbolViewProps } from 'expo-symbols';

/** Nom d'icône : symbole Apple (SF Symbols) sur iOS, icône Material sur Android. */
export type NomIcone = SymbolViewProps['name'];

/** Icône de chaque thème principal, sur les cartes de l'accueil. */
export const iconesThemes: Record<ThemePrincipal, NomIcone> = {
  'tous-styles': { ios: 'music.note', android: 'music_note', web: 'music_note' },
  films: { ios: 'film', android: 'movie', web: 'movie' },
  'dessins-animes': { ios: 'sparkles', android: 'animation', web: 'animation' },
};

/** Autres icônes de l'app. */
export const icones = {
  accueil: { ios: 'house.fill', android: 'home', web: 'home' },
  enLigne: { ios: 'person.2.fill', android: 'group', web: 'group' },
  stats: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  decennies: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  styles: { ios: 'guitars.fill', android: 'genres', web: 'genres' },
  jouer: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  fermer: { ios: 'xmark', android: 'close', web: 'close' },
  valide: { ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' },
  rate: { ios: 'xmark.circle.fill', android: 'cancel', web: 'cancel' },
  musique: { ios: 'music.note', android: 'music_note', web: 'music_note' },
  horsLigne: { ios: 'wifi.slash', android: 'wifi_off', web: 'wifi_off' },
  suivant: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  solo: { ios: 'person.fill', android: 'person', web: 'person' },
  local: { ios: 'tv', android: 'tv', web: 'tv' },
  prive: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  rejoindre: { ios: 'arrow.right.circle.fill', android: 'login', web: 'login' },
  createur: { ios: 'crown.fill', android: 'workspace_premium', web: 'workspace_premium' },
  rejouer: { ios: 'arrow.counterclockwise', android: 'replay', web: 'replay' },
  partager: { ios: 'square.and.arrow.up', android: 'share', web: 'share' },
} satisfies Record<string, NomIcone>;

/** Icône de n'importe quel thème : celle du thème principal, ou celle de son groupe (décennies, styles). */
export function iconeDuTheme(theme: ThemeId): NomIcone {
  const principal = THEMES_PRINCIPAUX.find((t) => t === theme);
  if (principal) return iconesThemes[principal];
  return theme.startsWith('decennie-') ? icones.decennies : icones.styles;
}
