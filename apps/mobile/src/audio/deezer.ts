/**
 * Récupération des extraits Deezer (30 s).
 * Règle n° 4 : on ne stocke jamais l'audio, et l'adresse d'un extrait expire.
 * On la redemande donc à Deezer, à partir de l'identifiant du morceau, juste avant de jouer.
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
  error?: { message?: string };
};

/** Demande à Deezer l'adresse (temporaire) de l'extrait de 30 s d'un morceau. */
export async function recupererUrlExtrait(deezerId: number): Promise<string> {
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
  return morceau.preview;
}
