import { CATALOGUE_TEST, type ThemeId, THEMES, themeJouable } from '@neon-blind/shared';

/** Thème reçu dans l'adresse d'un écran : s'il est inconnu ou injouable, on prend « Tous styles ». */
export function themeValide(valeur: string | undefined): ThemeId {
  const theme = THEMES.find((t) => t === valeur);
  return theme && themeJouable(CATALOGUE_TEST, theme) ? theme : 'tous-styles';
}

/** Nombre reçu dans l'adresse d'un écran, ou la valeur par défaut s'il est absent ou invalide. */
export function nombreOuDefaut(valeur: string | undefined, defaut: number): number {
  const nombre = Number(valeur);
  return valeur && Number.isInteger(nombre) && nombre > 0 ? nombre : defaut;
}
