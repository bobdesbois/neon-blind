/**
 * Fabrique la liste des pays (ISO 3166-1) et de leurs régions (premier niveau ISO 3166-2), en français,
 * à partir des listes officielles « iso-codes » installées avec Linux (paquet iso-codes de Fedora/Nobara).
 *
 * Lancer à la racine : `npm run pays`
 * Écrit : packages/shared/src/donnees/pays.json
 */
import { readFileSync, writeFileSync } from 'node:fs';

const DOSSIER_ISO = '/usr/share/iso-codes/json';
const DOSSIER_TRADUCTIONS = '/usr/share/locale/fr/LC_MESSAGES';
const SORTIE = new URL('../../packages/shared/src/donnees/pays.json', import.meta.url);

type PaysIso = { alpha_2: string; name: string; common_name?: string };
type SubdivisionIso = { code: string; name: string; parent?: string };

/** Lit un fichier de traductions .mo (format gettext) : texte anglais → texte français. */
function lireTraductions(fichier: string): Map<string, string> {
  const octets = readFileSync(fichier);
  const magique = octets.readUInt32LE(0);
  const lire = magique === 0x950412de ? octets.readUInt32LE.bind(octets) : octets.readUInt32BE.bind(octets);
  const nombre = lire(8);
  const tableOriginaux = lire(12);
  const tableTraductions = lire(16);
  const traductions = new Map<string, string>();
  for (let i = 0; i < nombre; i++) {
    const texte = (table: number) => {
      const longueur = lire(table + i * 8);
      const position = lire(table + i * 8 + 4);
      return octets.toString('utf8', position, position + longueur);
    };
    const original = texte(tableOriginaux);
    if (original) traductions.set(original, texte(tableTraductions));
  }
  return traductions;
}

const pays = (JSON.parse(readFileSync(`${DOSSIER_ISO}/iso_3166-1.json`, 'utf8')) as { '3166-1': PaysIso[] })['3166-1'];
const subdivisions = (JSON.parse(readFileSync(`${DOSSIER_ISO}/iso_3166-2.json`, 'utf8')) as { '3166-2': SubdivisionIso[] })[
  '3166-2'
];
const nomsPays = lireTraductions(`${DOSSIER_TRADUCTIONS}/iso_3166-1.mo`);
const nomsRegions = lireTraductions(`${DOSSIER_TRADUCTIONS}/iso_3166-2.mo`);
const ordreFrancais = new Intl.Collator('fr', { sensitivity: 'base' });

/** Noms de pays écrits « à l'envers » dans les listes ISO (style index) : version courante. */
const NOMS_PAYS_COURANTS: Record<string, string> = {
  'Åland, Îles': 'Îles Åland',
  'Christmas, Île': 'Île Christmas',
  'Cocos (Keeling), Îles': 'Îles Cocos (Keeling)',
  'Îles Vierges, États-Unis': 'Îles Vierges des États-Unis',
  'Malouines, Îles (Falkland)': 'Îles Malouines (Falkland)',
  'Micronésie, États fédérés de': 'États fédérés de Micronésie',
  'Palestine, État de': 'Palestine',
  'Réunion, Île de la': 'La Réunion',
  'Russie, Fédération de': 'Russie',
  'Salomon, Îles': 'Îles Salomon',
};

/** Régions « à l'envers » (ex. « Flamande, Région ») : on remet le mot de tête devant. */
const MOT_DE_TETE = /^(Îles?|Région|Communauté|Principauté|Comunidad|Respublika|Hlavní město)(?=\s|$)/i; // (pas de \b : il ignore les lettres accentuées)

function remettreALEndroit(nom: string): string {
  const morceaux = nom.split(', ');
  if (morceaux.length !== 2) return nom;
  const [nomPropre, tete] = morceaux as [string, string];
  if (!MOT_DE_TETE.test(tete)) return nom;
  return `${tete.charAt(0).toUpperCase()}${tete.slice(1)} ${nomPropre}`;
}

const resultat = pays
  .map((p) => {
    const nomAnglais = p.common_name ?? p.name;
    const regions = subdivisions
      // Premier niveau seulement (ex. les régions françaises, pas les départements).
      .filter((s) => s.code.startsWith(`${p.alpha_2}-`) && !s.parent)
      .map((s) => ({ code: s.code, nom: remettreALEndroit(nomsRegions.get(s.name) ?? s.name) }))
      .sort((a, b) => ordreFrancais.compare(a.nom, b.nom));
    const nom = nomsPays.get(nomAnglais) ?? nomsPays.get(p.name) ?? nomAnglais;
    return { code: p.alpha_2, nom: NOMS_PAYS_COURANTS[nom] ?? nom, regions };
  })
  .sort((a, b) => ordreFrancais.compare(a.nom, b.nom));

writeFileSync(SORTIE, `${JSON.stringify(resultat)}\n`);
const totalRegions = resultat.reduce((total, p) => total + p.regions.length, 0);
console.log(`${resultat.length} pays et ${totalRegions} régions écrits dans ${SORTIE.pathname}`);
