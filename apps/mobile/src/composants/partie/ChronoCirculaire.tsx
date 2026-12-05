import { couleurs, textes } from '@neon-blind/shared';
import { BlurMask, Canvas, Path, Skia } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { cancelAnimation, Easing, useSharedValue, withTiming } from 'react-native-reanimated';

import { polices } from '@/src/polices';

/** Diamètre du chrono (la pochette prend la même place à la révélation). */
export const TAILLE_CHRONO = 190;
const EPAISSEUR = 10;
/** Sous ce nombre de secondes, le chrono passe au rose. */
const SECONDES_ALERTE = 3;

type Props = {
  /** Heure du vrai démarrage de l'extrait (null : chrono pas encore parti). */
  debutMs: number | null;
  dureeMs: number;
  /** Faux une fois l'écoute terminée : le chrono s'arrête. */
  actif: boolean;
};

/** Chrono circulaire néon : l'anneau cyan se vide, les secondes restantes s'affichent au centre. */
export function ChronoCirculaire({ debutMs, dureeMs, actif }: Props) {
  // Part de l'anneau encore pleine (1 = plein, 0 = vide), animée en continu par Reanimated.
  const remplissage = useSharedValue(1);
  const restantMs = useTempsRestant(debutMs, dureeMs, actif);

  const anneau = useMemo(() => {
    const marge = EPAISSEUR;
    // Départ en haut (−90°), tour complet dans le sens des aiguilles d'une montre.
    return Skia.PathBuilder.Make()
      .addArc({ x: marge, y: marge, width: TAILLE_CHRONO - 2 * marge, height: TAILLE_CHRONO - 2 * marge }, -90, 360)
      .build();
  }, []);

  useEffect(() => {
    cancelAnimation(remplissage);
    if (debutMs === null) {
      remplissage.value = 1;
      return;
    }
    const restant = Math.max(0, debutMs + dureeMs - Date.now());
    remplissage.value = restant / dureeMs;
    if (actif && restant > 0) {
      remplissage.value = withTiming(0, { duration: restant, easing: Easing.linear });
    }
  }, [debutMs, dureeMs, actif, remplissage]);

  const secondes = Math.ceil(restantMs / 1000);
  const couleur = debutMs !== null && secondes <= SECONDES_ALERTE ? couleurs.rose : couleurs.cyan;

  return (
    <View style={styles.conteneur}>
      <Canvas style={styles.canevas}>
        {/* Fond de l'anneau */}
        <Path path={anneau} style="stroke" strokeWidth={EPAISSEUR} color={couleurs.bordure} />
        {/* Lueur floue sous l'anneau lumineux */}
        <Path path={anneau} style="stroke" strokeWidth={EPAISSEUR + 6} strokeCap="round" color={couleur} opacity={0.6} start={0} end={remplissage}>
          <BlurMask blur={10} style="normal" />
        </Path>
        <Path path={anneau} style="stroke" strokeWidth={EPAISSEUR} strokeCap="round" color={couleur} start={0} end={remplissage} />
      </Canvas>
      <View style={styles.centre}>
        <Text style={[styles.secondes, { color: couleur, textShadowColor: couleur }]}>
          {String(secondes).padStart(2, '0')}
        </Text>
        <Text style={styles.libelle}>{textes.partie.secondes}</Text>
      </View>
    </View>
  );
}

/** Temps restant en millisecondes, recalculé 10 fois par seconde pendant que le chrono tourne. */
function useTempsRestant(debutMs: number | null, dureeMs: number, actif: boolean): number {
  const calculer = () => (debutMs === null ? dureeMs : Math.max(0, debutMs + dureeMs - Date.now()));
  const [restant, setRestant] = useState(calculer);

  useEffect(() => {
    setRestant(calculer());
    if (debutMs === null || !actif) return;
    const minuterie = setInterval(() => setRestant(calculer()), 100);
    return () => clearInterval(minuterie);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- calculer ne dépend que de ces valeurs
  }, [debutMs, dureeMs, actif]);

  return restant;
}

const styles = StyleSheet.create({
  conteneur: {
    width: TAILLE_CHRONO,
    height: TAILLE_CHRONO,
    alignSelf: 'center',
  },
  canevas: {
    width: TAILLE_CHRONO,
    height: TAILLE_CHRONO,
  },
  centre: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondes: {
    fontFamily: polices.titre,
    fontSize: 64,
    lineHeight: 70,
    fontVariant: ['tabular-nums'],
    textShadowRadius: 18,
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
