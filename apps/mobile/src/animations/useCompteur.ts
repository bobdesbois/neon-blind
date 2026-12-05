import { useEffect, useState } from 'react';

/**
 * Fait défiler un nombre de 0 jusqu'à `cible` (ex. le score final qui « monte »),
 * vite au début puis en ralentissant.
 */
export function useCompteur(cible: number, dureeMs = 1200): number {
  const [valeur, setValeur] = useState(0);

  useEffect(() => {
    const debut = Date.now();
    let image = 0;
    const avancer = () => {
      const progression = Math.min(1, (Date.now() - debut) / dureeMs);
      const ralenti = 1 - (1 - progression) ** 3;
      setValeur(Math.round(cible * ralenti));
      if (progression < 1) image = requestAnimationFrame(avancer);
    };
    image = requestAnimationFrame(avancer);
    return () => cancelAnimationFrame(image);
  }, [cible, dureeMs]);

  return valeur;
}
