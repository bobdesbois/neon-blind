import { couleurs, DECENNIES, espacements, textes, type ThemeId } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { CarteNeon } from '@/src/composants/CarteNeon';
import { PastilleNeon } from '@/src/composants/PastilleNeon';
import { icones } from '@/src/icones';
import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

type Props = {
  /** Thème actuellement choisi : si c'est une décennie, la carte et sa pastille s'allument. */
  themeChoisi: ThemeId;
  onChoisir: (theme: ThemeId) => void;
  style?: StyleProp<ViewStyle>;
};

/** Carte large (2 colonnes) qui regroupe les décennies sous forme de pastilles. */
export function CarteDecennies({ themeChoisi, onChoisir, style }: Props) {
  const allumee = themeChoisi.startsWith('decennie-');

  return (
    <CarteNeon allumee={allumee} couleur={couleurs.rose} style={[styles.carte, style]}>
      <View style={styles.entete}>
        <SymbolView
          name={icones.decennies}
          tintColor={allumee ? couleurs.rose : couleurs.violet}
          size={26}
        />
        <View style={styles.textes}>
          <Text style={styles.nom}>{textes.accueil.decennies}</Text>
          <Text style={styles.detail}>{textes.accueil.decenniesDetail}</Text>
        </View>
        {allumee && <View style={styles.voyant} />}
      </View>

      <View style={styles.pastilles}>
        {DECENNIES.map((annee) => {
          const theme = `decennie-${annee}` as const;
          return (
            <PastilleNeon
              key={theme}
              libelle={textes.themes[theme]}
              choisie={theme === themeChoisi}
              onPress={() => onChoisir(theme)}
            />
          );
        })}
      </View>
    </CarteNeon>
  );
}

const styles = StyleSheet.create({
  carte: {
    gap: espacements.m,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
  },
  textes: {
    flex: 1,
    gap: 2,
  },
  // Même voyant que sur les cartes de thème.
  voyant: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 8, 1),
    alignSelf: 'flex-start',
  },
  nom: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 15,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  detail: {
    color: couleurs.texteDiscret,
    fontSize: 12,
  },
  // Les pastilles passent à la ligne si elles ne tiennent pas sur une seule.
  pastilles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacements.s,
  },
});
