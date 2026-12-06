import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Derniers réglages Solo choisis (durée d'écoute, nombre de manches), retenus sur le téléphone
 * pour la prochaine ouverture de l'écran Réglages. Le thème, lui, se choisit sur l'accueil.
 */
export type DerniersReglages = { dureeEcouteS: number; nombreManches: number };

const CLE = 'neon-blind/derniers-reglages-solo';

/** Derniers réglages retenus, ou null (jamais réglé, ou données illisibles). Valeurs brutes, à ajuster. */
export async function lireDerniersReglages(): Promise<DerniersReglages | null> {
  try {
    const texte = await AsyncStorage.getItem(CLE);
    if (!texte) return null;
    const valeur = JSON.parse(texte) as Partial<DerniersReglages>;
    return typeof valeur.dureeEcouteS === 'number' && typeof valeur.nombreManches === 'number'
      ? { dureeEcouteS: valeur.dureeEcouteS, nombreManches: valeur.nombreManches }
      : null;
  } catch {
    return null;
  }
}

export async function retenirReglages(reglages: DerniersReglages): Promise<void> {
  try {
    await AsyncStorage.setItem(CLE, JSON.stringify(reglages));
  } catch {
    // Pas grave : les réglages par défaut reviendront la prochaine fois.
  }
}
