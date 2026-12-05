import type { ThemePrincipal } from '@neon-blind/shared';
import type { SymbolViewProps } from 'expo-symbols';

/** Nom d'icône : symbole Apple (SF Symbols) sur iOS, icône Material sur Android. */
export type NomIcone = SymbolViewProps['name'];

/** Icône de chaque thème principal, sur les cartes de l'accueil. */
export const iconesThemes: Record<ThemePrincipal, NomIcone> = {
  'tous-styles': { ios: 'music.note', android: 'music_note', web: 'music_note' },
  films: { ios: 'film', android: 'movie', web: 'movie' },
  'dessins-animes': { ios: 'sparkles', android: 'animation', web: 'animation' },
  'jeux-video': { ios: 'gamecontroller.fill', android: 'sports_esports', web: 'sports_esports' },
};

/** Autres icônes de l'app. */
export const icones = {
  accueil: { ios: 'house.fill', android: 'home', web: 'home' },
  enLigne: { ios: 'person.2.fill', android: 'group', web: 'group' },
  stats: { ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' },
  decennies: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  jouer: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  solo: { ios: 'person.fill', android: 'person', web: 'person' },
  local: { ios: 'tv', android: 'tv', web: 'tv' },
  mondeEnLigne: { ios: 'globe', android: 'public', web: 'public' },
} satisfies Record<string, NomIcone>;
