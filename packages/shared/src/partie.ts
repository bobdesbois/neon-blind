/**
 * Déroulé d'une partie (cahier des charges §3), sous forme de fonctions « pures » :
 * chaque fonction reçoit l'état de la partie et renvoie le nouvel état, sans rien modifier d'autre.
 *
 * Phases d'une manche :
 *   preparation (chargement de l'extrait) → ecoute (chrono + réponses) → revelation → manche suivante
 * Après la dernière révélation : terminee.
 *
 * Les heures (`maintenantMs`) sont fournies par l'appelant : l'app en Solo, la base de données en ligne.
 */

import { type Alea, melanger, piocher } from './alea';
import { type Morceau, morceauxDuTheme, normaliser, sansDoublons, themeJouable } from './catalogue';
import { pointsArtiste, pointsTitre } from './points';
import { DUREE_ECOUTE_S, NOMBRE_CHOIX, POINTS } from './regles';
import type { ThemeId } from './themes-musicaux';

export type ReglagesPartie = {
  theme: ThemeId;
  nombreManches: number;
  dureeEcouteS: number;
};

/** Une réponse donnée par le joueur. */
export type Reponse = {
  choix: string;
  juste: boolean;
  /** Temps mis pour répondre, depuis le vrai démarrage de l'extrait. */
  tempsMs: number;
  points: number;
};

export type Manche = {
  morceau: Morceau;
  /** 4 titres proposés, dans un ordre mélangé (dont le bon). */
  choixTitres: string[];
  /** 4 artistes proposés, dans un ordre mélangé (dont le bon). Montrés après la réponse au titre (juste ou fausse). */
  choixArtistes: string[];
  /** Heure du vrai démarrage de l'extrait (null tant qu'il n'a pas démarré). */
  debutEcouteMs: number | null;
  reponseTitre: Reponse | null;
  reponseArtiste: Reponse | null;
};

export type PhasePartie = 'preparation' | 'ecoute' | 'revelation' | 'terminee';

export type Partie = {
  reglages: ReglagesPartie;
  manches: Manche[];
  indexManche: number;
  phase: PhasePartie;
  /** Morceaux écartés parce que leur extrait n'a pas pu être joué (à ne plus tirer). */
  ecartes: number[];
};

export type ResumePartie = {
  score: number;
  nombreManches: number;
  titresTrouves: number;
  artistesTrouves: number;
  /** Temps moyen des titres justes (null si aucun). */
  tempsMoyenTitreMs: number | null;
  /** Cumul des temps des réponses justes : départage les égalités de points. */
  cumulTempsJustesMs: number;
  /** Points gagnés grâce à la rapidité (au-delà des points de base des réponses justes). */
  bonusVitesse: number;
};

// ---------------------------------------------------------------------------
// Création
// ---------------------------------------------------------------------------

/** Prépare une manche : le morceau à deviner et les 4 choix de titre et d'artiste, pris dans le même thème. */
export function creerManche(morceau: Morceau, morceauxDuMemeTheme: readonly Morceau[], alea: Alea): Manche {
  const autresTitres = sansDoublons(
    morceauxDuMemeTheme.map((m) => m.titre).filter((t) => normaliser(t) !== normaliser(morceau.titre)),
  );
  const autresArtistes = sansDoublons(
    morceauxDuMemeTheme.map((m) => m.artiste).filter((a) => normaliser(a) !== normaliser(morceau.artiste)),
  );

  return {
    morceau,
    choixTitres: melanger([morceau.titre, ...piocher(autresTitres, NOMBRE_CHOIX - 1, alea)], alea),
    choixArtistes: melanger([morceau.artiste, ...piocher(autresArtistes, NOMBRE_CHOIX - 1, alea)], alea),
    debutEcouteMs: null,
    reponseTitre: null,
    reponseArtiste: null,
  };
}

/**
 * Crée une partie : tire les morceaux au hasard dans le thème et prépare toutes les manches.
 * Le nombre de manches est réduit s'il n'y a pas assez de morceaux, la durée d'écoute est ramenée entre 5 et 30 s.
 * Erreur si le thème n'est pas jouable (voir themeJouable).
 */
