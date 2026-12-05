import { arrondis, couleurs, espacements, textes } from '@neon-blind/shared';
import { StyleSheet, Text, View } from 'react-native';

import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';
import { useCompte } from '@/src/supabase/Compte';

/** Longueur du début d'identifiant affiché : assez pour reconnaître un compte d'un coup d'œil. */
const LONGUEUR_IDENTIFIANT = 8;

/**
 * Petit voyant de l'état du compte (vert connecté, violet en cours, rouge hors ligne),
 * avec le début de l'identifiant unique du compte une fois connecté.
 */
export function VoyantConnexion() {
  const compte = useCompte();
  const couleur =
    compte.statut === 'connecte' ? couleurs.vert : compte.statut === 'horsLigne' ? couleurs.rouge : couleurs.violet;
  const texte =
    compte.statut === 'connecte'
      ? compte.invite
        ? textes.compte.connecteInvite
        : textes.compte.connecte
      : compte.statut === 'horsLigne'
        ? textes.compte.horsLigne
        : textes.compte.connexion;

  return (
    <View style={styles.bloc}>
      <View style={styles.voyant} accessibilityRole="text">
        <View style={[styles.point, { backgroundColor: couleur, boxShadow: lueur(couleur, 8, 1) }]} />
        <Text style={styles.texte}>{texte}</Text>
      </View>
      {compte.statut === 'connecte' && (
        <Text style={styles.identifiant} selectable>
          {textes.compte.identifiant(compte.userId.slice(0, LONGUEUR_IDENTIFIANT))}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloc: {
    alignItems: 'center',
    gap: espacements.s,
    marginTop: espacements.l,
  },
  voyant: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.s,
    paddingVertical: espacements.xs,
    paddingHorizontal: espacements.m,
    borderRadius: arrondis.pilule,
    borderWidth: 1,
    borderColor: couleurs.bordure,
  },
  point: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  identifiant: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 1,
  },
  texte: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
  },
});
