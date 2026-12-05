/**
 * Tirages au hasard.
 * Le générateur est passé en paramètre aux règles du jeu : en jeu on utilise Math.random,
 * dans les tests un générateur « à graine » qui donne toujours les mêmes tirages.
 */

/** Fonction qui renvoie un nombre au hasard entre 0 (inclus) et 1 (exclu), comme Math.random. */
export type Alea = () => number;

/** Générateur reproductible : la même graine donne toujours la même suite de nombres (algorithme mulberry32). */
export function creerAlea(graine: number): Alea {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Renvoie une copie mélangée de la liste (mélange de Fisher-Yates). */
export function melanger<T>(elements: readonly T[], alea: Alea): T[] {
  const copie = [...elements];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [copie[i], copie[j]] = [copie[j]!, copie[i]!];
  }
  return copie;
}

/** Tire `nombre` éléments différents de la liste, au hasard. */
export function piocher<T>(elements: readonly T[], nombre: number, alea: Alea): T[] {
  return melanger(elements, alea).slice(0, nombre);
}
