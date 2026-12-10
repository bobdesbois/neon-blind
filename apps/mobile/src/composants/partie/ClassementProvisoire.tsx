import { couleurs, espacements, formaterNombre, textes } from '@neon-blind/shared';
import { StyleSheet, Text, View } from 'react-native';

import { AvatarNeon } from '@/src/composants/AvatarNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { polices } from '@/src/polices';
import type { LigneClassement } from '@/src/supabase/partieEnLigne';

type Props = {
  classement: readonly LigneClassement[];
  /** Mon identifiant : ma ligne est mise en évidence. */
  userId: string | null;
  /** Affiche les points gagnés à la dernière manche (« +850 »). */
  avecPointsManche?: boolean;
  /** Titre au-dessus du classement (par défaut « Classement »). */
  titre?: string;
};

/** Classement des joueurs d'une partie en ligne : rang, avatar, pseudo, (points de la manche) et score. */
export function ClassementProvisoire({ classement, userId, avecPointsManche = true, titre }: Props) {
  const t = textes.partieEnLigne;
  return (
    <View style={styles.bloc}>
      <TitreNeon variante="section">{titre ?? t.classement}</TitreNeon>
      <CarteNeon style={styles.carte}>
        {classement.map((ligne, index) => {
          const moi = ligne.userId === userId;
          return (
            <View key={ligne.userId} style={[styles.ligne, index > 0 && styles.separateur]}>
              <Text style={[styles.rang, ligne.rang === 1 && styles.premier]}>{ligne.rang}</Text>
              <AvatarNeon avatar={ligne.avatar} taille={30} allume={moi} />
              <Text style={[styles.pseudo, moi && styles.moi]} numberOfLines={1}>
                {moi ? `${ligne.pseudo} · ${t.toi}` : ligne.pseudo}
              </Text>
              {avecPointsManche && (
                <Text style={[styles.manche, ligne.pointsManche > 0 && styles.mancheGagnee]}>
                  {ligne.pointsManche > 0 ? `+${formaterNombre(ligne.pointsManche)}` : '0'}
                </Text>
              )}
              <Text style={styles.score}>{formaterNombre(ligne.score)}</Text>
            </View>
          );
        })}
      </CarteNeon>
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    gap: espacements.s,
  },
  carte: {
    gap: espacements.s,
    paddingVertical: espacements.m,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.s,
  },
  separateur: {
    paddingTop: espacements.s,
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
  },
  rang: {
    width: 20,
    color: couleurs.texteDiscret,
    fontFamily: polices.titre,
    fontSize: 15,
    textAlign: 'center',
  },
  premier: {
    color: couleurs.rose,
    textShadowColor: couleurs.rose,
    textShadowRadius: 8,
  },
  pseudo: {
    flex: 1,
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 14,
  },
  moi: {
    color: couleurs.cyan,
  },
  manche: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
  },
  mancheGagnee: {
    color: couleurs.vert,
  },
  score: {
    minWidth: 56,
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 16,
    textAlign: 'right',
  },
});
