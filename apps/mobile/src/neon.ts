/**
 * Petits outils pour les effets néon.
 */

/** Ajoute une transparence (de 0 = invisible à 1 = opaque) à une couleur « #RRGGBB ». */
export function transparence(couleur: string, opacite: number): string {
  const borne = Math.min(1, Math.max(0, opacite));
  const alpha = Math.round(borne * 255)
    .toString(16)
    .padStart(2, '0');
  return `${couleur}${alpha}`;
}

/**
 * Lueur néon autour d'un élément : une ombre colorée sans décalage (style `boxShadow`).
 * @param rayon étendue du flou, en pixels
 * @param opacite intensité, de 0 à 1
 */
export function lueur(couleur: string, rayon = 16, opacite = 0.7): string {
  return `0px 0px ${rayon}px ${transparence(couleur, opacite)}`;
}
