import { arrondis, couleurs, espacements, formaterNombre, formaterSecondes, type Reponse, textes } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { icones } from '@/src/icones';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';

type Props = {
  /** Réponse au titre (null : pas répondu, temps écoulé). */
  reponse: Reponse | null;
};

/** Bandeau après la réponse au titre : vert « Titre trouvé · 2,4 s  +850 », ou rouge « Raté ! ». */
export function BandeauReponse({ reponse }: Props) {
  const juste = reponse?.juste === true;
  const couleur = juste ? couleurs.vert : couleurs.rouge;
  const message = !reponse
    ? textes.partie.tropTard
    : juste
      ? textes.partie.titreTrouve(formaterSecondes(reponse.tempsMs))
      : textes.partie.rate;

  return (
    <View
      style={[
        styles.bandeau,
        { borderColor: couleur, backgroundColor: transparence(couleur, 0.12), boxShadow: lueur(couleur, 12, 0.6) },
      ]}
    >
      <SymbolView name={juste ? icones.valide : icones.rate} tintColor={couleur} size={22} />
      <Text style={[styles.message, { color: couleur }]}>{message}</Text>
      {juste && reponse && <Text style={styles.points}>+{formaterNombre(reponse.points)}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.s,
    paddingVertical: espacements.m,
    paddingHorizontal: espacements.l,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
  },
  message: {
    flex: 1,
    fontFamily: polices.gras,
    fontSize: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  points: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 18,
  },
});
