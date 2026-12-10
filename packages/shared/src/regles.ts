/**
 * Règles et réglages par défaut d'une partie (cahier des charges §3).
 * Toute règle du jeu vit ici : les apps les lisent, elles ne les recopient jamais.
 */

/** Durée d'un extrait Deezer, en secondes. */
export const DUREE_EXTRAIT_S = 30;

/** Durée d'écoute d'une manche, en secondes : réglable de 5 à 30 par pas de 5, 15 par défaut. */
export const DUREE_ECOUTE_S = { min: 5, max: 30, pas: 5, defaut: 15 } as const;

/**
 * Durée de la révélation (titre, artiste, points) entre deux manches, en secondes : 5 s (décidé le
 * 10/12/2026, Solo et en ligne). Recopiée dans le SQL des parties en ligne (horaire des manches).
 */
export const DUREE_REVELATION_S = 5;

/** Nombre de manches d'une partie : 10 par défaut. Choix proposés [À valider]. */
export const NOMBRE_MANCHES = { choix: [5, 10, 15, 20], defaut: 10 } as const;

/** Nombre de choix proposés à chaque question (titre, puis artiste). */
export const NOMBRE_CHOIX = 4;

/**
 * Barème [À valider] : points = base + bonusRapidite × (temps restant / durée d'écoute).
 * Mauvaise réponse ou pas de réponse : 0.
 */
export const POINTS = {
  titre: { base: 500, bonusRapidite: 500 },
  artiste: { base: 250, bonusRapidite: 250 },
} as const;

/** Un thème n'est jouable qu'avec assez de titres et d'artistes différents (pour des choix crédibles). */
export const MIN_MORCEAUX_THEME = 10;
export const MIN_ARTISTES_THEME = NOMBRE_CHOIX;

/** Durée d'écoute ramenée dans les limites et sur un cran (ex. 17 → 15, 99 → 30). */
export function ajusterDureeEcoute(secondes: number): number {
  const { min, max, pas } = DUREE_ECOUTE_S;
  if (!Number.isFinite(secondes)) return DUREE_ECOUTE_S.defaut;
  const cran = min + Math.round((secondes - min) / pas) * pas;
  return Math.min(max, Math.max(min, cran));
}

/**
 * Nombre de manches ramené au plus grand choix permis qui ne dépasse ni la demande
 * ni le nombre de morceaux du thème (ex. 20 demandées, 13 morceaux → 10).
 */
export function ajusterNombreManches(demande: number, maxTheme: number): number {
  const possibles = NOMBRE_MANCHES.choix.filter((n) => n <= demande && n <= maxTheme);
  return possibles.at(-1) ?? NOMBRE_MANCHES.choix[0];
}
