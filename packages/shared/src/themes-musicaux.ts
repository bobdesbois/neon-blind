/**
 * Thèmes musicaux du jeu (cahier des charges §2).
 * Règle du jeu : cette liste ne doit exister qu'ici.
 */

export const DECENNIES = [1970, 1980, 1990, 2000, 2010, 2020] as const;
export type Decennie = (typeof DECENNIES)[number];

/** Styles musicaux. Rock pour commencer ; Punk, R&B, Rap… viendront ensuite. */
export const STYLES = ['rock'] as const;
export type Style = (typeof STYLES)[number];

export const THEMES_PRINCIPAUX = ['tous-styles', 'films', 'dessins-animes'] as const;
export type ThemePrincipal = (typeof THEMES_PRINCIPAUX)[number];

/** Identifiant d'un thème : principal, décennie (ex. « decennie-1980 ») ou style (ex. « style-rock »). */
export type ThemeId = ThemePrincipal | `decennie-${Decennie}` | `style-${Style}`;

/**
 * Thèmes qu'on attribue à la main à un morceau.
 * « Tous styles » et les décennies sont déduits automatiquement (de l'année pour les décennies).
 */
export type ThemeAttribue = Exclude<ThemePrincipal, 'tous-styles'> | `style-${Style}`;

export const THEMES_ATTRIBUABLES: readonly ThemeAttribue[] = [
  'films',
  'dessins-animes',
  ...STYLES.map((style) => `style-${style}` as const),
];

export const THEMES: readonly ThemeId[] = [
  ...THEMES_PRINCIPAUX,
  ...DECENNIES.map((annee) => `decennie-${annee}` as const),
  ...STYLES.map((style) => `style-${style}` as const),
];
