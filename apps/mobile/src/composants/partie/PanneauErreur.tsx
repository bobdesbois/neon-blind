import { couleurs, espacements, textes } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';

type Props = {
  onReessayer: () => void;
  onAccueil: () => void;
};

/** Partie stoppée parce que les extraits ne se chargent pas (pas de connexion, Deezer injoignable…). */
export function PanneauErreur({ onReessayer, onAccueil }: Props) {
  const t = textes.partie.erreurConnexion;
  return (
    <View style={styles.panneau}>
      <SymbolView name={icones.horsLigne} tintColor={couleurs.rouge} size={56} style={styles.icone} />
      <TitreNeon variante="ecran" style={styles.centre}>
        {t.titre}
      </TitreNeon>
      <Text style={styles.message}>{t.message}</Text>
      <BoutonPrincipal titre={t.reessayer} icone={icones.jouer} onPress={onReessayer} />
      <BoutonSecondaire titre={t.accueil} onPress={onAccueil} />
    </View>
  );
}

const styles = StyleSheet.create({
  panneau: {
    flex: 1,
    justifyContent: 'center',
    gap: espacements.l,
  },
  icone: {
    alignSelf: 'center',
  },
  centre: {
    textAlign: 'center',
  },
  message: {
    color: couleurs.texteDiscret,
    fontSize: 15,
    textAlign: 'center',
  },
});
