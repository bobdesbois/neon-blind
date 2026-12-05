import { arrondis, couleurs, espacements, type Reponse } from '@neon-blind/shared';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useAppuiAnime } from '@/src/animations/useAppuiAnime';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';

const LETTRES = ['A', 'B', 'C', 'D'];

type EtatChoix = 'normal' | 'juste' | 'faux' | 'eteint';

type Props = {
  question: string;
  choix: readonly string[];
  /** Réponse déjà donnée (null tant que le joueur n'a pas répondu). */
  reponse: Reponse | null;
  /** Faux quand on ne peut plus répondre (temps écoulé…). */
  actif: boolean;
  onChoisir: (choix: string) => void;
};

/** Question et ses 4 choix en grille 2 × 2. Une seule tentative : après la réponse, tout se fige. */
export function GrilleChoix({ question, choix, reponse, actif, onChoisir }: Props) {
  const etatDe = (libelle: string): EtatChoix => {
    if (reponse) {
      if (libelle === reponse.choix) return reponse.juste ? 'juste' : 'faux';
      return 'eteint';
    }
    return actif ? 'normal' : 'eteint';
  };

  return (
    <View style={styles.bloc}>
      <TitreNeon variante="section">{question}</TitreNeon>
      <View style={styles.grille}>
        {choix.map((libelle, index) => (
          <BoutonChoix
            key={libelle}
            lettre={LETTRES[index] ?? ''}
            libelle={libelle}
            etat={etatDe(libelle)}
            desactive={!actif || reponse !== null}
            onPress={() => onChoisir(libelle)}
          />
        ))}
      </View>
    </View>
  );
}

type PropsBouton = {
  lettre: string;
  libelle: string;
  etat: EtatChoix;
  desactive: boolean;
  onPress: () => void;
};

function BoutonChoix({ lettre, libelle, etat, desactive, onPress }: PropsBouton) {
  const { styleAnime, auDebutAppui, aLaFinAppui } = useAppuiAnime(0.95);

  return (
    <Pressable
      onPress={onPress}
      onPressIn={auDebutAppui}
      onPressOut={aLaFinAppui}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityLabel={`${lettre}, ${libelle}`}
      accessibilityState={{ disabled: desactive, selected: etat === 'juste' || etat === 'faux' }}
      style={styles.case}
    >
      <Animated.View style={[styles.bouton, stylesEtat[etat], styleAnime]}>
        <Text style={[styles.lettre, etat === 'juste' && styles.lettreJuste, etat === 'faux' && styles.lettreFaux]}>
          {lettre}
        </Text>
        <Text style={styles.libelle} numberOfLines={3}>
          {libelle}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bloc: {
    gap: espacements.m,
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacements.s,
  },
  // Deux boutons par ligne, de même hauteur.
  case: {
    flexBasis: '45%',
    flexGrow: 1,
  },
  bouton: {
    flex: 1,
    minHeight: 76,
    gap: espacements.xs,
    padding: espacements.m,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
  },
  lettre: {
    color: couleurs.violet,
    fontFamily: polices.gras,
    fontSize: 12,
  },
  lettreJuste: {
    color: couleurs.vert,
  },
  lettreFaux: {
    color: couleurs.rouge,
  },
  libelle: {
    color: couleurs.texte,
    fontFamily: polices.semiGras,
    fontSize: 15,
  },
});

const stylesEtat = StyleSheet.create({
  normal: {},
  juste: {
    borderColor: couleurs.vert,
    backgroundColor: transparence(couleurs.vert, 0.15),
    boxShadow: lueur(couleurs.vert, 16, 0.8),
  },
  faux: {
    borderColor: couleurs.rouge,
    backgroundColor: transparence(couleurs.rouge, 0.15),
    boxShadow: lueur(couleurs.rouge, 16, 0.8),
  },
  eteint: {
    opacity: 0.4,
  },
});
