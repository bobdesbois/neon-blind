/**
 * Mise en forme des nombres pour l'affichage, à la française.
 * (Fait à la main plutôt qu'avec Intl, pour un résultat identique sur tous les téléphones.)
 */

/** Espace fine insécable, séparateur des milliers en français. */
const ESPACE_MILLIERS = ' ';

/** 5170 → « 5 170 ». */
export function formaterNombre(nombre: number): string {
  const signe = nombre < 0 ? '-' : '';
  const chiffres = Math.abs(Math.round(nombre)).toString();
  return signe + chiffres.replace(/\B(?=(\d{3})+(?!\d))/g, ESPACE_MILLIERS);
}

/** 2430 ms → « 2,4 ». */
export function formaterSecondes(millisecondes: number): string {
  return (millisecondes / 1000).toFixed(1).replace('.', ',');
}
