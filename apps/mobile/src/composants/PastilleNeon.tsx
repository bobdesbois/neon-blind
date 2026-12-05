import { arrondis, couleurs, espacements } from '@neon-blind/shared';
import { Pressable, type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useAppuiAnime } from '@/src/animations/useAppuiAnime';
import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

type Props = {
  libelle: string;
  /** Pastille choisie : bordure rose lumineuse. */
  choisie: boolean;
  /** Pastille grisée, impossible à choisir. */
  desactivee?: boolean;
  onPress: () => void;
  /** Mise en page de la pastille (ex. largeur partagée avec ses voisines). */
  style?: StyleProp<ViewStyle>;
};

/** Petite pastille arrondie à choisir (ex. une décennie). */
export function PastilleNeon({ libelle, choisie, desactivee = false, onPress, style }: Props) {
  const { styleAnime, auDebutAppui, aLaFinAppui } = useAppuiAnime(0.92);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={auDebutAppui}
      onPressOut={aLaFinAppui}
      accessibilityRole="button"
      disabled={desactivee}
      accessibilityState={{ selected: choisie, disabled: desactivee }}
      style={style}
    >
      <Animated.View
        style={[styles.pastille, choisie && styles.pastilleChoisie, desactivee && styles.desactivee, styleAnime]}
      >
        <Text style={[styles.libelle, choisie && styles.libelleChoisi]}>{libelle}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pastille: {
    paddingVertical: espacements.s,
    paddingHorizontal: espacements.l,
    borderRadius: arrondis.pilule,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
  },
  pastilleChoisie: {
    borderColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 10, 0.7),
  },
  desactivee: {
    opacity: 0.35,
  },
  libelle: {
    textAlign: 'center',
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 13,
    letterSpacing: 1,
  },
  libelleChoisi: {
    color: couleurs.texte,
  },
});
