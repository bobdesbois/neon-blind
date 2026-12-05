import { MIN_ARTISTES_THEME, MIN_MORCEAUX_THEME, NOMBRE_CHOIX } from './regles';
import { DECENNIES, type Decennie, type ThemeAttribue, type ThemeId } from './themes-musicaux';

/**
 * Un morceau du catalogue. Même forme que la future table `tracks` de Supabase.
 * L'audio n'est jamais stocké : l'extrait est redemandé à Deezer via `deezerId` au moment de jouer.
 */
export type Morceau = {
  deezerId: number;
  titre: string;
  artiste: string;
  /** Année de sortie originale (null si inconnue). Sert aux thèmes décennies. */
  annee: number | null;
  /**
   * Thèmes attribués à la main : « films », « dessins-animes », styles (« style-rock »…).
   * Inutile d'y mettre « tous-styles » ni la décennie : ils sont déduits automatiquement.
   */
  themes: ThemeAttribue[];
  /** Identifiant du clip YouTube, montré à la révélation (plus tard). */
  youtubeId?: string | null;
};

/** Met un texte sous une forme comparable (« Eye of the Tiger » = « eye of the tiger »). */
export function normaliser(texte: string): string {
  return texte.trim().toLocaleLowerCase('fr');
}

/** Décennie d'une année (1987 → 1980), ou null si elle ne fait pas partie des thèmes. */
export function decennieDe(annee: number): Decennie | null {
  const decennie = Math.floor(annee / 10) * 10;
  return DECENNIES.find((d) => d === decennie) ?? null;
}

/** Le morceau fait-il partie de ce thème ? */
export function appartientAuTheme(morceau: Morceau, theme: ThemeId): boolean {
  if (theme === 'tous-styles') {
    return true;
  }
  if (theme.startsWith('decennie-')) {
    const decennie = morceau.annee === null ? null : decennieDe(morceau.annee);
    return decennie !== null && theme === `decennie-${decennie}`;
  }
  return morceau.themes.some((t) => t === theme);
}

/** Tous les morceaux d'un thème. */
export function morceauxDuTheme(catalogue: readonly Morceau[], theme: ThemeId): Morceau[] {
  return catalogue.filter((morceau) => appartientAuTheme(morceau, theme));
}

/** Supprime les doublons d'une liste de textes (sans tenir compte des majuscules), en gardant le premier. */
export function sansDoublons(textes: readonly string[]): string[] {
  const vus = new Set<string>();
  return textes.filter((texte) => {
    const cle = normaliser(texte);
    if (vus.has(cle)) return false;
    vus.add(cle);
    return true;
  });
}

/** Nombre maximal de manches dans un thème : un morceau différent par manche. */
export function manchesMax(catalogue: readonly Morceau[], theme: ThemeId): number {
  return morceauxDuTheme(catalogue, theme).length;
}

/** Un thème est jouable s'il a assez de morceaux, d'artistes et de titres différents. */
export function themeJouable(catalogue: readonly Morceau[], theme: ThemeId): boolean {
  const morceaux = morceauxDuTheme(catalogue, theme);
  return (
    morceaux.length >= MIN_MORCEAUX_THEME &&
    sansDoublons(morceaux.map((m) => m.artiste)).length >= MIN_ARTISTES_THEME &&
    sansDoublons(morceaux.map((m) => m.titre)).length >= NOMBRE_CHOIX
  );
}
