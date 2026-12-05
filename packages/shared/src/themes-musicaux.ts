/**
 * Thèmes musicaux du jeu (cahier des charges §2).
 * Règle du jeu : cette liste ne doit exister qu'ici.
 */

export const DECENNIES = [1970, 1980, 1990, 2000, 2010, 2020] as const;
export type Decennie = (typeof DECENNIES)[number];

export const THEMES_PRINCIPAUX = ['tous-styles', 'films', 'dessins-animes', 'jeux-video'] as const;
export type ThemePrincipal = (typeof THEMES_PRINCIPAUX)[number];

/** Identifiant d'un thème : un thème principal ou une décennie (ex. « decennie-1980 »). */
export type ThemeId = ThemePrincipal | `decennie-${Decennie}`;

export const THEMES: readonly ThemeId[] = [
  ...THEMES_PRINCIPAUX,
  ...DECENNIES.map((annee) => `decennie-${annee}` as const),
];
