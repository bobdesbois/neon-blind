import { couleurs, espacements, textes } from '@neon-blind/shared';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { polices } from '@/src/polices';

type Props = {
  titre: string;
  /** Élément affiché derrière le contenu (ex. un halo lumineux). */
  arrierePlan?: ReactNode;
};

/** Écran temporaire : un titre néon et « Bientôt disponible ». Remplacé au fil des étapes. */
export function EcranProvisoire({ titre, arrierePlan }: Props) {
  return (
    <SafeAreaView style={styles.ecran} edges={['top']}>
      {arrierePlan}
      <View style={styles.contenu}>
        <Text style={styles.titre}>{titre}</Text>
        <Text style={styles.sousTitre}>{textes.commun.bientot}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    backgroundColor: couleurs.fond,
  },
  contenu: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.m,
    padding: espacements.xl,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 34,
    letterSpacing: 2,
    textAlign: 'center',
    textTransform: 'uppercase',
    textShadowColor: couleurs.rose,
    textShadowRadius: 16,
  },
  sousTitre: {
    color: couleurs.texteDiscret,
    fontSize: 16,
  },
});
