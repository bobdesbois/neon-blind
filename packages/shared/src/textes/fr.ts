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

  /** Petite description sous le nom du thème, sur les cartes de l'accueil. */
  themesDetail: {
    'tous-styles': 'Tous genres confondus',
    films: 'Bandes originales',
    'dessins-animes': 'Génériques cultes',
  } satisfies Record<ThemePrincipal, string>,
};

/** Forme que toute traduction doit respecter. */
export type Textes = typeof fr;
