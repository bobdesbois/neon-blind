/**
 * Règles des salons en ligne (cahier des charges §5).
 * La base (supabase/migrations/…_salons.sql) applique les mêmes valeurs : toute modification
 * se fait aux deux endroits.
 */

export const SALON = {
  /** Nombre maximal de joueurs : départ immédiat quand il est atteint. */
  joueursMax: 10,
  /** Il faut au moins 2 joueurs pour démarrer une partie en ligne. */
  joueursMin: 2,
  /** Salon public : départ automatique 20 s après la dernière arrivée. */
  attenteS: 20,
} as const;

/** Caractères d'un code de salon : sans I, O, 0 ni 1, qu'on confond facilement. */
export const ALPHABET_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LONGUEUR_CODE = 4;

/**
 * Code tapé par le joueur, mis au propre : majuscules, 4 caractères au plus, sans ce qui ne peut
 * pas faire partie d'un code (espaces, tirets, I, O, 0, 1…).
 */
export function nettoyerCode(saisie: string): string {
  return [...saisie.toUpperCase()]
    .filter((c) => ALPHABET_CODE.includes(c))
    .join('')
    .slice(0, LONGUEUR_CODE);
}

/** Le code est-il complet (4 caractères permis) ? */
export function codeComplet(code: string): boolean {
  return code.length === LONGUEUR_CODE && nettoyerCode(code) === code;
}

export type SituationSalon = {
  prive: boolean;
  nombreJoueurs: number;
  /** Le joueur qui regarde est-il le créateur du salon ? */
  estCreateur: boolean;
  /** Heure de départ automatique (salon public), en ms sur l'horloge du serveur ; null sinon. */
  departPrevuMs: number | null;
  /** Heure actuelle du serveur, en ms. */
  maintenantMs: number;
};

/**
 * La base acceptera-t-elle de démarrer la partie ? (même règle que la fonction `lancer_salon`)
 *  - 10 joueurs : oui ;
 *  - salon public : délai écoulé et au moins 2 joueurs ;
 *  - salon privé : demande du créateur et au moins 2 joueurs.
 */
export function departPossible(s: SituationSalon): boolean {
  if (s.nombreJoueurs >= SALON.joueursMax) return true;
  if (s.nombreJoueurs < SALON.joueursMin) return false;
  if (s.prive) return s.estCreateur;
  return s.departPrevuMs !== null && s.maintenantMs >= s.departPrevuMs;
}

/** Secondes restantes avant le départ automatique (arrondies au-dessus, jamais négatives). */
export function secondesAvantDepart(departPrevuMs: number, maintenantMs: number): number {
  return Math.max(0, Math.ceil((departPrevuMs - maintenantMs) / 1000));
}
