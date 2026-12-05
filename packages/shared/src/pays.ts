/**
 * Pays (ISO 3166-1) et régions (premier niveau ISO 3166-2), en français, pour le profil (cahier des charges §7).
 * Données générées par `npm run pays` (scripts/geo/importer-pays.ts) : ne pas modifier le JSON à la main.
 */

import donnees from './donnees/pays.json';

export type Region = { code: string; nom: string };
export type Pays = { code: string; nom: string; regions: readonly Region[] };

/** Tous les pays, triés par nom (ordre alphabétique français). */
export const PAYS = donnees as readonly Pays[];

const paysParCode = new Map(PAYS.map((p) => [p.code, p]));

export function trouverPays(code: string | null | undefined): Pays | undefined {
  return code ? paysParCode.get(code) : undefined;
}

export function trouverRegion(code: string | null | undefined): Region | undefined {
  if (!code) return undefined;
  return trouverPays(code.slice(0, 2))?.regions.find((r) => r.code === code);
}

/** Vrai si la région existe et appartient bien au pays (une région sans pays n'est pas permise). */
export function regionDuPays(codePays: string | null, codeRegion: string | null): boolean {
  if (codeRegion === null) return true;
  return codePays !== null && codeRegion.startsWith(`${codePays}-`) && trouverRegion(codeRegion) !== undefined;
}

/** Texte comparable pour une recherche : sans accents ni majuscules (« île » = « Ile »). */
export function pourRecherche(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase('fr')
    .trim();
}

/** Filtre une liste (pays ou régions) : garde les noms qui contiennent la recherche. */
export function rechercher<T extends { nom: string }>(liste: readonly T[], recherche: string): readonly T[] {
  const cherche = pourRecherche(recherche);
  return cherche === '' ? liste : liste.filter((element) => pourRecherche(element.nom).includes(cherche));
}
