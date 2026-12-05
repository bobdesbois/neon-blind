/**
 * Règles et réglages par défaut d'une partie (cahier des charges §3).
 * Toute règle du jeu vit ici : les apps les lisent, elles ne les recopient jamais.
 */

/** Durée d'un extrait Deezer, en secondes. */
export const DUREE_EXTRAIT_S = 30;

/** Durée d'écoute d'une manche, en secondes : réglable de 5 à 30 par pas de 5, 15 par défaut. */
export const DUREE_ECOUTE_S = { min: 5, max: 30, pas: 5, defaut: 15 } as const;

/** Durée de la révélation (titre, artiste, points) entre deux manches, en secondes [À valider]. */
export const DUREE_REVELATION_S = 8;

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
