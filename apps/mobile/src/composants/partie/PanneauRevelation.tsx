import { couleurs, espacements, formaterNombre, type Manche, pointsManche, textes } from '@neon-blind/shared';
import { StyleSheet, Text } from 'react-native';

import { CarteNeon } from '@/src/composants/CarteNeon';
import { polices } from '@/src/polices';

type Props = {
  manche: Manche;
  derniereManche: boolean;
};

/** Couleur de la révélation : vert si la manche a rapporté des points, violet sinon. */
export function couleurRevelation(manche: Manche): string {
  return pointsManche(manche) > 0 ? couleurs.vert : couleurs.violet;
}

/** Révélation : titre, artiste, année et points de la manche (la pochette s'affiche au-dessus, à la place du chrono). */
export function PanneauRevelation({ manche, derniereManche }: Props) {
  const points = pointsManche(manche);

  return (
    <CarteNeon allumee couleur={couleurRevelation(manche)} style={styles.carte}>
      <Text style={styles.cetait}>{textes.partie.cetait}</Text>
      <Text style={styles.titre}>{manche.morceau.titre}</Text>
      <Text style={styles.artiste}>
        {manche.morceau.artiste} · {manche.morceau.annee}
      </Text>
      <Text style={[styles.points, points > 0 && styles.pointsGagnes]}>
        {points > 0 ? `+${formaterNombre(points)}` : '0'} {textes.partie.points}
      </Text>
      <Text style={styles.suite}>{derniereManche ? textes.partie.dernierResultat : textes.partie.mancheSuivante}</Text>
    </CarteNeon>
  );
}

const styles = StyleSheet.create({
  carte: {
    alignItems: 'center',
    gap: espacements.s,
    paddingVertical: espacements.xl,
  },
  cetait: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 26,
    textAlign: 'center',
  },
  artiste: {
    color: couleurs.cyan,
    fontFamily: polices.semiGras,
    fontSize: 16,
    textAlign: 'center',
  },
  points: {
    marginTop: espacements.s,
    color: couleurs.texteDiscret,
    fontFamily: polices.titre,
    fontSize: 22,
  },
  pointsGagnes: {
    color: couleurs.vert,
    textShadowColor: couleurs.vert,
    textShadowRadius: 10,
  },
  suite: {
    color: couleurs.texteDiscret,
    fontSize: 12,
  },
});
