/**
 * Style néon commun à l'app mobile et à la page TV.
 * Valeurs tirées du cahier des charges (§9) et de la maquette docs/design/maquette-neon.png.
 */

export const couleurs = {
  /** Fond très sombre violet-noir, derrière tous les écrans. */
  fond: '#0B0614',
  /** Fond des cartes et des panneaux. */
  carte: '#150C24',
  /** Bordure fine des cartes au repos. */
  bordure: '#2A1B44',

  /** Rose néon : actions principales (gros boutons, sélection). */
  rose: '#FF2BD6',
  /** Violet néon : accents, bordures actives. */
  violet: '#A855F7',
  /** Cyan néon : chrono, barres de progression. */
  cyan: '#22D3EE',
  /** Vert néon : bonne réponse. */
  vert: '#22E39A',
  /** Rouge néon : erreur, mauvaise réponse. */
  rouge: '#FF4D6D',

  /** Texte principal. */
  texte: '#FFFFFF',
  /** Texte secondaire (sous-titres, détails). */
  texteDiscret: '#A99BC4',
} as const;

export type NomCouleur = keyof typeof couleurs;

/** Espacements standard, en pixels, pour aligner tous les écrans. */
export const espacements = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Arrondis des coins, en pixels. */
export const arrondis = {
  petit: 8,
  moyen: 14,
  grand: 22,
  pilule: 999,
} as const;
