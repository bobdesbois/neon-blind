import { couleurs, textes } from '@neon-blind/shared';

import { EcranProvisoire } from '@/src/composants/EcranProvisoire';
import { HaloNeon } from '@/src/composants/HaloNeon';

/** Accueil : provisoire. Choix du thème et « Partie express » arrivent à l'étape 0.5. */
export default function EcranAccueil() {
  return <EcranProvisoire titre={textes.nomApp} arrierePlan={<HaloNeon couleur={couleurs.violet} />} />;
}
