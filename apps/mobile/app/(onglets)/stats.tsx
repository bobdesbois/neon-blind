import { couleurs, textes } from '@neon-blind/shared';

import { EcranProvisoire } from '@/src/composants/EcranProvisoire';

/** Mes stats : provisoire (étape 2). */
export default function EcranStats() {
  return <EcranProvisoire titre={textes.stats.titre} couleurHalo={couleurs.violet} />;
}
