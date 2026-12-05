import { couleurs } from '@neon-blind/shared';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { fichiersPolices } from '@/src/polices';

export {
  // Affiche un écran d'erreur si un écran plante.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  anchor: '(onglets)',
};

// Garde l'écran de démarrage affiché tant que les polices ne sont pas chargées.
SplashScreen.preventAutoHideAsync();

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
    <ThemeProvider value={themeNeon}>
      <StatusBar style="light" />
      <Stack>
        <Stack.Screen name="(onglets)" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}
