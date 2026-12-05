import { couleurs, textes } from '@neon-blind/shared';

import { EcranProvisoire } from '@/src/composants/EcranProvisoire';

/** Salons en ligne : provisoire (étape 3). */
export default function EcranEnLigne() {
  return <EcranProvisoire titre={textes.enLigne.titre} couleurHalo={couleurs.cyan} />;
}
