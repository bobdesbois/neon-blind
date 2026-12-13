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
  /** En salle d'attente, chaque téléphone donne signe de vie à ce rythme. */
  signeDeVieS: 15,
  /**
   * Sans signe de vie depuis ce temps, un joueur est retiré de la salle d'attente (app fermée…).
   * Salon privé : plus long, le temps d'aller partager le code dans une autre app.
   */
  absenceMaxPubliqueS: 60,
  absenceMaxPriveeS: 600,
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

/**
 * Déroulé d'une partie en ligne. La base fixe l'heure de départ de chaque manche sur son
 * horloge, d'un coup, au lancement :
 *   départ de la manche n = lancement + preparationS + (n − 1) × (durée d'écoute + DUREE_REVELATION_S).
 * Tout le monde suit le même horaire ; personne n'a besoin de « donner le signal ».
 */
export const PARTIE_EN_LIGNE = {
  /** Entre le lancement et la première manche : le temps de charger le premier extrait. */
  preparationS: 5,
  /** Les choix et l'extrait d'une manche sont disponibles ce temps avant son départ (préchargement). */
  prechargementS: 10,
  /**
   * Temps de réponse : celui du téléphone (depuis le vrai démarrage du son) est retenu, mais jamais
   * plus de 1 s plus rapide que celui mesuré par le serveur (anti-triche).
   */
  avanceMaxTelephoneMs: 1000,
  /** Une réponse partie juste avant la fin de l'écoute est encore acceptée ce temps après (réseau). */
  delaiReseauMs: 1500,
} as const;

/** Horaire d'une manche, en ms sur l'horloge du serveur. */
export type HoraireManche = { numero: number; debutMs: number; finEcouteMs: number };

export type PhaseEnLigne =
  | { phase: 'preparation' }
  | { phase: 'ecoute'; numero: number }
  | { phase: 'revelation'; numero: number }
  | { phase: 'terminee' };

/** Où en est la partie à cet instant (heure du serveur), d'après l'horaire des manches. */
export function phaseEnLigne(
  horaire: readonly HoraireManche[],
  maintenantMs: number,
  dureeRevelationS: number,
): PhaseEnLigne {
  // Manche en cours : la dernière déjà partie.
  const courante = horaire
    .filter((m) => m.debutMs <= maintenantMs)
    .reduce<HoraireManche | null>((avant, m) => (!avant || m.debutMs > avant.debutMs ? m : avant), null);
  if (!courante) return { phase: 'preparation' };
  if (maintenantMs < courante.finEcouteMs) return { phase: 'ecoute', numero: courante.numero };
  const derniere = horaire.every((m) => m.numero <= courante.numero);
  if (derniere && maintenantMs >= courante.finEcouteMs + dureeRevelationS * 1000) return { phase: 'terminee' };
  return { phase: 'revelation', numero: courante.numero };
}

/** Ce qu'il faut savoir d'un joueur pour le classer. */
export type JoueurAClasser = {
  userId: string;
  pseudo: string;
  score: number;
  /** Cumul des temps des réponses justes (titres et artistes), en ms. */
  tempsJustesMs: number;
};

/**
 * Classement d'une partie à plusieurs (cahier des charges §3) : le plus gros score d'abord ; à
 * égalité de points, le plus petit cumul des temps de réponse justes passe devant. Égalité parfaite :
 * même rang (puis ordre alphabétique pour l'affichage).
 * Recopié dans le SQL (`classement_salon`) : toute modification se fait aux deux endroits.
 */
export function classerJoueurs<J extends JoueurAClasser>(joueurs: readonly J[]): (J & { rang: number })[] {
  const avant = (a: J, b: J) => b.score - a.score || a.tempsJustesMs - b.tempsJustesMs;
  const tries = [...joueurs].sort(
    (a, b) => avant(a, b) || a.pseudo.localeCompare(b.pseudo) || a.userId.localeCompare(b.userId),
  );
  return tries.map((joueur, index) => {
    const premierEgal = tries.findIndex((autre) => avant(autre, joueur) === 0);
    return { ...joueur, rang: (premierEgal === -1 ? index : premierEgal) + 1 };
  });
}
