import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import type { Database } from '@/src/supabase/types-base';

/**
 * Connexion à Supabase (projet en ligne « neon-blind »).
 * L'adresse et la clé PUBLIQUE viennent de apps/mobile/.env (voir .env.example).
 * Règle n° 6 : jamais de clé secrète dans l'app.
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const clePublique = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !clePublique) {
  throw new Error(
    'Supabase non configuré : copie apps/mobile/.env.example en apps/mobile/.env, remplis-le, puis relance « npm run mobile ».',
  );
}

export const supabase = createClient<Database>(url, clePublique, {
  auth: {
    // La connexion est retenue sur le téléphone d'un lancement à l'autre.
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// La connexion se renouvelle toute seule quand l'app est à l'écran, et se met en veille sinon.
AppState.addEventListener('change', (etat) => {
  if (etat === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
