import {
  arrondis,
  couleurs,
  espacements,
  formaterNombre,
  formaterSecondes,
  type Partie,
  resumerPartie,
  textes,
} from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useCompteur } from '@/src/animations/useCompteur';
import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { LigneManche } from '@/src/composants/resultats/LigneManche';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';
import { lueur } from '@/src/neon';
import type { EtatEnregistrement } from '@/src/partie/useEnregistrementSolo';
import { polices } from '@/src/polices';

type Props = {
  partie: Partie;
  /** Pochettes des morceaux joués, par identifiant Deezer. */
  pochettes: ReadonlyMap<number, string | null>;
  /** Où en est l'enregistrement de la partie dans « Mes stats ». */
  enregistrement: EtatEnregistrement;
  onRejouer: () => void;
  onAccueil: () => void;
};

/** Petit mot d'encouragement selon la part de titres trouvés. */
function appreciation(trouves: number, total: number): string {
  const a = textes.resultats.appreciations;
  if (total === 0 || trouves === 0) return a.zero;
  const part = trouves / total;
  if (part === 1) return a.parfait;
  if (part >= 0.7) return a.excellent;
  if (part >= 0.4) return a.bien;
  return a.moyen;
}

/** Écran Résultats d'une partie Solo : score final, chiffres clés et relevé des manches. */
export function EcranResultats({ partie, pochettes, enregistrement, onRejouer, onAccueil }: Props) {
  const t = textes.resultats;
  const resume = resumerPartie(partie);
  const scoreAffiche = useCompteur(resume.score);

  return (
    <View style={styles.ecran}>
      <View>
        <TitreNeon variante="surtitre">{t.surtitre(textes.themes[partie.reglages.theme])}</TitreNeon>
        <TitreNeon variante="ecran">{t.titre}</TitreNeon>
      </View>

      {/* Score final, qui « monte » à l'ouverture de l'écran. */}
      <CarteNeon allumee couleur={couleurs.rose} style={styles.carteScore}>
        <Text style={styles.libelle}>{t.scoreFinal}</Text>
        <Text style={styles.score}>{formaterNombre(scoreAffiche)}</Text>
        <Text style={styles.appreciation}>{appreciation(resume.titresTrouves, resume.nombreManches)}</Text>
      </CarteNeon>

      <View style={styles.tuiles}>
        <Tuile libelle={t.tuileTitres} valeur={`${resume.titresTrouves}/${resume.nombreManches}`} couleur={couleurs.cyan} />
        <Tuile libelle={t.tuileArtistes} valeur={`${resume.artistesTrouves}/${resume.nombreManches}`} couleur={couleurs.violet} />
        <Tuile libelle={t.tuileVitesse} valeur={`+${formaterNombre(resume.bonusVitesse)}`} couleur={couleurs.vert} />
      </View>
      {resume.tempsMoyenTitreMs !== null && (
        <Text style={styles.tempsMoyen}>{t.tempsMoyen(formaterSecondes(resume.tempsMoyenTitreMs))}</Text>
      )}

      <View style={styles.section}>
        <TitreNeon variante="section">{t.releve}</TitreNeon>
        <CarteNeon style={styles.carteReleve}>
          {partie.manches.map((manche, index) => (
            // Les lignes apparaissent l'une après l'autre.
            <Animated.View
              key={manche.morceau.deezerId}
              entering={FadeInDown.delay(300 + index * 70).duration(300)}
              style={index > 0 && styles.separateur}
            >
              <LigneManche numero={index + 1} manche={manche} pochette={pochettes.get(manche.morceau.deezerId) ?? null} />
            </Animated.View>
          ))}
        </CarteNeon>
      </View>

      <LigneEnregistrement etat={enregistrement} />

      <View style={styles.boutons}>
        <BoutonPrincipal titre={t.rejouer} icone={icones.jouer} onPress={onRejouer} />
        <BoutonSecondaire titre={t.accueil} onPress={onAccueil} />
      </View>
    </View>
  );
}

/** « Partie enregistrée dans tes stats ✓ », ou en cours, ou en attente (hors connexion). */
function LigneEnregistrement({ etat }: { etat: EtatEnregistrement }) {
  const t = textes.resultats.enregistrement;
  if (etat === 'aucun') return null;
  return (
    <View style={styles.ligneEnregistrement}>
      {etat === 'envoi' && <ActivityIndicator size="small" color={couleurs.texteDiscret} />}
      {etat === 'enregistree' && <SymbolView name={icones.valide} tintColor={couleurs.vert} size={16} />}
      {etat === 'enAttente' && <SymbolView name={icones.horsLigne} tintColor={couleurs.texteDiscret} size={16} />}
      <Text style={[styles.texteEnregistrement, etat === 'enregistree' && styles.texteEnregistree]}>
        {etat === 'envoi' ? t.envoi : etat === 'enregistree' ? t.enregistree : t.enAttente}
      </Text>
    </View>
  );
}

/** Tuile d'un chiffre clé (ex. « Titres 7/10 »). */
function Tuile({ libelle, valeur, couleur }: { libelle: string; valeur: string; couleur: string }) {
  return (
    <View style={[styles.tuile, { borderColor: couleur, boxShadow: lueur(couleur, 10, 0.35) }]}>
      <Text style={[styles.valeurTuile, { color: couleur, textShadowColor: couleur }]}>{valeur}</Text>
      <Text style={styles.libelleTuile}>{libelle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    gap: espacements.l,
  },
  carteScore: {
    alignItems: 'center',
    gap: espacements.xs,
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
    fontSize: 56,
    fontVariant: ['tabular-nums'],
    textShadowColor: couleurs.rose,
    textShadowRadius: 18,
  },
  appreciation: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 15,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tuiles: {
    flexDirection: 'row',
    gap: espacements.s,
  },
  tuile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: espacements.m,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    backgroundColor: couleurs.carte,
  },
  valeurTuile: {
    fontFamily: polices.titre,
    fontSize: 22,
    textShadowRadius: 10,
  },
  libelleTuile: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tempsMoyen: {
    marginTop: -espacements.s,
    color: couleurs.texteDiscret,
    fontSize: 12,
    textAlign: 'center',
  },
  section: {
    gap: espacements.m,
  },
  carteReleve: {
    paddingVertical: espacements.s,
  },
  separateur: {
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
  },
  ligneEnregistrement: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.s,
  },
  texteEnregistrement: {
    flexShrink: 1,
    color: couleurs.texteDiscret,
    fontSize: 12,
    textAlign: 'center',
  },
  texteEnregistree: {
    color: couleurs.vert,
  },
  boutons: {
    gap: espacements.m,
    paddingBottom: espacements.l,
  },
});
