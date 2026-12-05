import { couleurs, espacements, textes, type ThemePrincipal } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useAppuiAnime } from '@/src/animations/useAppuiAnime';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { iconesThemes } from '@/src/icones';
import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

type Props = {
  theme: ThemePrincipal;
  /** Thème actuellement choisi : la carte s'allume en rose. */
  choisi: boolean;
  /** Thème sans assez de morceaux : carte grisée, impossible à choisir. */
  desactivee?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Carte d'un thème principal sur l'accueil : icône, nom et petite description. */
export function CarteTheme({ theme, choisi, desactivee = false, onPress, style }: Props) {
  const { styleAnime, auDebutAppui, aLaFinAppui } = useAppuiAnime();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={auDebutAppui}
      onPressOut={aLaFinAppui}
      accessibilityRole="button"
      disabled={desactivee}
      accessibilityState={{ selected: choisi, disabled: desactivee }}
      style={style}
    >
      <Animated.View style={[styles.remplir, desactivee && styles.desactivee, styleAnime]}>
        <CarteNeon allumee={choisi} couleur={couleurs.rose} style={[styles.remplir, styles.carte]}>
          <View style={styles.entete}>
            <SymbolView
              name={iconesThemes[theme]}
              tintColor={choisi ? couleurs.rose : couleurs.violet}
              size={26}
            />
            {choisi && <View style={styles.voyant} />}
          </View>
          <Text style={styles.nom}>{textes.themes[theme]}</Text>
          <Text style={styles.detail}>{textes.themesDetail[theme]}</Text>
        </CarteNeon>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  remplir: {
    flex: 1,
  },
  desactivee: {
    opacity: 0.35,
  },
  carte: {
    gap: espacements.s,
    minHeight: 112,
  },
  entete: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: espacements.xs,
  },
  // Petit voyant lumineux en haut à droite de la carte choisie.
  voyant: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 8, 1),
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
});
