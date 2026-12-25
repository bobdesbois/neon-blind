/**
 * Point d'entrée de @neon-blind/shared : tout ce que l'app mobile et la page TV partagent.
 * Usage : import { couleurs, textes } from '@neon-blind/shared';
 */

export * from './alea';
export * from './catalogue';
export * from './catalogue-test';
export * from './enregistrement';
export * from './format';
export * from './invitation';
export * from './partie';
export * from './pays';
export * from './points';
export * from './profil';
export * from './regles';
export * from './salon';
export * from './theme';
export * from './themes-musicaux';
export type { Textes } from './textes/fr';

import { fr } from './textes/fr';

/** Textes de l'interface dans la langue active (français pour l'instant). */
export const textes = fr;
