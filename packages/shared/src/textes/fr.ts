import type { ThemeId } from '../themes-musicaux';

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
    partieExpress: 'Partie express',
    partieExpressDetail: '10 extraits · Tous styles · 15 s',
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
    enAttente: 'En attente d’une partie…',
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
    'jeux-video': 'Jeux vidéo',
    'decennie-1970': 'Années 70',
    'decennie-1980': 'Années 80',
    'decennie-1990': 'Années 90',
    'decennie-2000': 'Années 2000',
    'decennie-2010': 'Années 2010',
    'decennie-2020': 'Années 2020',
  } satisfies Record<ThemeId, string>,
};

/** Forme que toute traduction doit respecter. */
export type Textes = typeof fr;
