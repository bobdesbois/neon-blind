import { couleurs } from '@neon-blind/shared';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { polices } from '@/src/polices';

/**
 * - surtitre : petit texte cyan au-dessus d'un titre (ex. « NÉON BLIND »)
 * - ecran : grand titre d'écran, avec halo lumineux autour des lettres
 * - section : titre de rubrique (ex. « CHOISIS TON THÈME »)
 */
type Variante = 'surtitre' | 'ecran' | 'section';

type Props = TextProps & {
  variante?: Variante;
  /** Couleur du halo autour des lettres (titre d'écran uniquement). */
  couleurLueur?: string;
};

/** Titre en capitales, police Oxanium. */
export function TitreNeon({
  variante = 'ecran',
  couleurLueur = couleurs.rose,
  style,
  ...autres
}: Props) {
  return (
    <Text
      accessibilityRole="header"
      style={[styles[variante], variante === 'ecran' && { textShadowColor: couleurLueur }, style]}
      {...autres}
    />
  );
}

const styles = StyleSheet.create({
  surtitre: {
    color: couleurs.cyan,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  ecran: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 32,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textShadowRadius: 14,
  },
  section: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 13,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
