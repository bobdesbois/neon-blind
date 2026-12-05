/**
 * Catalogue de test (étape 1) : environ 60 morceaux connus, généré par `npm run catalogue`
 * à partir de scripts/catalogue/selection-test.ts. Ne pas modifier le JSON à la main.
 * Remplacé par la table `tracks` de Supabase à partir de l'étape 2.
 */

import type { Morceau } from './catalogue';
import donnees from './donnees/catalogue-test.json';

export const CATALOGUE_TEST = donnees as readonly Morceau[];
