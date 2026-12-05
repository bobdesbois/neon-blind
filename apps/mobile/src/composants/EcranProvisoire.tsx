import { couleurs, espacements, textes } from '@neon-blind/shared';
import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FondNeon } from '@/src/composants/FondNeon';
import { HaloNeon, type Point } from '@/src/composants/HaloNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';

type Props = {
  titre: string;
  /** Si fournie, une lueur de cette couleur « respire » derrière le titre, centrée sur lui. */
  couleurHalo?: string;
  /** Contenu affiché sous « Bientôt disponible » (facultatif). */
  children?: ReactNode;
};

/** Écran temporaire : un titre néon et « Bientôt disponible ». Remplacé au fil des étapes. */
export function EcranProvisoire({ titre, couleurHalo, children }: Props) {
  // Centre du titre, connu seulement une fois le titre affiché et mesuré.
  const [centreTitre, setCentreTitre] = useState<Point | null>(null);

  const mesurerTitre = (evenement: LayoutChangeEvent) => {
    const { x, y, width, height } = evenement.nativeEvent.layout;
    setCentreTitre({ x: x + width / 2, y: y + height / 2 });
  };

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['top']}>
        {/* Le halo et le titre sont dans le même conteneur : leurs positions se comparent directement. */}
        <View style={styles.contenu}>
          {couleurHalo && centreTitre && <HaloNeon couleur={couleurHalo} centre={centreTitre} />}
          <TitreNeon style={styles.titre} onLayout={mesurerTitre}>
            {titre}
          </TitreNeon>
          <Text style={styles.sousTitre}>{textes.commun.bientot}</Text>
          {children}
        </View>
      </SafeAreaView>
    </FondNeon>
  );
}

const styles = StyleSheet.create({
  zoneSure: {
    flex: 1,
  },
  // Pas de marge intérieure ici : le halo et le titre partagent ainsi exactement le même repère.
  contenu: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.m,
  },
  titre: {
    paddingHorizontal: espacements.xl,
    textAlign: 'center',
  },
  sousTitre: {
    color: couleurs.texteDiscret,
    fontSize: 16,
    paddingHorizontal: espacements.xl,
  },
});
