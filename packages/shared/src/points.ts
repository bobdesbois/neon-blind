import { POINTS } from './regles';

type Bareme = { base: number; bonusRapidite: number };

function pointsAvecRapidite(bareme: Bareme, tempsRestantMs: number, dureeMs: number): number {
  const ratio = dureeMs > 0 ? Math.min(1, Math.max(0, tempsRestantMs / dureeMs)) : 0;
  return Math.round(bareme.base + bareme.bonusRapidite * ratio);
}

/** Points d'un titre juste : 500 + 500 × (temps restant / durée), arrondis. */
export function pointsTitre(tempsRestantMs: number, dureeMs: number): number {
  return pointsAvecRapidite(POINTS.titre, tempsRestantMs, dureeMs);
}

/** Points d'un artiste juste : 250 + 250 × (temps restant / durée), arrondis. */
export function pointsArtiste(tempsRestantMs: number, dureeMs: number): number {
  return pointsAvecRapidite(POINTS.artiste, tempsRestantMs, dureeMs);
}
