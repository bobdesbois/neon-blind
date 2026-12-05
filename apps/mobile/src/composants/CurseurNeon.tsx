import { arrondis, couleurs, espacements } from '@neon-blind/shared';
import * as Haptics from 'expo-haptics';
import { useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';

import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

const TAILLE_BOUTON = 26;
const EPAISSEUR_PISTE = 6;

type Props = {
  valeur: number;
  min: number;
  max: number;
  /** Écart entre deux valeurs possibles (ex. 5 : 5, 10, 15…). */
  pas: number;
  onChange: (valeur: number) => void;
  /** Description pour la lecture d'écran (ex. « Durée d'écoute »). */
  libelleAccessible: string;
  /** Texte de la valeur pour la lecture d'écran (ex. « 15 s »). */
  texteValeur: (valeur: number) => string;
};

/**
 * Curseur néon : on fait glisser le bouton (ou on touche la piste) pour choisir une valeur,
 * qui « s'aimante » sur les graduations. Petite vibration à chaque cran.
 */
export function CurseurNeon({ valeur, min, max, pas, onChange, libelleAccessible, texteValeur }: Props) {
  const [largeur, setLargeur] = useState(0);
  const graduations = useMemo(
    () => Array.from({ length: Math.floor((max - min) / pas) + 1 }, (_, i) => min + i * pas),
    [min, max, pas],
  );

  // Les gestes sont créés une seule fois : ils lisent les valeurs à jour dans cette « boîte ».
  const actuel = useRef({ largeur, valeur, onChange });
  actuel.current = { largeur, valeur, onChange };
  /** Position du doigt (dans la piste) au début du geste. */
  const departX = useRef(0);

  const gestes = useMemo(() => {
    const choisirSelonX = (x: number) => {
      const { largeur: l, valeur: v, onChange: changer } = actuel.current;
      if (l <= 0) return;
      const ratio = Math.min(1, Math.max(0, x / l));
      const nouvelle = Math.min(max, Math.max(min, min + Math.round((ratio * (max - min)) / pas) * pas));
      if (nouvelle !== v) {
        actuel.current.valeur = nouvelle;
        changer(nouvelle);
        Haptics.selectionAsync().catch(() => {
          // Pas de vibreur : tant pis.
        });
      }
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Une fois le curseur saisi, la page ne défile pas à sa place.
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evenement) => {
        departX.current = evenement.nativeEvent.locationX - TAILLE_BOUTON / 2;
        choisirSelonX(departX.current);
      },
      onPanResponderMove: (_, geste) => choisirSelonX(departX.current + geste.dx),
    });
  }, [min, max, pas]);

  const ratio = (valeur - min) / (max - min);
  const positionBouton = ratio * largeur;

  const surMesure = (e: LayoutChangeEvent) => setLargeur(e.nativeEvent.layout.width - TAILLE_BOUTON);

  return (
    <View>
      <View
        {...gestes.panHandlers}
        onLayout={surMesure}
        style={styles.zoneTactile}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={libelleAccessible}
        accessibilityValue={{ min, max, now: valeur, text: texteValeur(valeur) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => {
          const sens = e.nativeEvent.actionName === 'increment' ? 1 : -1;
          onChange(Math.min(max, Math.max(min, valeur + sens * pas)));
        }}
      >
        {/* Les éléments dessinés ne captent pas le toucher : c'est la zone entière qui le reçoit. */}
        <View pointerEvents="none" style={styles.piste}>
          <View style={[styles.pisteRemplie, { width: positionBouton }]} />
        </View>
        <View pointerEvents="none" style={[styles.bouton, { left: positionBouton }]} />
      </View>

      <View pointerEvents="none" style={styles.graduations}>
        {graduations.map((g) => (
          <Text key={g} style={[styles.graduation, g === valeur && styles.graduationChoisie]}>
            {g}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zoneTactile: {
    height: 44,
    justifyContent: 'center',
  },
  piste: {
    marginHorizontal: TAILLE_BOUTON / 2,
    height: EPAISSEUR_PISTE,
    borderRadius: arrondis.pilule,
    backgroundColor: couleurs.bordure,
  },
  pisteRemplie: {
    height: '100%',
    borderRadius: arrondis.pilule,
    backgroundColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 10, 0.8),
  },
  bouton: {
    position: 'absolute',
    width: TAILLE_BOUTON,
    height: TAILLE_BOUTON,
    borderRadius: TAILLE_BOUTON / 2,
    backgroundColor: couleurs.texte,
    borderWidth: 3,
    borderColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 14, 1),
  },
  graduations: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: TAILLE_BOUTON / 2 - 8,
    marginTop: espacements.xs,
  },
  graduation: {
    width: 16,
    textAlign: 'center',
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
  },
  graduationChoisie: {
    color: couleurs.rose,
  },
});
