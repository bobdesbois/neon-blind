import { couleurs, espacements, textes } from '@neon-blind/shared';
import { useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HaloNeon, type Point } from '@/src/composants/HaloNeon';
import { polices } from '@/src/polices';

type Props = {
  titre: string;
  /** Si fournie, une lueur de cette couleur « respire » derrière le titre, centrée sur lui. */
  couleurHalo?: string;
};

/** Écran temporaire : un titre néon et « Bientôt disponible ». Remplacé au fil des étapes. */
export function EcranProvisoire({ titre, couleurHalo }: Props) {
  // Centre du titre, connu seulement une fois le titre affiché et mesuré.
  const [centreTitre, setCentreTitre] = useState<Point | null>(null);

  const mesurerTitre = (evenement: LayoutChangeEvent) => {
    const { x, y, width, height } = evenement.nativeEvent.layout;
    setCentreTitre({ x: x + width / 2, y: y + height / 2 });
  };

  return (
    <SafeAreaView style={styles.ecran} edges={['top']}>
      {/* Le halo et le titre sont dans le même conteneur : leurs positions se comparent directement. */}
      <View style={styles.contenu}>
        {couleurHalo && centreTitre && <HaloNeon couleur={couleurHalo} centre={centreTitre} />}
        <Text style={styles.titre} onLayout={mesurerTitre}>
          {titre}
        </Text>
        <Text style={styles.sousTitre}>{textes.commun.bientot}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  // Pas de marge intérieure ici : le halo et le titre partagent ainsi exactement le même repère.
  contenu: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.m,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 34,
    letterSpacing: 2,
    paddingHorizontal: espacements.xl,
    textAlign: 'center',
    textTransform: 'uppercase',
    textShadowColor: couleurs.rose,
    textShadowRadius: 16,
  },
  sousTitre: {
    color: couleurs.texteDiscret,
    fontSize: 16,
    paddingHorizontal: espacements.xl,
  },
});
