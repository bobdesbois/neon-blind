import {
  Oxanium_600SemiBold,
  Oxanium_700Bold,
  Oxanium_800ExtraBold,
} from '@expo-google-fonts/oxanium';

/** Fichiers de police à charger au démarrage de l'app (voir app/_layout.tsx). */
export const fichiersPolices = {
  Oxanium_600SemiBold,
  Oxanium_700Bold,
  Oxanium_800ExtraBold,
};

/** Noms à utiliser dans les styles (fontFamily). Le texte courant garde la police du système. */
export const polices = {
  titre: 'Oxanium_800ExtraBold',
  gras: 'Oxanium_700Bold',
  semiGras: 'Oxanium_600SemiBold',
} as const;
