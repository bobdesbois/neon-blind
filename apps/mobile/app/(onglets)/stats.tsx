import { couleurs, textes } from '@neon-blind/shared';

import { EcranProvisoire } from '@/src/composants/EcranProvisoire';
import { VoyantConnexion } from '@/src/composants/VoyantConnexion';

/** Mes stats : provisoire (l'écran complet arrive à l'étape 2.4). En attendant, l'état du compte. */
export default function EcranStats() {
  return (
    <EcranProvisoire titre={textes.stats.titre} couleurHalo={couleurs.violet}>
      <VoyantConnexion />
    </EcranProvisoire>
  );
}
