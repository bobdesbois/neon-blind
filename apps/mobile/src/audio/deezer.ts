/**
 * Récupération des extraits Deezer (30 s) et des pochettes d'album.
 * Règle n° 4 : on ne stocke jamais l'audio, et l'adresse d'un extrait expire.
 * On la redemande donc à Deezer, à partir de l'identifiant du morceau, juste avant de jouer.
 * La même réponse de Deezer donne la pochette de l'album : on la récupère au passage.
 * (Sur téléphone, pas de souci de CORS : l'app appelle l'API Deezer directement.)
 */

const API_DEEZER = 'https://api.deezer.com';
const DELAI_MAX_MS = 8000;

/** Erreur quand un extrait est indisponible (morceau retiré, pas d'extrait, réseau…). */
export class ExtraitIndisponible extends Error {
  constructor(
    readonly deezerId: number,
    raison: string,
  ) {
    super(`Extrait ${deezerId} indisponible : ${raison}`);
    this.name = 'ExtraitIndisponible';
  }
}

type ReponseMorceau = {
  readable?: boolean;
  preview?: string;
  /** Pochette 500 × 500 px. */
  album?: { cover_big?: string };
  error?: { message?: string };
};

export type InfosExtrait = {
  /** Adresse (temporaire) de l'extrait de 30 s. */
  url: string;
  /** Adresse de la pochette de l'album (null si Deezer n'en a pas). */
  pochette: string | null;
};

/** Demande à Deezer l'extrait de 30 s d'un morceau et la pochette de son album. */
export async function recupererExtrait(deezerId: number): Promise<InfosExtrait> {
  let reponse: Response;
  try {
    reponse = await fetch(`${API_DEEZER}/track/${deezerId}`, {
      signal: AbortSignal.timeout(DELAI_MAX_MS),
    });
  } catch {
    throw new ExtraitIndisponible(deezerId, 'pas de réponse de Deezer (réseau ?)');
  }
  if (!reponse.ok) {
    throw new ExtraitIndisponible(deezerId, `Deezer a répondu ${reponse.status}`);
  }

  const morceau = (await reponse.json()) as ReponseMorceau;
  if (morceau.error) {
    throw new ExtraitIndisponible(deezerId, morceau.error.message ?? 'erreur Deezer');
  }
  if (!morceau.readable || !morceau.preview) {
    throw new ExtraitIndisponible(deezerId, 'pas d’extrait disponible');
  }
  return { url: morceau.preview, pochette: morceau.album?.cover_big ?? null };
}

/** Pochette de l'album d'un morceau (révélation en ligne). Null si Deezer n'en a pas ou ne répond pas. */
export async function recupererPochette(deezerId: number): Promise<string | null> {
  try {
    const reponse = await fetch(`${API_DEEZER}/track/${deezerId}`, { signal: AbortSignal.timeout(DELAI_MAX_MS) });
    const morceau = (await reponse.json()) as ReponseMorceau;
    return morceau.album?.cover_big ?? null;
  } catch {
    return null;
  }
}
