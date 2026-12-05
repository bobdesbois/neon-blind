import { couleurs, textes } from '@neon-blind/shared';
import type { CSSProperties } from 'react';

/** Nombre de barres de l'onde sonore animée. */
const NOMBRE_BARRES = 32;

/**
 * Couleurs du code commun transmises au CSS sous forme de variables (--rose, --cyan…),
 * pour que le téléphone et la TV utilisent exactement les mêmes.
 */
const variablesCouleurs = Object.fromEntries(
  Object.entries(couleurs).map(([nom, valeur]) => [`--${nom}`, valeur]),
) as CSSProperties;

/** Écran TV, pour l'instant en attente d'une partie (le Cast arrive à l'étape 5). */
export function App() {
  return (
    <div className="ecran" style={variablesCouleurs}>
      <main className="scene">
        <div className="halo halo-violet" />
        <div className="halo halo-rose" />

        <h1 className="titre">{textes.nomApp}</h1>

        <div className="onde" aria-hidden="true">
          {Array.from({ length: NOMBRE_BARRES }, (_, i) => (
            <span
              key={i}
              className="barre"
              // Chaque barre démarre un peu après sa voisine : effet de vague.
              style={{ animationDelay: `${(i * 0.09) % 1.2}s` }}
            />
          ))}
        </div>

        <p className="attente">
          {textes.tv.enAttente}
          <span className="points" aria-hidden="true">
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
        <p className="consigne">{textes.tv.consigne}</p>
      </main>
    </div>
  );
}
