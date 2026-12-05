import { arrondis, couleurs, espacements } from '@neon-blind/shared';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { lueur } from '@/src/neon';

type Props = ViewProps & {
  /** Carte « allumée » : bordure colorée et lueur autour (ex. thème choisi). */
  allumee?: boolean;
  /** Couleur de la bordure et de la lueur quand la carte est allumée. */
  couleur?: string;
};

/** Carte sombre à bordure fine, qui s'illumine quand elle est allumée. */
export function CarteNeon({ allumee = false, couleur = couleurs.violet, style, ...autres }: Props) {
  return (
    <View
      style={[styles.carte, allumee && { borderColor: couleur, boxShadow: lueur(couleur) }, style]}
      {...autres}
    />
  );
}

const styles = StyleSheet.create({
  carte: {
    backgroundColor: couleurs.carte,
    borderColor: couleurs.bordure,
    borderWidth: 1,
    borderRadius: arrondis.moyen,
    padding: espacements.l,
  },
});
