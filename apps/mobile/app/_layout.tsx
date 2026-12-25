import { couleurs, textes } from '@neon-blind/shared';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { configurerAudio } from '@/src/audio/modeAudio';
import { fichiersPolices, polices } from '@/src/polices';
import { FournisseurCompte } from '@/src/supabase/Compte';
import { EnvoiEnAttente } from '@/src/supabase/EnvoiEnAttente';
import { FournisseurProfil } from '@/src/supabase/Profil';

export {
  // Affiche un écran d'erreur si un écran plante.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(onglets)',
};

// Garde l'écran de démarrage affiché tant que les polices ne sont pas chargées.
SplashScreen.preventAutoHideAsync();

// Son en mode silencieux, pas de mélange avec d'autres apps (voir modeAudio.ts).
configurerAudio().catch((e: unknown) => console.warn('Réglages audio impossibles', e));

/** Couleurs néon appliquées à la navigation (fonds, barres, bordures). */
const themeNeon: typeof DarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: couleurs.rose,
    background: couleurs.fond,
    card: couleurs.carte,
    text: couleurs.texte,
    border: couleurs.bordure,
    notification: couleurs.rose,
  },
};

export default function LayoutRacine() {
  const [policesChargees, erreur] = useFonts(fichiersPolices);

  useEffect(() => {
    if (erreur) throw erreur;
  }, [erreur]);

  useEffect(() => {
    if (policesChargees) {
      SplashScreen.hideAsync();
    }
  }, [policesChargees]);

  if (!policesChargees) {
    return null;
  }

  return (
    // Le compte du joueur (Supabase) et son profil, connus de tous les écrans.
    <FournisseurCompte>
      {/* Parties jouées hors connexion : envoyées dès que le compte est connecté. */}
      <EnvoiEnAttente />
      <FournisseurProfil>
        <ThemeProvider value={themeNeon}>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: couleurs.carte },
              headerTintColor: couleurs.texte,
              headerTitleStyle: { fontFamily: polices.gras },
              headerBackButtonDisplayMode: 'minimal',
            }}
          >
            <Stack.Screen name="(onglets)" options={{ headerShown: false }} />
            <Stack.Screen
              name="profil"
              options={{
                title: textes.profil.titre,
                headerStyle: { backgroundColor: couleurs.fond },
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="reglages"
              options={{
                title: textes.reglages.titre,
                // Barre du haut fondue dans le fond sombre, comme sur la maquette.
                headerStyle: { backgroundColor: couleurs.fond },
                headerShadowVisible: false,
              }}
            />
            {/* Partie : pas de barre de titre, ni de glissement « retour » qui quitterait la partie par erreur. */}
            <Stack.Screen name="partie" options={{ headerShown: false, gestureEnabled: false }} />
            {/* Salle d'attente d'un salon en ligne : quitter l'écran fait quitter le salon. */}
            <Stack.Screen name="salon" options={{ headerShown: false }} />
            {/* Lien d'invitation (neonblind://join/K7NX) : entrée dans le salon, puis salle d'attente. */}
            <Stack.Screen name="join/[code]" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </FournisseurProfil>
    </FournisseurCompte>
  );
}
