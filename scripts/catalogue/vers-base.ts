/**
 * Envoi du catalogue dans la base Supabase (étape 3.1).
 * Usage (à la racine du projet) : npm run catalogue:base
 *
 * Lit le catalogue de packages/shared (catalogue-test.json + liste des thèmes) et écrit une
 * NOUVELLE migration dans supabase/migrations/. Elle ajoute ou met à jour chaque morceau,
 * et désactive ceux qui ne sont plus dans la liste (sans les effacer).
 * Ensuite : npx supabase db push --remote --dry-run, puis npx supabase db push --remote.
 * Rien n'est envoyé à la base par ce script lui-même.
 */

import { readFileSync, writeFileSync } from 'node:fs';

import type { Morceau } from '../../packages/shared/src/catalogue.ts';
import { THEMES, THEMES_ATTRIBUABLES } from '../../packages/shared/src/themes-musicaux.ts';

const FICHIER_CATALOGUE = new URL('../../packages/shared/src/donnees/catalogue-test.json', import.meta.url);
const DOSSIER_MIGRATIONS = new URL('../../supabase/migrations/', import.meta.url);

/** Texte SQL entre apostrophes (une apostrophe s'écrit en double). */
function texteSql(valeur: string | null | undefined): string {
  return valeur == null ? 'null' : `'${valeur.replaceAll("'", "''")}'`;
}

function tableauSql(valeurs: readonly string[]): string {
  return `array[${valeurs.map(texteSql).join(', ')}]::text[]`;
}

/** Horodatage du nom de fichier, au même format que `supabase migration new` (UTC). */
function horodatage(date: Date): string {
  return date.toISOString().replace(/\D/g, '').slice(0, 14);
}

const catalogue = JSON.parse(readFileSync(FICHIER_CATALOGUE, 'utf8')) as Morceau[];

const ids = new Set<number>();
for (const morceau of catalogue) {
  if (!Number.isInteger(morceau.deezerId) || morceau.deezerId <= 0) {
    throw new Error(`Identifiant Deezer invalide : ${morceau.titre}`);
  }
  if (ids.has(morceau.deezerId)) throw new Error(`Morceau en double : ${morceau.deezerId} (${morceau.titre})`);
  ids.add(morceau.deezerId);
  const inconnu = morceau.themes.find((t) => !THEMES_ATTRIBUABLES.includes(t));
  if (inconnu) throw new Error(`Thème inconnu « ${inconnu} » : ${morceau.titre}`);
}

const lignes = catalogue.map(
  (m) =>
    `  (${m.deezerId}, ${texteSql(m.titre)}, ${texteSql(m.artiste)}, ${m.annee ?? 'null'}, ` +
    `${tableauSql(m.themes)}, ${texteSql(m.youtubeId)})`,
);

const sql = `-- Données du catalogue, générées par \`npm run catalogue:base\` (scripts/catalogue/vers-base.ts).
-- Ne pas modifier à la main : relancer le script après avoir changé le catalogue.
-- ${catalogue.length} morceaux, ${THEMES.length} thèmes.

-- Thèmes connus (THEMES de packages/shared).
insert into public.catalogue_themes (id) values
${THEMES.map((t) => `  (${texteSql(t)})`).join(',\n')}
on conflict (id) do nothing;

delete from public.catalogue_themes
where id <> all (${tableauSql(THEMES)});

-- Morceaux : ajoutés, ou mis à jour s'ils existent déjà.
insert into public.tracks (deezer_id, titre, artiste, annee, themes, youtube_id) values
${lignes.join(',\n')}
on conflict (deezer_id) do update set
  titre = excluded.titre,
  artiste = excluded.artiste,
  annee = excluded.annee,
  themes = excluded.themes,
  youtube_id = excluded.youtube_id,
  actif = true
where (tracks.titre, tracks.artiste, tracks.annee, tracks.themes, tracks.youtube_id, tracks.actif)
  is distinct from (excluded.titre, excluded.artiste, excluded.annee, excluded.themes, excluded.youtube_id, true);

-- Morceaux retirés de la liste : désactivés (jamais effacés).
update public.tracks
set actif = false
where actif and deezer_id <> all (array[${[...ids].join(', ')}]::bigint[]);
`;

const fichier = new URL(`${horodatage(new Date())}_catalogue_donnees.sql`, DOSSIER_MIGRATIONS);
writeFileSync(fichier, sql);
console.log(`Migration écrite : supabase/migrations/${fichier.pathname.split('/').pop()}`);
console.log(`${catalogue.length} morceaux, ${THEMES.length} thèmes.`);
