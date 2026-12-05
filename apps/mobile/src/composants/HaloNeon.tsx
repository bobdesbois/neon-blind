import { BlurMask, Canvas, Circle } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import {
  Easing,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

/** Position en pixels, mesurée depuis le coin haut gauche du conteneur. */
export type Point = { x: number; y: number };

type Props = {
  couleur: string;
  /** Centre de la lueur, dans le même conteneur que le halo (ex. le centre d'un titre mesuré). */
  centre: Point;
};

/**
 * Halo lumineux flou qui « respire », dessiné derrière le contenu.
 * Il occupe tout son conteneur : le placer dans le même conteneur que l'élément qu'il entoure.
 * Dessiné avec Skia, animé avec Reanimated.
 */
export function HaloNeon({ couleur, centre }: Props) {
  const { width } = useWindowDimensions();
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
      <Circle cx={centre.x} cy={centre.y} r={width * 0.35} color={couleur} opacity={opacite}>
        <BlurMask blur={60} style="normal" />
      </Circle>
    </Canvas>
  );
}

const styles = StyleSheet.create({
  // Occupe tout le conteneur, sans bloquer les appuis sur ce qui est devant.
  plein: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'none' },
});
