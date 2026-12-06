import { arrondis, couleurs, espacements } from '@neon-blind/shared';
import { StyleSheet, Text, View } from 'react-native';

import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

type Props = {
  libelle: string;
  valeur: string;
  couleur: string;
};

/** Tuile d'un chiffre clé, bordée de néon (ex. « Titres 7/10 », « Réussite 74 % »). À placer dans une rangée. */
export function TuileChiffre({ libelle, valeur, couleur }: Props) {
  return (
    <View style={[styles.tuile, { borderColor: couleur, boxShadow: lueur(couleur, 10, 0.35) }]}>
      <Text style={[styles.valeur, { color: couleur, textShadowColor: couleur }]} numberOfLines={1} adjustsFontSizeToFit>
        {valeur}
      </Text>
      <Text style={styles.libelle} numberOfLines={1}>
        {libelle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tuile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: espacements.m,
    paddingHorizontal: espacements.xs,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    backgroundColor: couleurs.carte,
  },
  valeur: {
    fontFamily: polices.titre,
    fontSize: 22,
    textShadowRadius: 10,
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
