import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import {
  Easing,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  couleur: string;
};

/**
 * Halo lumineux flou qui « respire » derrière le contenu.
 * Dessiné avec Skia, animé avec Reanimated : sert aussi à vérifier que les deux marchent.
 */
export function HaloNeon({ couleur }: Props) {
  const { width, height } = useWindowDimensions();
  const opacite = useSharedValue(0.2);

  useEffect(() => {
    // Va de 0,2 à 0,45 en 2,5 s, puis revient, indéfiniment.
    opacite.value = withRepeat(
      withTiming(0.45, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [opacite]);

  return (
    <Canvas style={styles.plein}>
      <Circle cx={width / 2} cy={height * 0.4} r={width * 0.35} color={couleur} opacity={opacite}>
        <BlurMask blur={60} style="normal" />
      </Circle>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  // Occupe tout l'écran, sans bloquer les appuis sur ce qui est devant.
  plein: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'none' },
});
