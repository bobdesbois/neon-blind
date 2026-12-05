import { couleurs, textes } from '@neon-blind/shared';

import { EcranProvisoire } from '@/src/composants/EcranProvisoire';

/** Accueil : provisoire. Choix du thème et « Partie express » arrivent à l'étape 0.5. */
export default function EcranAccueil() {
  return <EcranProvisoire titre={textes.nomApp} couleurHalo={couleurs.violet} />;
}
