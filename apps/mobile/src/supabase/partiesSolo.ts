import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PartieSoloEnregistree } from '@neon-blind/shared';

import { supabase } from '@/src/supabase/client';
import type { Json } from '@/src/supabase/types-base';

/**
 * Envoi des parties Solo terminées à la base, avec une file d'attente sur le téléphone :
 * une partie jouée hors connexion est gardée, puis envoyée plus tard (au prochain démarrage).
 * Renvoyer une partie déjà reçue ne crée pas de doublon (la base reconnaît son identifiant).
 */

const CLE_FILE = 'neon-blind/parties-solo-en-attente';
/** Au-delà, on oublie les plus anciennes (la base refuse de toute façon les parties de plus de 30 jours). */
const TAILLE_MAX_FILE = 50;

/** Codes d'erreur Postgres « données refusées » : inutile de renvoyer, la partie serait refusée encore. */
const CODES_REFUS = new Set(['22023', '23514', '23502', '22P02', '23503']);

async function lireFile(): Promise<PartieSoloEnregistree[]> {
  try {
    const texte = await AsyncStorage.getItem(CLE_FILE);
    return texte ? (JSON.parse(texte) as PartieSoloEnregistree[]) : [];
  } catch {
    return [];
  }
}

async function ecrireFile(file: PartieSoloEnregistree[]): Promise<void> {
  await AsyncStorage.setItem(CLE_FILE, JSON.stringify(file.slice(-TAILLE_MAX_FILE)));
}

type ResultatEnvoi = 'envoyee' | 'refusee' | 'echec';

async function envoyer(partie: PartieSoloEnregistree): Promise<ResultatEnvoi> {
  const { error } = await supabase.rpc('enregistrer_partie_solo', { partie: partie as unknown as Json });
  if (!error) return 'envoyee';
  if (CODES_REFUS.has(error.code)) {
    console.warn('Partie refusée par la base', error.code, error.message);
    return 'refusee';
  }
  return 'echec'; // réseau, pas connecté… : on réessaiera
}

/** Les opérations sur la file passent l'une après l'autre (jamais deux lectures/écritures mêlées). */
let chaine: Promise<unknown> = Promise.resolve();
function enSerie<T>(tache: () => Promise<T>): Promise<T> {
  const resultat = chaine.then(tache, tache);
  chaine = resultat.catch(() => undefined);
  return resultat;
}

/** Envoie la file ; garde ce qui n'a pas pu partir. Renvoie les identifiants encore en attente. */
async function viderFile(): Promise<Set<string>> {
  const restantes: PartieSoloEnregistree[] = [];
  let reseauEnPanne = false;
  for (const partie of await lireFile()) {
    // Après un échec réseau, inutile d'insister pour les suivantes : on les garde.
    const issue = reseauEnPanne ? 'echec' : await envoyer(partie);
    if (issue === 'echec') {
      reseauEnPanne = true;
      restantes.push(partie);
    }
  }
  await ecrireFile(restantes);
  return new Set(restantes.map((p) => p.id));
}

/** Envoie toutes les parties en attente (au démarrage, une fois connecté). */
export function envoyerPartiesEnAttente(): Promise<Set<string>> {
  return enSerie(viderFile);
}

/**
 * Range une partie terminée dans la file, puis tente l'envoi.
 * Renvoie vrai si elle est bien enregistrée dans la base, faux si elle reste en attente.
 */
export async function enregistrerPartieSolo(partie: PartieSoloEnregistree): Promise<boolean> {
  const enAttente = await enSerie(async () => {
    const file = await lireFile();
    if (!file.some((p) => p.id === partie.id)) await ecrireFile([...file, partie]);
    return viderFile();
  });
  return !enAttente.has(partie.id);
}
