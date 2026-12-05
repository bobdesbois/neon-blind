/**
 * Sélection du catalogue de test (étape 1) : des morceaux très connus, avec leur année de sortie ORIGINALE
 * (l'année donnée par Deezer est souvent celle d'une compilation ou d'un remaster).
 *
 * Le script importer.ts cherche chaque morceau sur Deezer pour trouver son identifiant et vérifier qu'il a un extrait.
 * Pour ajouter un morceau : une ligne de plus, puis `npm run catalogue`.
 * - `recherche` : à préciser si l'artiste ou le titre s'écrit autrement sur Deezer.
 * - `deezerId` : à préciser pour forcer une version précise (sinon le script choisit la plus écoutée).
 */

import type { ThemeAttribue } from '../../packages/shared/src/themes-musicaux.ts';

export type Selection = {
  titre: string;
  artiste: string;
  annee: number;
  themes: ThemeAttribue[];
  recherche?: { titre?: string; artiste?: string };
  deezerId?: number;
};

const films = (titre: string, artiste: string, annee: number, extra: Partial<Selection> = {}): Selection => ({
  titre,
  artiste,
  annee,
  themes: ['films'],
  ...extra,
});
const dessinsAnimes = (titre: string, artiste: string, annee: number, extra: Partial<Selection> = {}): Selection => ({
  titre,
  artiste,
  annee,
  themes: ['dessins-animes'],
  ...extra,
});
const rock = (titre: string, artiste: string, annee: number, extra: Partial<Selection> = {}): Selection => ({
  titre,
  artiste,
  annee,
  themes: ['style-rock'],
  ...extra,
});
const tube = (titre: string, artiste: string, annee: number, extra: Partial<Selection> = {}): Selection => ({
  titre,
  artiste,
  annee,
  themes: [],
  ...extra,
});

