import { arrondis, couleurs, textes } from '@neon-blind/shared';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { TAILLE_CHRONO } from '@/src/composants/partie/ChronoCirculaire';
import { icones } from '@/src/icones';
import { lueur } from '@/src/neon';

type Props = {
  /** Adresse de la pochette (null : Deezer n'en a pas, on affiche une note de musique). */
  pochette: string | null;
  /** Titre du morceau (pour la lecture d'écran). */
  titre: string;
  /** Couleur du cadre lumineux (vert si des points ont été gagnés). */
  couleur: string;
};

/**
 * Pochette de l'album révélée à la fin de l'écoute, à la place du chrono.
 * Elle apparaît avec un léger effet de zoom, dans un cadre néon.
 */
export function PochetteRevelee({ pochette, titre, couleur }: Props) {
  return (
    <Animated.View
      entering={ZoomIn.springify().damping(14)}
      style={[styles.cadre, { borderColor: couleur, boxShadow: lueur(couleur, 28, 0.8) }]}
    >
      {/* Conteneur intérieur arrondi : coupe l'image aux coins sans couper la lueur du cadre. */}
      <View style={styles.interieur}>
        {pochette ? (
          <Image
            source={pochette}
            style={styles.image}
            contentFit="cover"
            transition={250}
            accessibilityLabel={textes.partie.pochette(titre)}
          />
        ) : (
          <SymbolView name={icones.musique} tintColor={couleur} size={72} />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cadre: {
    width: TAILLE_CHRONO,
    height: TAILLE_CHRONO,
    borderRadius: arrondis.grand,
    borderWidth: 2,
    padding: 4,
    backgroundColor: couleurs.carte,
  },
  interieur: {
    flex: 1,
    borderRadius: arrondis.grand - 6,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
