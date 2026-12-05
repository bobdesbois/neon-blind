import type { ThemeId, ThemePrincipal } from '../themes-musicaux';

/**
 * Tous les textes de l'interface, en français.
 * Pour traduire l'app plus tard : créer en.ts avec exactement la même forme (type Textes).
 */
export const fr = {
  nomApp: 'Néon Blind',

  onglets: {
    accueil: 'Accueil',
    enLigne: 'En ligne',
    stats: 'Stats',
  },

  accueil: {
    titre: 'Accueil',
    choisisTonTheme: 'Choisis ton thème',
    decennies: 'Décennies',
    decenniesDetail: 'Une époque au choix',
    styles: 'Styles',
    stylesDetail: 'Un genre au choix',
    partieExpress: 'Partie express',
    /** Ex. « 10 extraits · Films · 15 s ». */
    partieExpressDetail: (manches: number, theme: string, secondes: number) =>
      `${manches} extraits · ${theme} · ${secondes} s`,
    autresModes: 'Autres modes de jeu',
    solo: 'Solo',
    local: 'Local',
    enLigne: 'En ligne',
  },

  enLigne: {
    titre: 'Salons en ligne',
  },

  stats: {
    titre: 'Mes stats',
  },

  tv: {
    enAttente: 'En attente d’une partie',
    consigne: 'Lance une partie depuis ton téléphone',
  },

  commun: {
    bientot: 'Bientôt disponible',
  },

  /** Écran provisoire de l'étape 1.3 (remplacé par la partie à l'étape 1.4). */
  testSon: {
    titre: 'Test du son',
    morceau: (numero: number, total: number) => `Morceau ${numero} / ${total}`,
    etats: {
      vide: 'Aucun extrait',
      chargement: 'Chargement…',
      pret: 'Prêt',
      lecture: 'Lecture',
      pause: 'En pause',
      erreur: 'Erreur',
    },
    delaiDemarrage: (ms: number) => `Démarrage du son : ${ms} ms après l’appui`,
    jouer: 'Jouer',
    pause: 'Pause',
    suivant: 'Morceau suivant',
  },

  introuvable: {
    titre: 'Oups !',
    message: 'Cet écran n’existe pas.',
    retour: 'Retour à l’accueil',
  },

  themes: {
    'tous-styles': 'Tous styles',
    films: 'Films',
    'dessins-animes': 'Dessins animés',
    'decennie-1970': 'Années 70',
    'decennie-1980': 'Années 80',
    'decennie-1990': 'Années 90',
    'decennie-2000': 'Années 2000',
    'decennie-2010': 'Années 2010',
    'decennie-2020': 'Années 2020',
    'style-rock': 'Rock',
  } satisfies Record<ThemeId, string>,

  /** Libellés courts pour les pastilles (sinon on affiche le nom complet ci-dessus). */
  themesCourts: {
    'decennie-1970': '70',
    'decennie-1980': '80',
    'decennie-1990': '90',
    'decennie-2000': '2000',
    'decennie-2010': '2010',
    'decennie-2020': '2020',
  } as Partial<Record<ThemeId, string>>,

  /** Petite description sous le nom du thème, sur les cartes de l'accueil. */
  themesDetail: {
    'tous-styles': 'Tous genres confondus',
    films: 'Bandes originales',
    'dessins-animes': 'Génériques cultes',
  } satisfies Record<ThemePrincipal, string>,
};

/** Forme que toute traduction doit respecter. */
export type Textes = typeof fr;
