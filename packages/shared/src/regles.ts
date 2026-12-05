/**
 * Règles et réglages par défaut d'une partie (cahier des charges §3).
 * Toute règle du jeu vit ici : les apps les lisent, elles ne les recopient jamais.
 */

/** Durée d'un extrait Deezer, en secondes. */
export const DUREE_EXTRAIT_S = 30;

/** Durée d'écoute d'une manche, en secondes : réglable de 5 à 30, 15 par défaut. */
export const DUREE_ECOUTE_S = { min: 5, max: 30, defaut: 15 } as const;

/** Nombre de manches d'une partie : 10 par défaut. Choix proposés [À valider]. */
export const NOMBRE_MANCHES = { choix: [5, 10, 15, 20], defaut: 10 } as const;
