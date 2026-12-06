import { fr } from './textes/fr';

/**
 * Mise en forme des nombres et des dates pour l'affichage, à la française.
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

/** 0,742 → « 74 % » (espace fine insécable avant le signe %). */
export function formaterPourcentage(part: number): string {
  return `${Math.round(part * 100)}${ESPACE_MILLIERS}%`;
}

/** Date courte, à l'heure du téléphone : « 6 déc. », avec l'année si ce n'est pas l'année en cours. */
export function formaterDate(date: Date, aujourdhui: Date = new Date()): string {
  const jourMois = `${date.getDate()} ${fr.dates.moisCourts[date.getMonth()]}`;
  return date.getFullYear() === aujourdhui.getFullYear() ? jourMois : `${jourMois} ${date.getFullYear()}`;
}

/** Heure : « 23 h 08 ». */
export function formaterHeure(date: Date): string {
  return `${date.getHours()} h ${date.getMinutes().toString().padStart(2, '0')}`;
}
