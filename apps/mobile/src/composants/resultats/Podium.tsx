import { arrondis, couleurs, espacements, formaterNombre } from '@neon-blind/shared';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AvatarNeon } from '@/src/composants/AvatarNeon';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';
import type { LigneClassement } from '@/src/supabase/partieEnLigne';

/** Hauteur de la marche et couleur néon de chaque place (1re, 2e, 3e). */
const MARCHES = [
  { hauteur: 96, couleur: couleurs.rose, avatar: 64 },
  { hauteur: 68, couleur: couleurs.cyan, avatar: 52 },
  { hauteur: 48, couleur: couleurs.violet, avatar: 52 },
] as const;

type Props = {
  /** Classement final, dans l'ordre (seuls les 3 premiers montent sur le podium). */
  classement: readonly LigneClassement[];
  /** Mon identifiant : ma place est mise en évidence. */
  userId: string | null;
};

/**
 * Podium des 3 premiers : 2e à gauche, 1er au centre (plus haut), 3e à droite.
 * Ils apparaissent du 3e au 1er, pour le suspense.
 */
export function Podium({ classement, userId }: Props) {
  // Ordre d'affichage, de gauche à droite : 2e, 1er, 3e.
  const marches = [1, 0, 2].flatMap((place) => {
    const ligne = classement[place];
    const marche = MARCHES[place];
    return ligne && marche ? [{ place, ligne, marche }] : [];
  });

  return (
    <View style={styles.podium}>
      {marches.map(({ place, ligne, marche }) => {
        const moi = ligne.userId === userId;
        return (
          <Animated.View
            key={ligne.userId}
            entering={FadeInDown.delay(200 + (2 - place) * 450).duration(450)}
            style={styles.colonne}
          >
            <AvatarNeon avatar={ligne.avatar} taille={marche.avatar} allume={moi || place === 0} />
            <Text style={[styles.pseudo, moi && styles.moi]} numberOfLines={1}>
              {ligne.pseudo}
            </Text>
            <Text style={styles.score}>{formaterNombre(ligne.score)}</Text>
            <View
              style={[
                styles.marche,
                {
                  height: marche.hauteur,
                  borderColor: marche.couleur,
                  backgroundColor: transparence(marche.couleur, 0.12),
                  boxShadow: lueur(marche.couleur, 14, 0.6),
                },
              ]}
            >
              <Text style={[styles.rang, { color: marche.couleur, textShadowColor: marche.couleur }]}>{ligne.rang}</Text>
            </View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: espacements.s,
    paddingTop: espacements.m,
  },
  colonne: {
    flex: 1,
    maxWidth: 120,
    alignItems: 'center',
    gap: espacements.xs,
  },
  pseudo: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 13,
    maxWidth: '100%',
  },
  moi: {
    color: couleurs.cyan,
  },
  score: {
    color: couleurs.texteDiscret,
    fontFamily: polices.titre,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  marche: {
    alignSelf: 'stretch',
    marginTop: espacements.xs,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderTopLeftRadius: arrondis.moyen,
    borderTopRightRadius: arrondis.moyen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rang: {
    fontFamily: polices.titre,
    fontSize: 32,
    textShadowRadius: 14,
  },
});
