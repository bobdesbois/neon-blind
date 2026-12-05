import { setAudioModeAsync } from 'expo-audio';

/**
 * Réglages audio de l'app, appliqués une fois au démarrage :
 * - le son joue même quand l'iPhone est en mode silencieux (sinon beaucoup de joueurs n'entendraient rien) ;
 * - la musique d'une autre app (Spotify, YouTube…) se met en pause pendant la partie ;
 * - pas de lecture en arrière-plan : quitter l'app coupe le son.
 */
export async function configurerAudio(): Promise<void> {
  await setAudioModeAsync({
    playsInSilentMode: true,
    interruptionMode: 'doNotMix',
    shouldPlayInBackground: false,
  });
}
