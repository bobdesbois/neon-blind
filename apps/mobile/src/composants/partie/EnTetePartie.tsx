import { couleurs, espacements, formaterNombre, textes } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { icones } from '@/src/icones';
import { polices } from '@/src/polices';

type Props = {
  numeroManche: number;
  nombreManches: number;
  nomTheme: string;
  score: number;
  onQuitter: () => void;
};

/** Haut de l'écran de jeu : bouton quitter, « Manche 3 / 10 » + thème, et le score. */
export function EnTetePartie({ numeroManche, nombreManches, nomTheme, score, onQuitter }: Props) {
  return (
    <View style={styles.entete}>
      <Pressable
        onPress={onQuitter}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={textes.partie.quitter.bouton}
        style={styles.quitter}
      >
        <SymbolView name={icones.fermer} tintColor={couleurs.texteDiscret} size={18} />
      </Pressable>

      <View style={styles.milieu}>
        <Text style={styles.manche}>{textes.partie.manche(numeroManche, nombreManches)}</Text>
        <Text style={styles.theme}>{nomTheme}</Text>
      </View>

      <View style={styles.score}>
        <Text style={styles.valeurScore}>{formaterNombre(score)}</Text>
        <Text style={styles.unite}>{textes.partie.points}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
  },
  quitter: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milieu: {
    flex: 1,
  },
  manche: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 14,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  theme: {
    color: couleurs.cyan,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  score: {
    alignItems: 'flex-end',
  },
  valeurScore: {
    color: couleurs.rose,
    fontFamily: polices.titre,
    fontSize: 24,
    fontVariant: ['tabular-nums'],
    textShadowColor: couleurs.rose,
    textShadowRadius: 10,
  },
  unite: {
    color: couleurs.texteDiscret,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