export function creerPartie(catalogue: readonly Morceau[], reglages: ReglagesPartie, alea: Alea): Partie {
  if (!themeJouable(catalogue, reglages.theme)) {
    throw new Error(`Le thème « ${reglages.theme} » n'a pas assez de morceaux pour jouer.`);
  }

  const morceauxTheme = morceauxDuTheme(catalogue, reglages.theme);
  const nombreManches = Math.max(1, Math.min(reglages.nombreManches, morceauxTheme.length));
  const dureeEcouteS = Math.min(DUREE_ECOUTE_S.max, Math.max(DUREE_ECOUTE_S.min, reglages.dureeEcouteS));

  const manches = piocher(morceauxTheme, nombreManches, alea).map((morceau) =>
    creerManche(morceau, morceauxTheme, alea),
  );

  return {
    reglages: { theme: reglages.theme, nombreManches, dureeEcouteS },
    manches,
    indexManche: 0,
    phase: 'preparation',
    ecartes: [],
  };
}

// ---------------------------------------------------------------------------
// Lecture de l'état
// ---------------------------------------------------------------------------

/** La manche en cours. */
export function mancheCourante(partie: Partie): Manche {
  const manche = partie.manches[partie.indexManche];
  if (!manche) {
    throw new Error(`Manche ${partie.indexManche} introuvable.`);
  }
  return manche;
}

/** Durée d'écoute de la partie, en millisecondes. */
export function dureeEcouteMs(partie: Partie): number {
  return partie.reglages.dureeEcouteS * 1000;
}

/** Vrai quand le joueur ne peut plus rien répondre dans la manche (titre et artiste répondus). */
export function plusRienARepondre(manche: Manche): boolean {
  return manche.reponseTitre !== null && manche.reponseArtiste !== null;
}

/** Points gagnés dans une manche (titre + artiste). */
export function pointsManche(manche: Manche): number {
  return (manche.reponseTitre?.points ?? 0) + (manche.reponseArtiste?.points ?? 0);
}

/** Score total, en comptant toutes les manches jouées jusqu'ici. */
export function scorePartie(partie: Partie): number {
  return partie.manches.reduce((total, manche) => total + pointsManche(manche), 0);
}