export const SELECTION: Selection[] = [
  // --- Films : bandes originales et chansons de films ---
  films('Eye of the Tiger', 'Survivor', 1982),
  films('Stayin’ Alive', 'Bee Gees', 1977, { recherche: { titre: "Stayin' Alive" } }),
  films('My Heart Will Go On', 'Céline Dion', 1997),
  films('I Will Always Love You', 'Whitney Houston', 1992),
  films('Take My Breath Away', 'Berlin', 1986),
  films('Ghostbusters', 'Ray Parker Jr.', 1984),
  films('(I’ve Had) The Time of My Life', 'Bill Medley & Jennifer Warnes', 1987, {
    recherche: { titre: 'Time of My Life', artiste: 'Bill Medley' },
  }),
  films('Flashdance… What a Feeling', 'Irene Cara', 1983, { recherche: { titre: 'What a Feeling' } }),
  films('Footloose', 'Kenny Loggins', 1984),
  films('Don’t You (Forget About Me)', 'Simple Minds', 1985, { recherche: { titre: "Don't You" } }),
  films('Skyfall', 'Adele', 2012),
  films('Lose Yourself', 'Eminem', 2002),
  films('Shallow', 'Lady Gaga & Bradley Cooper', 2018, { recherche: { artiste: 'Lady Gaga' } }),

  // --- Dessins animés : génériques et chansons ---
  dessinsAnimes('Les Chevaliers du Zodiaque', 'Bernard Minet', 1988),
  dessinsAnimes('Goldorak', 'Noam', 1978, { deezerId: 77387395 }),
  dessinsAnimes('Les Mystérieuses Cités d’or', 'Jacques Cardona', 1983, { deezerId: 81670594 }),
  dessinsAnimes('Inspecteur Gadget', 'Jacques Cardona', 1983, { deezerId: 81670580 }),
  dessinsAnimes('Dragon Ball Z', 'Bernard Minet', 1990, { deezerId: 97642098 }),
  dessinsAnimes('L’histoire de la vie', 'Debbie Davis', 1994, { deezerId: 3117858 }),
  dessinsAnimes('Candy', 'Dorothée', 1983),
  dessinsAnimes('Albator 78', 'Éric Charden', 1980, { recherche: { titre: 'Albator', artiste: 'Charden' } }),
  dessinsAnimes('Ulysse 31', 'Lionel Leroy', 1981),
  dessinsAnimes('Sous l’océan', 'Henri Salvador', 1990, { recherche: { titre: "Sous l'océan" } }),
  dessinsAnimes('Ce rêve bleu', 'Karine Costa & Paul Manoury', 1992, { recherche: { artiste: 'Karine Costa' } }),
  dessinsAnimes('Libérée, délivrée', 'Anaïs Delva', 2013),

  // --- Style Rock (les tubes rock plus bas sont aussi étiquetés « style-rock ») ---
  rock('Smoke on the Water', 'Deep Purple', 1972),
  rock('Stairway to Heaven', 'Led Zeppelin', 1971),
  rock('Highway to Hell', 'AC/DC', 1979),
  rock('Another Brick in the Wall (Part 2)', 'Pink Floyd', 1979, { recherche: { titre: 'Another Brick in the Wall' } }),
  rock('Should I Stay or Should I Go', 'The Clash', 1982),
  rock('Livin’ on a Prayer', 'Bon Jovi', 1986, { recherche: { titre: "Livin' on a Prayer" } }),
  rock('Sweet Child O’ Mine', 'Guns N’ Roses', 1987, { recherche: { titre: "Sweet Child O' Mine", artiste: "Guns N' Roses" } }),
  rock('Enter Sandman', 'Metallica', 1991),
  rock('Zombie', 'The Cranberries', 1994),
  rock('Wonderwall', 'Oasis', 1995),
  rock('In the End', 'Linkin Park', 2000),
  rock('Mr. Brightside', 'The Killers', 2004),
  rock('Do I Wanna Know?', 'Arctic Monkeys', 2013),
  rock('I Wanna Be Your Slave', 'Måneskin', 2021),

  // --- Tubes de toutes les décennies (thème « Tous styles » et décennies) ---
  tube('Bohemian Rhapsody', 'Queen', 1975, { themes: ['style-rock'] }),
  tube('Dancing Queen', 'ABBA', 1976),
  tube('Hotel California', 'Eagles', 1977, { themes: ['style-rock'] }),
  tube('Le Freak', 'Chic', 1978),
  tube('Alexandrie Alexandra', 'Claude François', 1977),
  tube('Billie Jean', 'Michael Jackson', 1982, { deezerId: 831313 }),
  tube('Take On Me', 'a-ha', 1985),
  tube('Africa', 'Toto', 1982),
  tube('Les Démons de minuit', 'Images', 1986),
  tube('Smells Like Teen Spirit', 'Nirvana', 1991, { themes: ['style-rock'] }),
  tube('Wannabe', 'Spice Girls', 1996),
  tube('Around the World', 'Daft Punk', 1997),
  tube('Allumer le feu', 'Johnny Hallyday', 1998),
  tube('Crazy in Love', 'Beyoncé', 2003),
  tube('Hey Ya!', 'OutKast', 2003),
  tube('Seven Nation Army', 'The White Stripes', 2003, { themes: ['style-rock'] }),
  tube('Alors on danse', 'Stromae', 2009),
  tube('Toxic', 'Britney Spears', 2003),
  tube('Rehab', 'Amy Winehouse', 2006),
  tube('Umbrella', 'Rihanna', 2007),
  tube('Bad Romance', 'Lady Gaga', 2009),
  tube('Rolling in the Deep', 'Adele', 2010),
  tube('Happy', 'Pharrell Williams', 2013),
  tube('Dernière danse', 'Indila', 2013),
  tube('Blinding Lights', 'The Weeknd', 2019),
  tube('Get Lucky', 'Daft Punk', 2013),
  tube('Uptown Funk', 'Mark Ronson & Bruno Mars', 2014, { recherche: { artiste: 'Mark Ronson' } }),
  tube('Despacito', 'Luis Fonsi', 2017),
  tube('Levitating', 'Dua Lipa', 2020),
  tube('Bad Habits', 'Ed Sheeran', 2021),
  tube('As It Was', 'Harry Styles', 2022),
  tube('Flowers', 'Miley Cyrus', 2023),
];
