/**
 * Import du catalogue de test depuis l'API Deezer (gratuite, sans clé).
 * Usage (à la racine du projet) : npm run catalogue
 *
 * Pour chaque morceau de selection-test.ts :
 *  1. recherche sur Deezer (« artiste + titre ») ;
 *  2. écarte les versions karaoké, reprises, live, remix… et celles sans extrait ;
 *  3. garde la plus écoutée ;
 *  4. écrit packages/shared/src/donnees/catalogue-test.json (titre, artiste et année viennent de la sélection).
 * Aucun fichier audio n'est téléchargé ni stocké.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as attendre } from 'node:timers/promises';

import type { Morceau } from '../../packages/shared/src/catalogue.ts';
import { SELECTION, type Selection } from './selection-test.ts';

const FICHIER_SORTIE = new URL('../../packages/shared/src/donnees/catalogue-test.json', import.meta.url);

/** Deezer autorise 50 requêtes par 5 secondes : on reste large. */
const PAUSE_ENTRE_REQUETES_MS = 150;

/** Mots qui trahissent une mauvaise version. */
const MOTS_INTERDITS = [
  'karaoke',
  'karaoké',
  'tribute',
  'cover',
  'instrumental',
  'remix',
  'live',
  'acoustic',
  'piano version',
  'lullaby',
  'made famous',
  'in the style of',
  'originally performed',
  'workout',
  '8-bit',
  '8 bit',
];

type ResultatDeezer = {
  id: number;
  title: string;
  readable: boolean;
  preview: string;
  rank: number;
  artist: { name: string };
  album: { title: string };
};

/** Simplifie un texte pour comparer : minuscules, sans accents ni ponctuation. */
function simplifier(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

async function chercherSurDeezer(requete: string): Promise<ResultatDeezer[]> {
  const url = `https://api.deezer.com/search?limit=25&q=${encodeURIComponent(requete)}`;
  const reponse = await fetch(url);
  if (!reponse.ok) throw new Error(`Deezer a répondu ${reponse.status} pour « ${requete} »`);
  const json = (await reponse.json()) as { data?: ResultatDeezer[]; error?: { message: string } };
  if (json.error) throw new Error(`Erreur Deezer : ${json.error.message}`);
  await attendre(PAUSE_ENTRE_REQUETES_MS);
  return json.data ?? [];
}

async function lireMorceauDeezer(id: number): Promise<ResultatDeezer | null> {
  const reponse = await fetch(`https://api.deezer.com/track/${id}`);
  const json = (await reponse.json()) as ResultatDeezer & { error?: unknown };
  await attendre(PAUSE_ENTRE_REQUETES_MS);
  return json.error ? null : json;
}

function estAcceptable(resultat: ResultatDeezer, selection: Selection): boolean {
  if (!resultat.readable || !resultat.preview) return false;

  const texteComplet = simplifier(`${resultat.title} ${resultat.album.title} ${resultat.artist.name}`);
  const titreVoulu = simplifier(selection.titre);
  // Un mot interdit n'est toléré que s'il fait partie du vrai titre.
  if (MOTS_INTERDITS.some((mot) => texteComplet.includes(simplifier(mot)) && !titreVoulu.includes(simplifier(mot)))) {
    return false;
  }

  const titreRecherche = simplifier(selection.recherche?.titre ?? selection.titre);
  if (!simplifier(resultat.title).includes(titreRecherche)) return false;

  const artisteRecherche = simplifier(selection.recherche?.artiste ?? selection.artiste);
  return artisteRecherche === '' || simplifier(resultat.artist.name).includes(artisteRecherche);
}

async function trouver(selection: Selection): Promise<ResultatDeezer | null> {
  if (selection.deezerId) {
    return lireMorceauDeezer(selection.deezerId);
  }
  const artiste = selection.recherche?.artiste ?? selection.artiste;
  const titre = selection.recherche?.titre ?? selection.titre;
  const requetes = artiste ? [`artist:"${artiste}" track:"${titre}"`, `${artiste} ${titre}`] : [titre];

  for (const requete of requetes) {
    const candidats = (await chercherSurDeezer(requete)).filter((r) => estAcceptable(r, selection));
    if (candidats.length > 0) {
      return candidats.sort((a, b) => b.rank - a.rank)[0]!;
    }
  }
  return null;
}

async function principal() {
  const catalogue: Morceau[] = [];
  const introuvables: string[] = [];

  for (const selection of SELECTION) {
    const etiquette = `${selection.titre} — ${selection.artiste} (${selection.annee})`;
    const resultat = await trouver(selection);
    if (!resultat) {
      introuvables.push(etiquette);
      console.log(`✗ ${etiquette} : introuvable avec extrait`);
      continue;
    }
    catalogue.push({
      deezerId: resultat.id,
      titre: selection.titre,
      artiste: selection.artiste,
      annee: selection.annee,
      themes: selection.themes,
    });
    console.log(`✓ ${etiquette}\n    → Deezer ${resultat.id} : « ${resultat.title} » par ${resultat.artist.name} [${resultat.album.title}]`);
  }

  mkdirSync(new URL('.', FICHIER_SORTIE), { recursive: true });
  writeFileSync(FICHIER_SORTIE, `${JSON.stringify(catalogue, null, 2)}\n`);
  console.log(`\n${catalogue.length} morceaux écrits dans ${FICHIER_SORTIE.pathname}`);
  if (introuvables.length > 0) {
    console.log(`${introuvables.length} introuvables :\n  - ${introuvables.join('\n  - ')}`);
  }
}

await principal();
