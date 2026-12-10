import { couleurs, espacements, formaterNombre, textes, THEMES } from '@neon-blind/shared';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useCompteur } from '@/src/animations/useCompteur';
import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { ClassementProvisoire } from '@/src/composants/partie/ClassementProvisoire';
import { LigneManche } from '@/src/composants/resultats/LigneManche';
import { Podium } from '@/src/composants/resultats/Podium';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { TuileChiffre } from '@/src/composants/TuileChiffre';
import { icones } from '@/src/icones';
import { polices } from '@/src/polices';
import type { ResultatsEnLigne as Resultats } from '@/src/supabase/partieEnLigne';
import type { Salon } from '@/src/supabase/salons';

type Props = {
  salon: Salon;
  resultats: Resultats;
  /** Pochettes des morceaux, par numéro de manche. */
  pochettes: ReadonlyMap<number, string | null>;
  userId: string | null;
  onRejouer: () => void;
  /** « Rejouer » envoyé, en attente de la base. */
  rejouerEnCours: boolean;
  /** Message si « Rejouer » a échoué. */
  erreurRejouer: string | null;
  onRetour: () => void;
};

/** Nom affiché d'un thème venu de la base (le code brut s'il est inconnu de cette version de l'app). */
function nomTheme(theme: string): string {
  const connu = THEMES.find((t) => t === theme);
  return connu ? textes.themes[connu] : theme;
}

/** Petit mot selon ma place. */
function appreciation(rang: number): string {
  const a = textes.resultatsEnLigne.appreciations;
  if (rang === 1) return a.victoire;
  if (rang <= 3) return a.podium;
  return a.autre;
}

/**
 * Résultats d'une partie en ligne : podium, ma place et mes chiffres, classement complet
 * (au-delà de 3 joueurs), mon relevé des manches, et « Rejouer » (revanche aux mêmes réglages).
 */
export function ResultatsEnLigne({
  salon,
  resultats,
  pochettes,
  userId,
  onRejouer,
  rejouerEnCours,
  erreurRejouer,
  onRetour,
}: Props) {
  const t = textes.resultatsEnLigne;
  const { classement, manches } = resultats;
  const moi = classement.find((ligne) => ligne.userId === userId) ?? null;
  const scoreAffiche = useCompteur(moi?.score ?? 0);

  // Revanche déjà proposée par un autre joueur : « Rejoindre la revanche ».
  const proposeePar =
    salon.revanche && salon.revanchePar && salon.revanchePar !== userId
      ? (salon.joueurs.find((j) => j.userId === salon.revanchePar)?.pseudo ?? null)
      : null;
  const revancheOuverte = salon.revanche !== null && salon.revanchePar !== userId;

  return (
    <View style={styles.ecran}>
      <View>
        <TitreNeon variante="surtitre">{t.surtitre(nomTheme(salon.theme))}</TitreNeon>
        <TitreNeon variante="ecran">{t.titre}</TitreNeon>
      </View>

      <Podium classement={classement} userId={userId} />

      {moi && (
        <Animated.View entering={FadeInDown.delay(1300).duration(400)} style={styles.section}>
          <CarteNeon allumee couleur={moi.rang === 1 ? couleurs.rose : couleurs.cyan} style={styles.cartePlace}>
            <Text style={styles.libelle}>{t.taPlace}</Text>
            <Text style={styles.place}>{t.place(moi.rang, classement.length)}</Text>
            <Text style={styles.appreciation}>{appreciation(moi.rang)}</Text>
          </CarteNeon>
          <View style={styles.tuiles}>
            <TuileChiffre libelle={t.tuileScore} valeur={formaterNombre(scoreAffiche)} couleur={couleurs.rose} />
            <TuileChiffre
              libelle={textes.resultats.tuileTitres}
              valeur={`${moi.titresTrouves}/${manches.length}`}
              couleur={couleurs.cyan}
            />
            <TuileChiffre
              libelle={textes.resultats.tuileArtistes}
              valeur={`${moi.artistesTrouves}/${manches.length}`}
              couleur={couleurs.violet}
            />
          </View>
        </Animated.View>
      )}

      {classement.length > 3 && (
        <ClassementProvisoire
          classement={classement}
          userId={userId}
          avecPointsManche={false}
          titre={t.classementComplet}
        />
      )}

      <View style={styles.section}>
        <TitreNeon variante="section">{textes.resultats.releve}</TitreNeon>
        <CarteNeon style={styles.carteReleve}>
          {manches.map((manche, index) => (
            <View key={manche.numero} style={index > 0 && styles.separateur}>
              <LigneManche
                numero={manche.numero}
                titre={manche.titre}
                artiste={manche.artiste}
                reponseTitre={manche.reponseTitre}
                reponseArtiste={manche.reponseArtiste}
                pochette={pochettes.get(manche.numero) ?? null}
              />
            </View>
          ))}
        </CarteNeon>
      </View>

      <View style={styles.boutons}>
        {proposeePar && <Text style={styles.revanche}>{t.revancheProposee(proposeePar)}</Text>}
        <BoutonPrincipal
          titre={revancheOuverte ? t.rejoindreRevanche : t.rejouer}
          detail={t.rejouerDetail}
          icone={icones.rejouer}
          desactive={rejouerEnCours}
          onPress={onRejouer}
        />
        {erreurRejouer && <Text style={styles.erreur}>{erreurRejouer}</Text>}
        <BoutonSecondaire titre={t.retour} onPress={onRetour} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ecran: {
    gap: espacements.l,
  },
  section: {
    gap: espacements.m,
  },
  cartePlace: {
    alignItems: 'center',
    gap: espacements.xs,
    paddingVertical: espacements.l,
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  place: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 40,
    textShadowColor: couleurs.rose,
    textShadowRadius: 16,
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
  carteReleve: {
    paddingVertical: espacements.s,
  },
  separateur: {
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
  },
  boutons: {
    gap: espacements.m,
    paddingBottom: espacements.l,
  },
  revanche: {
    color: couleurs.cyan,
    fontFamily: polices.gras,
    fontSize: 15,
    textAlign: 'center',
  },
  erreur: {
    color: couleurs.rouge,
    fontSize: 13,
    textAlign: 'center',
  },
});
