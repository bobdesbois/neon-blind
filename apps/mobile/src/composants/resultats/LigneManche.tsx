import {
  arrondis,
  couleurs,
  espacements,
  formaterNombre,
  formaterSecondes,
  type Reponse,
  textes,
} from '@neon-blind/shared';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { StyleSheet, Text, View } from 'react-native';

import { icones } from '@/src/icones';
import { transparence } from '@/src/neon';
import { polices } from '@/src/polices';

const TAILLE_POCHETTE = 48;

type Props = {
  numero: number;
  titre: string;
  artiste: string;
  reponseTitre: Reponse | null;
  reponseArtiste: Reponse | null;
  /** Pochette de l'album (null ou absente : petite note de musique à la place). */
  pochette: string | null;
};

/**
 * Une manche dans le relevé (Solo et en ligne) : pochette, titre et artiste, ce qui a été trouvé,
 * et les points.
 */
export function LigneManche({ numero, titre, artiste, reponseTitre, reponseArtiste, pochette }: Props) {
  const points = (reponseTitre?.points ?? 0) + (reponseArtiste?.points ?? 0);

  return (
    <View style={styles.ligne}>
      <Text style={styles.numero}>{numero}</Text>

      <View style={styles.pochette}>
        {pochette ? (
          <Image source={pochette} style={styles.image} contentFit="cover" />
        ) : (
          <SymbolView name={icones.musique} tintColor={couleurs.violet} size={20} />
        )}
      </View>

      <View style={styles.textes}>
        <Text style={styles.titre} numberOfLines={1}>
          {titre}
        </Text>
        <Text style={styles.artiste} numberOfLines={1}>
          {artiste}
        </Text>
        <View style={styles.puces}>
          <Puce libelle={textes.resultats.puceTitre} reponse={reponseTitre} avecTemps />
          <Puce libelle={textes.resultats.puceArtiste} reponse={reponseArtiste} />
        </View>
      </View>

      <Text style={[styles.points, points > 0 && styles.pointsGagnes]}>
        {points > 0 ? `+${formaterNombre(points)}` : '0'}
      </Text>
    </View>
  );
}

/** Petite puce « ✓ Titre 2,4 s » (verte) ou « ✗ Artiste » (rouge, ou grise sans réponse). */
function Puce({ libelle, reponse, avecTemps = false }: { libelle: string; reponse: Reponse | null; avecTemps?: boolean }) {
  const juste = reponse?.juste === true;
  const couleur = juste ? couleurs.vert : reponse ? couleurs.rouge : couleurs.texteDiscret;
  const texte = juste && avecTemps ? `${libelle} ${formaterSecondes(reponse.tempsMs)} s` : libelle;

  return (
    <View style={[styles.puce, { borderColor: transparence(couleur, 0.5), backgroundColor: transparence(couleur, 0.1) }]}>
      <SymbolView name={juste ? icones.valide : icones.rate} tintColor={couleur} size={11} />
      <Text style={[styles.texteP, { color: couleur }]}>{texte}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
    paddingVertical: espacements.s,
  },
  numero: {
    width: 18,
    color: couleurs.texteDiscret,
    fontFamily: polices.titre,
    fontSize: 13,
    textAlign: 'center',
  },
  pochette: {
    width: TAILLE_POCHETTE,
    height: TAILLE_POCHETTE,
    borderRadius: arrondis.petit,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  textes: {
    flex: 1,
    gap: 2,
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 14,
  },
  artiste: {
    color: couleurs.texteDiscret,
    fontSize: 12,
  },
  puces: {
    flexDirection: 'row',
    gap: espacements.xs,
    marginTop: 4,
  },
  puce: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: arrondis.pilule,
    borderWidth: 1,
  },
  texteP: {
    fontFamily: polices.semiGras,
    fontSize: 10,
    letterSpacing: 0.5,
  },
  points: {
    minWidth: 52,
    color: couleurs.texteDiscret,
    fontFamily: polices.titre,
    fontSize: 16,
    textAlign: 'right',
  },
  pointsGagnes: {
    color: couleurs.vert,
    textShadowColor: couleurs.vert,
    textShadowRadius: 8,
  },
});
