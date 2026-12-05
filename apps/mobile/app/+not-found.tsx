import { couleurs, espacements, textes } from '@neon-blind/shared';
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { polices } from '@/src/polices';

/** Affiché si l'app reçoit un lien vers un écran qui n'existe pas. */
export default function EcranIntrouvable() {
  return (
    <>
      <Stack.Screen options={{ title: textes.introuvable.titre }} />
      <View style={styles.ecran}>
        <Text style={styles.message}>{textes.introuvable.message}</Text>
        <Link href="/" style={styles.lien}>
          {textes.introuvable.retour}
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  ecran: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.l,
    padding: espacements.xl,
    backgroundColor: couleurs.fond,
  },
  message: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 20,
  },
  lien: {
    color: couleurs.cyan,
    fontSize: 16,
    paddingVertical: espacements.l,
  },
});
