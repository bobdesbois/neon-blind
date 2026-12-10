import { couleurs, espacements, formaterNombre, textes } from '@neon-blind/shared';
import { StyleSheet, Text } from 'react-native';

import { CarteNeon } from '@/src/composants/CarteNeon';
import { polices } from '@/src/polices';

type Props = {
  titre: string;
  artiste: string;
  annee: number | null;
  /** Points gagnés à cette manche. */
  points: number;
  /** Petite ligne du bas (ex. « Manche suivante… »). */
  suite: string;
};

/** Couleur de la révélation : vert si la manche a rapporté des points, violet sinon. */
export function couleurRevelation(points: number): string {
  return points > 0 ? couleurs.vert : couleurs.violet;
}

/**
 * Révélation : titre, artiste, année et points de la manche (la pochette s'affiche au-dessus, à la
 * place du chrono). Sert au Solo et à la partie en ligne.
 */
export function PanneauRevelation({ titre, artiste, annee, points, suite }: Props) {
  return (
    <CarteNeon allumee couleur={couleurRevelation(points)} style={styles.carte}>
      <Text style={styles.cetait}>{textes.partie.cetait}</Text>
      <Text style={styles.titre}>{titre}</Text>
      <Text style={styles.artiste}>{annee === null ? artiste : `${artiste} · ${annee}`}</Text>
      <Text style={[styles.points, points > 0 && styles.pointsGagnes]}>
        {points > 0 ? `+${formaterNombre(points)}` : '0'} {textes.partie.points}
      </Text>
      <Text style={styles.suite}>{suite}</Text>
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
