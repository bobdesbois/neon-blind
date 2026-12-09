import { arrondis, couleurs, espacements } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useAppuiAnime } from '@/src/animations/useAppuiAnime';
import type { NomIcone } from '@/src/icones';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';

type PropsBouton = {
  titre: string;
  icone?: NomIcone;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  /** Bouton grisé, qui ne réagit pas (ex. rien à enregistrer). */
  desactive?: boolean;
};

type PropsBoutonPrincipal = PropsBouton & {
  /** Ligne de détail sous le titre (ex. « 10 extraits · Films · 15 s »). */
  detail?: string;
};

/** Gros bouton rose lumineux en forme de pilule, pour l'action principale d'un écran. */
export function BoutonPrincipal({ titre, detail, icone, onPress, style, desactive = false }: PropsBoutonPrincipal) {
  const { styleAnime, auDebutAppui, aLaFinAppui } = useAppuiAnime(0.97);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={auDebutAppui}
      onPressOut={aLaFinAppui}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${titre}, ${detail}` : titre}
      accessibilityState={{ disabled: desactive }}
      style={style}
    >
      <Animated.View style={[styles.principal, desactive && styles.desactive, styleAnime]}>
        <View style={styles.textesPrincipal}>
          <Text style={styles.titrePrincipal}>{titre}</Text>
          {detail && <Text style={styles.detailPrincipal}>{detail}</Text>}
        </View>
        {icone && (
          <View style={styles.rondIcone}>
            <SymbolView name={icone} tintColor={couleurs.texte} size={20} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** Petit bouton discret, à bordure fine (ex. Solo / Local / En ligne). */
export function BoutonSecondaire({ titre, icone, onPress, style, desactive = false }: PropsBouton) {
  const { styleAnime, auDebutAppui, aLaFinAppui } = useAppuiAnime(0.94);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={auDebutAppui}
      onPressOut={aLaFinAppui}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityLabel={titre}
      accessibilityState={{ disabled: desactive }}
      style={style}
    >
      <Animated.View style={[styles.secondaire, desactive && styles.desactive, styleAnime]}>
        {icone && <SymbolView name={icone} tintColor={couleurs.texteDiscret} size={16} />}
        <Text style={styles.titreSecondaire}>{titre}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  principal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
    paddingVertical: espacements.l,
    paddingLeft: espacements.xl,
    paddingRight: espacements.m,
    borderRadius: arrondis.pilule,
    borderWidth: 2,
    borderColor: couleurs.rose,
    backgroundColor: transparence(couleurs.rose, 0.12),
    boxShadow: lueur(couleurs.rose, 22, 0.8),
  },
  desactive: {
    opacity: 0.4,
    boxShadow: 'none',
  },
  textesPrincipal: {
    flex: 1,
    gap: espacements.xs,
  },
  titrePrincipal: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 22,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textShadowColor: couleurs.rose,
    textShadowRadius: 12,
  },
  detailPrincipal: {
    color: transparence(couleurs.texte, 0.75),
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  rondIcone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 12, 0.9),
  },
  secondaire: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.s,
    paddingVertical: espacements.m,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
  },
  titreSecondaire: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