/** Bilan de la partie, pour l'écran Résultats. */
export function resumerPartie(partie: Partie): ResumePartie {
  const titresJustes = partie.manches.flatMap((m) => (m.reponseTitre?.juste ? [m.reponseTitre] : []));
  const artistesJustes = partie.manches.flatMap((m) => (m.reponseArtiste?.juste ? [m.reponseArtiste] : []));
  const cumulTitresMs = titresJustes.reduce((total, r) => total + r.tempsMs, 0);
  const cumulArtistesMs = artistesJustes.reduce((total, r) => total + r.tempsMs, 0);
  const bonusVitesse =
    titresJustes.reduce((total, r) => total + r.points - POINTS.titre.base, 0) +
    artistesJustes.reduce((total, r) => total + r.points - POINTS.artiste.base, 0);

  return {
    score: scorePartie(partie),
    nombreManches: partie.manches.length,
    titresTrouves: titresJustes.length,
    artistesTrouves: artistesJustes.length,
    tempsMoyenTitreMs: titresJustes.length > 0 ? Math.round(cumulTitresMs / titresJustes.length) : null,
    cumulTempsJustesMs: cumulTitresMs + cumulArtistesMs,
    bonusVitesse,
  };
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

function modifierMancheCourante(partie: Partie, changement: Partial<Manche>): Partie {
  return {
    ...partie,
    manches: partie.manches.map((manche, index) =>
      index === partie.indexManche ? { ...manche, ...changement } : manche,
    ),
  };
}

/**
 * Temps de réponse et temps restant, ou null si on ne peut pas (ou plus) répondre :
 * hors écoute, extrait pas démarré, ou chrono écoulé.
 */
function chronometrer(
  partie: Partie,
  manche: Manche,
  maintenantMs: number,
): { tempsMs: number; tempsRestantMs: number } | null {
  if (partie.phase !== 'ecoute' || manche.debutEcouteMs === null) return null;
  const tempsMs = Math.max(0, maintenantMs - manche.debutEcouteMs);
  const tempsRestantMs = dureeEcouteMs(partie) - tempsMs;
  if (tempsRestantMs <= 0) return null;
  return { tempsMs, tempsRestantMs };
}

/** L'extrait vient vraiment de démarrer : le chrono part de `maintenantMs`. */
export function demarrerEcoute(partie: Partie, maintenantMs: number): Partie {
  if (partie.phase !== 'preparation') return partie;
  return { ...modifierMancheCourante(partie, { debutEcouteMs: maintenantMs }), phase: 'ecoute' };
}

/** Le joueur choisit un titre. Une seule tentative ; ignoré si trop tard. */
export function repondreTitre(partie: Partie, choix: string, maintenantMs: number): Partie {
  const manche = mancheCourante(partie);
  if (manche.reponseTitre) return partie;
  const chrono = chronometrer(partie, manche, maintenantMs);
  if (!chrono) return partie;

  const juste = normaliser(choix) === normaliser(manche.morceau.titre);
  return modifierMancheCourante(partie, {
    reponseTitre: {
      choix,
      juste,
      tempsMs: chrono.tempsMs,
      points: juste ? pointsTitre(chrono.tempsRestantMs, dureeEcouteMs(partie)) : 0,
    },
  });
}

/**
 * Le joueur choisit un artiste. Seulement après avoir répondu au titre (juste ou faux),
 * une seule tentative ; ignoré si trop tard.
 */
export function repondreArtiste(partie: Partie, choix: string, maintenantMs: number): Partie {
  const manche = mancheCourante(partie);
  if (!manche.reponseTitre || manche.reponseArtiste) return partie;
  const chrono = chronometrer(partie, manche, maintenantMs);
  if (!chrono) return partie;

  const juste = normaliser(choix) === normaliser(manche.morceau.artiste);
  return modifierMancheCourante(partie, {
    reponseArtiste: {
      choix,
      juste,
      tempsMs: chrono.tempsMs,
      points: juste ? pointsArtiste(chrono.tempsRestantMs, dureeEcouteMs(partie)) : 0,
    },
  });
}

/** Fin de l'écoute (chrono écoulé, ou plus rien à répondre en Solo) : place à la révélation. */
export function terminerEcoute(partie: Partie): Partie {
  if (partie.phase !== 'ecoute') return partie;
  return { ...partie, phase: 'revelation' };
}

/**
 * L'extrait de la manche courante n'a pas pu être joué : on le remplace par un autre morceau du thème,
 * pas encore utilisé dans la partie. S'il n'en reste aucun, la manche est retirée.
 * Seulement pendant la préparation (avant que le chrono parte).
 */
export function remplacerMorceauCourant(partie: Partie, catalogue: readonly Morceau[], alea: Alea): Partie {
  if (partie.phase !== 'preparation') return partie;

  const morceauEcarte = mancheCourante(partie).morceau.deezerId;
  const ecartes = [...partie.ecartes, morceauEcarte];
  const dejaUtilises = new Set([...ecartes, ...partie.manches.map((m) => m.morceau.deezerId)]);
  const morceauxTheme = morceauxDuTheme(catalogue, partie.reglages.theme);
  const [remplacant] = piocher(
    morceauxTheme.filter((m) => !dejaUtilises.has(m.deezerId)),
    1,
    alea,
  );

  if (remplacant) {
    return {
      ...partie,
      ecartes,
      manches: partie.manches.map((manche, index) =>
        index === partie.indexManche ? creerManche(remplacant, morceauxTheme, alea) : manche,
      ),
    };
  }

  // Plus aucun morceau de rechange : on retire la manche.
  const manches = partie.manches.filter((_, index) => index !== partie.indexManche);
  const plusDeManche = partie.indexManche >= manches.length;
  return {
    ...partie,
    ecartes,
    manches,
    indexManche: plusDeManche ? Math.max(0, manches.length - 1) : partie.indexManche,
    phase: plusDeManche ? 'terminee' : 'preparation',
  };
}

/** Après la révélation : manche suivante, ou fin de partie après la dernière. */
export function passerMancheSuivante(partie: Partie): Partie {
  if (partie.phase !== 'revelation') return partie;
  if (partie.indexManche + 1 >= partie.manches.length) {
    return { ...partie, phase: 'terminee' };
  }
  return { ...partie, indexManche: partie.indexManche + 1, phase: 'preparation' };
}
