import { couleurs } from '@neon-blind/shared';
import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, View } from 'react-native';

import { transparence } from '@/src/neon';

type Taille = { largeur: number; hauteur: number };

type Props = {
  children: ReactNode;
};

/**
 * Fond de tous les écrans : violet-noir, avec deux grandes lueurs d'ambiance floues
 * (violette en haut à gauche, rose en bas à droite). Dessiné avec Skia.
 */
export function FondNeon({ children }: Props) {
  // Taille réelle du fond, mesurée à l'affichage : les lueurs sont placées en proportion.
  const [taille, setTaille] = useState<Taille | null>(null);

  const mesurer = (evenement: LayoutChangeEvent) => {
    const { width, height } = evenement.nativeEvent.layout;
    setTaille({ largeur: width, hauteur: height });
  };

  return (
    <View style={styles.fond} onLayout={mesurer}>
      {taille && (
        <Canvas style={styles.plein}>
          <Circle
            cx={taille.largeur * 0.1}
            cy={taille.hauteur * 0.08}
            r={taille.largeur * 0.5}
            color={transparence(couleurs.violet, 0.22)}
          >
            <BlurMask blur={90} style="normal" />
          </Circle>
          <Circle
            cx={taille.largeur * 0.95}
            cy={taille.hauteur * 0.85}
            r={taille.largeur * 0.45}
            color={transparence(couleurs.rose, 0.12)}
          >
            <BlurMask blur={90} style="normal" />
          </Circle>
        </Canvas>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fond: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  // Occupe tout le fond, sans bloquer les appuis sur ce qui est devant.
  plein: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'none' },
});
