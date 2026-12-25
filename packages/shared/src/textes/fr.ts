import type { AvatarId } from '../profil';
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
  },

  reglages: {
    titre: 'Réglages',
    theme: 'Thème',
    /** Ex. « 13 extraits disponibles ». */
    extraitsDisponibles: (nombre: number) => `${nombre} extraits disponibles`,
    changerTheme: 'Changer de thème',
    dureeEcoute: 'Durée d’écoute',
    dureeDetail: 'Le temps pour répondre, à chaque manche',
    parDefaut: 'Par défaut',
    /** Ex. « 15 s ». */
    secondes: (secondes: number) => `${secondes} s`,
    /** Unité affichée à côté du grand chiffre de la durée. */
    uniteSecondes: 's',
    nombreManches: 'Nombre de manches',
    /** Sous les choix grisés, quand le thème n'a pas assez d'extraits. */
    manchesLimitees: (max: number) => `Ce thème a ${max} extraits : pas plus de manches que ça`,
    lancer: 'Lancer la partie',
    /** Mode « salon privé » : mêmes réglages, puis création du salon. */
    titreSalonPrive: 'Salon privé',
    creerSalon: 'Créer le salon',
    /** Ex. « 10 manches · Films · 15 s ». */
    resume: (manches: number, theme: string, secondes: number) => `${manches} manches · ${theme} · ${secondes} s`,
  },

  enLigne: {
    titre: 'Salons en ligne',
    theme: 'Thème',
    changerTheme: 'Changer',
    choisirTheme: 'Choisis un thème',
    partieRapide: 'Partie rapide',
    /** Ex. « Salon public · Films · 10 manches · 15 s ». */
    partieRapideDetail: (theme: string, manches: number, secondes: number) =>
      `Salon public · ${theme} · ${manches} manches · ${secondes} s`,
    entreAmis: 'Entre amis',
    creerSalon: 'Créer un salon privé',
    /** Ex. « Partie en cours · Films ». */
    partieEnCours: (theme: string) => `Partie en cours · ${theme}`,
    /** Ex. « Salon en attente · Films ». */
    salonEnAttente: (theme: string) => `Salon en attente · ${theme}`,
    reprendre: 'Reprendre',
    /** Ex. « Salon K7NX ». */
    codeSalon: (code: string) => `Salon ${code}`,
    rejoindreAvecCode: 'Rejoindre avec un code',
    exempleCode: 'K7NX',
    rejoindre: 'Rejoindre',
    horsLigne: 'Pas de connexion : le jeu en ligne attend ton retour.',
    /** Messages des refus de la base (selon le code d'erreur renvoyé). */
    erreurs: {
      salon_introuvable: 'Aucun salon ouvert avec ce code.',
      salon_complet: 'Ce salon est complet.',
      salon_demarre: 'La partie a déjà commencé dans ce salon.',
      theme_injouable: 'Ce thème n’a pas encore assez de morceaux.',
      reglages_invalides: 'Ces réglages ne sont pas possibles pour ce thème.',
      partie_pas_finie: 'La partie n’est pas encore terminée.',
      autre: 'Connexion impossible. Réessaie dans un instant.',
    },
  },

  partieEnLigne: {
    synchronisation: 'Réglage de l’horloge sur le serveur…',
    commenceDans: 'La partie commence dans',
    uniteSecondes: 's',
    chargementChoix: 'Chargement des choix…',
    extraitIndisponible: 'Extrait indisponible pour cette manche',
    envoi: 'Réponse envoyée…',
    tropTard: 'Trop tard pour cette manche',
    revelationChargement: 'Révélation…',
    /** Ex. « Manche suivante dans 6 s ». */
    mancheSuivanteDans: (secondes: number) => `Manche suivante dans ${secondes} s`,
    derniereManche: 'C’était la dernière manche',
    classement: 'Classement',
    toi: 'Toi',
    retour: 'Retour',
    quitter: {
      titre: 'Quitter la partie ?',
      message: 'Tu gardes tes points, et tu pourras reprendre la partie depuis l’onglet En ligne tant qu’elle n’est pas finie.',
      confirmer: 'Quitter',
      annuler: 'Continuer',
    },
  },

  resultatsEnLigne: {
    /** Ex. « Partie en ligne · Films ». */
    surtitre: (theme: string) => `Partie en ligne · ${theme}`,
    titre: 'Résultats',
    chargement: 'Calcul des résultats…',
    /** Ex. « 2e sur 4 ». */
    place: (rang: number, total: number) => `${rang === 1 ? '1er' : `${rang}e`} sur ${total}`,
    taPlace: 'Ta place',
    /** Petit mot selon la place. */
    appreciations: {
      victoire: 'Victoire !',
      podium: 'Sur le podium !',
      autre: 'La revanche sera la bonne !',
    },
    tuileScore: 'Score',
    classementComplet: 'Classement complet',
    rejouer: 'Rejouer',
    rejouerDetail: 'Même thème, mêmes réglages',
    /** Ex. « Léa propose une revanche ! ». */
    revancheProposee: (pseudo: string) => `${pseudo} propose une revanche !`,
    rejoindreRevanche: 'Rejoindre la revanche',
    retour: 'Retour',
  },

  salon: {
    quitter: 'Quitter le salon',
    code: 'Code du salon',
    salonPublic: 'Salon public',
    salonPrive: 'Salon privé',
    /** Ex. « Films · 10 manches · 15 s d’écoute ». */
    reglages: (theme: string, manches: number, secondes: number) =>
      `${theme} · ${manches} manches · ${secondes} s d’écoute`,
    partagerCode: 'Donne ce code à tes amis pour qu’ils te rejoignent.',
    /** Ex. « Joueurs 3/10 ». */
    joueurs: (nombre: number, max: number) => `Joueurs ${nombre}/${max}`,
    toi: 'Toi',
    createur: 'Créateur',
    horsLigne: 'Hors ligne',
    departDans: 'Départ dans',
    uniteSecondes: 's',
    depart: 'Départ…',
    attenteJoueurs: 'En attente d’autres joueurs…',
    /** Ex. « La partie démarre 20 s après la dernière arrivée. » */
    attenteDetail: (secondes: number) => `La partie démarre ${secondes} s après la dernière arrivée.`,
    soloEnAttendant: 'Jouer en solo en attendant',
    lancer: 'Lancer maintenant',
    /** Ex. « Il faut au moins 2 joueurs ». */
    lancerMinimum: (minimum: number) => `Il faut au moins ${minimum} joueurs`,
    lancerDetail: (nombre: number) => `${nombre} joueurs prêts`,
    /** Ex. « Ninon lancera la partie ». */
    attenteCreateur: (pseudo: string) => `${pseudo} lancera la partie`,
    retour: 'Retour',
    absent: 'Tu n’es plus dans ce salon.',
    chargement: 'Entrée dans le salon…',
    erreur: 'Impossible de lire le salon.',
    reessayer: 'Réessayer',
    inviter: 'Inviter',
    /** Message envoyé avec le menu de partage du téléphone. */
    messageInvitation: (theme: string, code: string, lien: string) =>
      `Viens jouer à Néon Blind avec moi ! Blind test ${theme}, code du salon : ${code}\n${lien}`,
  },

  /** Écran de l'app ouvert par un lien d'invitation (neonblind://join/K7NX). */
  invitation: {
    /** Ex. « Entrée dans le salon K7NX… ». */
    entree: (code: string) => `Entrée dans le salon ${code}…`,
    attenteConnexion: 'Connexion…',
    horsLigne: 'Pas de connexion : impossible de rejoindre le salon.',
    lienInvalide: 'Ce lien d’invitation est incomplet. Demande le code du salon à la personne qui t’a invité.',
    reessayer: 'Réessayer',
    retour: 'Retour',
  },

  /** Page web d'invitation (apps/join), ouverte depuis le lien partagé. */
  pageInvitation: {
    titreOnglet: 'Néon Blind — invitation',
    /** Aperçu du lien dans WhatsApp, Messenger… */
    apercu: 'On t’invite à une partie de blind test musical !',
    invite: 'On t’invite à une partie !',
    code: 'Code du salon',
    ouvrir: 'Ouvrir Néon Blind',
    copier: 'Copier le code',
    copie: 'Code copié !',
    sansOuverture: 'L’app ne s’ouvre pas ? Lance Néon Blind, va dans l’onglet En ligne et tape ce code.',
    pasEncoreApp: 'Pas encore l’app ? Néon Blind arrive bientôt sur l’App Store et Google Play.',
    lienInvalide: 'Ce lien d’invitation est incomplet. Demande le code du salon à la personne qui t’a invité.',
    /** Pendant le développement seulement. Ex. « Test : ouverture dans Expo Go (192.168.1.172:8081) ». */
    modeDev: (serveur: string) => `Test : ouverture dans Expo Go (${serveur})`,
  },

  stats: {
    titre: 'Mes stats',
    chargement: 'Calcul de tes stats…',
    erreur: 'Stats indisponibles (connexion ?).',
    reessayer: 'Réessayer',
    vide: 'Aucune partie pour l’instant. Lance une Partie express : tes stats apparaîtront ici !',
    /** Ex. « Depuis le 6 déc. · 120 extraits écoutés ». */
    depuis: (date: string, extraits: string) => `Depuis le ${date} · ${extraits} extraits écoutés`,
    parties: 'Parties',
    reussite: 'Réussite',
    tempsMoyen: 'Temps moyen',
    /** Ex. « 2,4 s ». */
    secondes: (secondes: string) => `${secondes} s`,
    parTheme: 'Par thème',
    /** Ex. « 7 / 10 titres ». */
    titresSur: (trouves: number, total: number) => `${trouves} / ${total} titres`,
    records: 'Records',
    meilleurScore: 'Meilleur score',
    plusLongueSerie: 'Plus longue série',
    /** Ex. « titres d'affilée ». */
    affilee: (nombre: number) => (nombre > 1 ? 'titres trouvés d’affilée' : 'titre trouvé d’affilée'),
    dernieresParties: 'Dernières parties',
    /** Ex. « 3/5 titres ». */
    titresCourt: (trouves: number, total: number) => `${trouves}/${total} titres`,
  },

  dates: {
    moisCourts: [
      'janv.',
      'févr.',
      'mars',
      'avr.',
      'mai',
      'juin',
      'juil.',
      'août',
      'sept.',
      'oct.',
      'nov.',
      'déc.',
    ],
  },

  tv: {
    enAttente: 'En attente d’une partie',
    consigne: 'Lance une partie depuis ton téléphone',
  },

  profil: {
    titre: 'Profil',
    /** Pastille de l'accueil (lecture d'écran). */
    ouvrir: 'Ouvrir mon profil',
    chargement: 'Chargement du profil…',
    horsLigne: 'Profil indisponible hors connexion. Réessaie dans un instant.',
    pseudo: 'Pseudo',
    /** Ex. « De 2 à 20 caractères ». */
    pseudoAide: (min: number, max: number) => `De ${min} à ${max} caractères`,
    erreursPseudo: {
      tropCourt: (min: number) => `Au moins ${min} caractères`,
      tropLong: (max: number) => `Pas plus de ${max} caractères`,
      caracteres: 'Lettres, chiffres, espaces et - _ . ’ seulement',
    },
    avatar: 'Avatar',
    pays: 'Pays',
    region: 'Région',
    nonRenseigne: 'Non renseigné',
    choisirPays: 'Choisis ton pays',
    choisirRegion: 'Choisis ta région',
    aucun: 'Aucun',
    pasDeRegion: 'Pas de région pour ce pays',
    rechercher: 'Rechercher…',
    aucunResultat: 'Aucun résultat',
    pourquoiPays: 'Pour les classements par pays et par région. Aucune géolocalisation.',
    enregistrer: 'Enregistrer',
    enregistrement: 'Enregistrement…',
    enregistre: 'Profil enregistré',
    erreurEnregistrement: 'Impossible d’enregistrer (connexion ?). Réessaie.',
    fermer: 'Fermer',
    avatars: {
      musique: 'Note de musique',
      micro: 'Micro',
      casque: 'Casque',
      vinyle: 'Disque',
      etoile: 'Étoile',
      eclair: 'Éclair',
      flamme: 'Flamme',
      trophee: 'Trophée',
      coeur: 'Cœur',
      lune: 'Lune',
      manette: 'Manette',
      patte: 'Patte',
    } satisfies Record<AvatarId, string>,
  },

  compte: {
    connexion: 'Connexion…',
    connecteInvite: 'Connecté · compte invité',
    connecte: 'Connecté',
    horsLigne: 'Hors ligne · nouvel essai bientôt',
    /** Début de l'identifiant unique du compte (ex. « Compte n° c9977eae »). */
    identifiant: (debut: string) => `Compte n° ${debut}`,
  },

  commun: {
    bientot: 'Bientôt disponible',
  },

  partie: {
    manche: (numero: number, total: number) => `Manche ${numero} / ${total}`,
    points: 'pts',
    secondes: 'secondes',
    chargement: 'Chargement de l’extrait…',
    pochetteMasquee: 'Pochette masquée',
    pochette: (titre: string) => `Pochette de l’album de ${titre}`,
    questionTitre: 'Quel est ce titre ?',
    questionArtiste: 'Qui chante ?',
    /** Ex. « Titre trouvé · 2,4 s ». */
    titreTrouve: (secondes: string) => `Titre trouvé · ${secondes} s`,
    /** Ex. « Artiste trouvé · 3,1 s ». */
    artisteTrouve: (secondes: string) => `Artiste trouvé · ${secondes} s`,
    rate: 'Raté !',
    tropTard: 'Temps écoulé',
    cetait: 'C’était…',
    mancheSuivante: 'Manche suivante…',
    dernierResultat: 'Résultats…',
    erreurConnexion: {
      titre: 'Pas de musique…',
      message: 'Impossible de charger les extraits. Vérifie ta connexion internet, puis réessaie.',
      reessayer: 'Réessayer',
      accueil: 'Retour à l’accueil',
    },
    quitter: {
      bouton: 'Quitter la partie',
      titre: 'Quitter la partie ?',
      message: 'La partie en cours sera perdue.',
      confirmer: 'Quitter',
      annuler: 'Continuer',
    },
  },

  resultats: {
    titre: 'Résultats',
    /** Ex. « Partie solo · Films ». */
    surtitre: (theme: string) => `Partie solo · ${theme}`,
    scoreFinal: 'Score final',
    /** Petit mot selon la part de titres trouvés. */
    appreciations: {
      parfait: 'Sans faute !',
      excellent: 'Excellent !',
      bien: 'Bien joué !',
      moyen: 'Pas mal…',
      zero: 'Aïe… On retente ?',
    },
    tuileTitres: 'Titres',
    tuileArtistes: 'Artistes',
    tuileVitesse: 'Bonus vitesse',
    /** Ex. « Temps moyen pour trouver un titre : 3,2 s ». */
    tempsMoyen: (secondes: string) => `Temps moyen pour trouver un titre : ${secondes} s`,
    releve: 'Ton relevé des manches',
    /** État de l'enregistrement de la partie dans « Mes stats ». */
    enregistrement: {
      envoi: 'Enregistrement de la partie…',
      enregistree: 'Partie enregistrée dans tes stats',
      enAttente: 'Hors connexion : la partie sera enregistrée plus tard',
    },
    puceTitre: 'Titre',
    puceArtiste: 'Artiste',
    rejouer: 'Rejouer',
    accueil: 'Retour à l’accueil',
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
