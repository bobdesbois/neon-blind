import { couleurs, espacements, textes, type ThemeId } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { CarteNeon } from '@/src/composants/CarteNeon';
import { PastilleNeon } from '@/src/composants/PastilleNeon';
import type { NomIcone } from '@/src/icones';
import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

type Props = {
  titre: string;
  detail: string;
  icone: NomIcone;
  /** Thèmes du groupe, affichés en pastilles (ex. les décennies, les styles). */
  themes: readonly ThemeId[];
  /** Thème actuellement choisi : s'il fait partie du groupe, la carte et sa pastille s'allument. */
  themeChoisi: ThemeId;
  /** Thèmes qui ont assez de morceaux pour une partie : les autres pastilles sont grisées. */
  themesJouables: ReadonlySet<ThemeId>;
  onChoisir: (theme: ThemeId) => void;
  style?: StyleProp<ViewStyle>;
};

/** Carte large (2 colonnes) qui regroupe plusieurs thèmes sous forme de pastilles (Décennies, Styles). */
export function CarteGroupeThemes({
  titre,
  detail,
  icone,
  themes,
  themeChoisi,
  themesJouables,
  onChoisir,
  style,
}: Props) {
  const allumee = themes.includes(themeChoisi);

  return (
    <CarteNeon allumee={allumee} couleur={couleurs.rose} style={[styles.carte, style]}>
      <View style={styles.entete}>
        <SymbolView name={icone} tintColor={allumee ? couleurs.rose : couleurs.violet} size={26} />
        <View style={styles.textes}>
          <Text style={styles.nom}>{titre}</Text>
          <Text style={styles.detail}>{detail}</Text>
        </View>
        {allumee && <View style={styles.voyant} />}
      </View>

      <View style={styles.pastilles}>
        {themes.map((theme) => (
          <PastilleNeon
            key={theme}
            libelle={textes.themesCourts[theme] ?? textes.themes[theme]}
            choisie={theme === themeChoisi}
            desactivee={!themesJouables.has(theme)}
            onPress={() => onChoisir(theme)}
          />
        ))}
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
