import { couleurs, espacements, formaterNombre, type ResumePartie, textes } from '@neon-blind/shared';
import { StyleSheet, Text, View } from 'react-native';

import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';
import { polices } from '@/src/polices';

type Props = {
  resume: ResumePartie;
  onRejouer: () => void;
  onAccueil: () => void;
};

/** Fin de partie (version simple de l'étape 1.4, remplacée par l'écran Résultats à l'étape 1.6). */
export function PanneauFin({ resume, onRejouer, onAccueil }: Props) {
  const t = textes.partie.fin;
  return (
    <View style={styles.fin}>
      <TitreNeon style={styles.titre}>{t.titre}</TitreNeon>
      <CarteNeon allumee couleur={couleurs.rose} style={styles.carte}>
        <Text style={styles.libelle}>{t.score}</Text>
        <Text style={styles.score}>{formaterNombre(resume.score)}</Text>
        <Text style={styles.ligne}>{t.titres(resume.titresTrouves, resume.nombreManches)}</Text>
        <Text style={styles.ligne}>{t.artistes(resume.artistesTrouves)}</Text>
      </CarteNeon>
      <BoutonPrincipal titre={t.rejouer} icone={icones.jouer} onPress={onRejouer} />
      <BoutonSecondaire titre={t.accueil} onPress={onAccueil} />
    </View>
  );
}

const styles = StyleSheet.create({
  fin: {
    flex: 1,
    justifyContent: 'center',
    gap: espacements.xl,
  },
  titre: {
    textAlign: 'center',
  },
  carte: {
    alignItems: 'center',
    gap: espacements.s,
    paddingVertical: espacements.xl,
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  score: {
    color: couleurs.rose,
    fontFamily: polices.titre,
    fontSize: 48,
    textShadowColor: couleurs.rose,
    textShadowRadius: 16,
  },
  ligne: {
    color: couleurs.texte,
    fontSize: 15,
  },
});
