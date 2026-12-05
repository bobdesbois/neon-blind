import { couleurs, espacements } from '@neon-blind/shared';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { lueur } from '@/src/neon';

const NOMBRE_BARRES = 24;
const HAUTEUR = 44;
/** Dégradé violet → rose → cyan d'un bout à l'autre de l'onde. */
const TEINTES = [couleurs.violet, couleurs.rose, couleurs.cyan];

type Props = {
  /** Vrai pendant que la musique joue : les barres dansent. */
  actif: boolean;
};

/** Onde sonore animée : des barres néon qui montent et descendent pendant l'écoute. */
export function OndeSonore({ actif }: Props) {
  return (
    <View style={styles.onde} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: NOMBRE_BARRES }, (_, i) => (
        <Barre key={i} index={i} actif={actif} />
      ))}
    </View>
  );
}

function Barre({ index, actif }: { index: number; actif: boolean }) {
  const hauteur = useSharedValue(0.15);
  const couleur = TEINTES[Math.floor((index / NOMBRE_BARRES) * TEINTES.length)] ?? couleurs.violet;

  useEffect(() => {
    cancelAnimation(hauteur);
    if (!actif) {
      hauteur.value = withTiming(0.15, { duration: 300 });
      return;
    }
    // Chaque barre a son propre rythme (calculé à partir de sa position) : effet plus naturel.
    const montee = 220 + ((index * 53) % 180);
    const descente = 260 + ((index * 97) % 200);
    const sommet = 0.45 + ((index * 37) % 55) / 100;
    hauteur.value = withDelay(
      (index * 35) % 300,
      withRepeat(
        withSequence(
          withTiming(sommet, { duration: montee, easing: Easing.out(Easing.quad) }),
          withTiming(0.2, { duration: descente, easing: Easing.in(Easing.quad) }),
        ),
        -1,
      ),
    );
  }, [actif, index, hauteur]);

  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: hauteur.value }] }));

  return <Animated.View style={[styles.barre, { backgroundColor: couleur, boxShadow: lueur(couleur, 6, 0.8) }, style]} />;
}

const styles = StyleSheet.create({
  onde: {
    height: HAUTEUR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.xs,
  },
  barre: {
    width: 4,
    height: HAUTEUR,
    borderRadius: 2,
  },
});
