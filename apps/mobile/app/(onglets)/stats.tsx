import {
  arrondis,
  couleurs,
  espacements,
  formaterDate,
  formaterHeure,
  formaterNombre,
  formaterPourcentage,
  formaterSecondes,
  textes,
  THEMES,
} from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import type { ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { TuileChiffre } from '@/src/composants/TuileChiffre';
import { VoyantConnexion } from '@/src/composants/VoyantConnexion';
import { icones } from '@/src/icones';
import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';
import { useCompte } from '@/src/supabase/Compte';
import { type StatsSolo, useStatsSolo } from '@/src/supabase/stats';

/** Nom affiché d'un thème enregistré dans la base (le code brut s'il est inconnu de cette version de l'app). */
function nomTheme(theme: string): string {
  const connu = THEMES.find((t) => t === theme);
  return connu ? textes.themes[connu] : theme;
}

/** Onglet « Mes stats » : bilan des parties Solo, calculé par la base (cahier des charges §7). */
export default function EcranStats() {
  const t = textes.stats;
  const compte = useCompte();
  const { etat, actualiser } = useStatsSolo();

  let contenu: ReactNode;
  if (etat.statut === 'pret') {
    contenu = etat.stats.parties === 0 ? <Text style={styles.message}>{t.vide}</Text> : <Bilan stats={etat.stats} />;
  } else if (etat.statut === 'erreur' || compte.statut === 'horsLigne') {
    contenu = (
      <View style={styles.attente}>
        <SymbolView name={icones.horsLigne} tintColor={couleurs.rouge} size={36} />
        <Text style={styles.message}>{t.erreur}</Text>
        <BoutonSecondaire titre={t.reessayer} onPress={actualiser} />
      </View>
    );
  } else {
    contenu = (
      <View style={styles.attente}>
        <ActivityIndicator color={couleurs.rose} />
        <Text style={styles.message}>{t.chargement}</Text>
      </View>
    );
  }

  const premiere = etat.statut === 'pret' ? etat.stats.premiere_partie : null;

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.contenu}
          refreshControl={
            // Tirer l'écran vers le bas pour recalculer.
            <RefreshControl
              refreshing={etat.statut === 'pret' && etat.actualisation}
              onRefresh={actualiser}
              tintColor={couleurs.rose}
              colors={[couleurs.rose]}
              progressBackgroundColor={couleurs.carte}
            />
          }
        >
          <View>
            <TitreNeon variante="surtitre">
              {premiere && etat.statut === 'pret'
                ? t.depuis(formaterDate(new Date(premiere)), formaterNombre(etat.stats.manches))
                : textes.nomApp}
            </TitreNeon>
            <TitreNeon variante="ecran">{t.titre}</TitreNeon>
          </View>

          {contenu}

          <VoyantConnexion />
        </ScrollView>
      </SafeAreaView>
    </FondNeon>
  );
}

/** Le bilan complet, quand il y a au moins une partie. */
function Bilan({ stats }: { stats: StatsSolo }) {
  const t = textes.stats;
  const reussite = stats.manches > 0 ? stats.titres_trouves / stats.manches : 0;

  return (
    <>
      <View style={styles.tuiles}>
        <TuileChiffre libelle={t.parties} valeur={formaterNombre(stats.parties)} couleur={couleurs.cyan} />
        <TuileChiffre libelle={t.reussite} valeur={formaterPourcentage(reussite)} couleur={couleurs.rose} />
        <TuileChiffre
          libelle={t.tempsMoyen}
          valeur={stats.temps_moyen_titre_ms === null ? '–' : t.secondes(formaterSecondes(stats.temps_moyen_titre_ms))}
          couleur={couleurs.violet}
        />
      </View>

      <View style={styles.section}>
        <TitreNeon variante="section">{t.parTheme}</TitreNeon>
        <CarteNeon style={styles.carteListe}>
          {stats.par_theme.map((theme) => {
            const part = theme.manches > 0 ? theme.titres_trouves / theme.manches : 0;
            return (
              <View key={theme.theme} style={styles.ligneTheme}>
                <View style={styles.enteteTheme}>
                  <Text style={styles.nomTheme}>{nomTheme(theme.theme)}</Text>
                  <Text style={styles.detail}>{t.titresSur(theme.titres_trouves, theme.manches)}</Text>
                </View>
                {/* Barre de réussite : la part de titres trouvés dans ce thème. */}
                <View style={styles.piste}>
                  <View style={[styles.barre, { width: `${Math.round(part * 100)}%` }]} />
                </View>
              </View>
            );
          })}
        </CarteNeon>
      </View>

      <View style={styles.section}>
        <TitreNeon variante="section">{t.records}</TitreNeon>
        <View style={styles.records}>
          {stats.meilleur_score && (
            <CarteNeon allumee couleur={couleurs.rose} style={styles.record}>
              <Text style={styles.libelleRecord}>{t.meilleurScore}</Text>
              <Text style={[styles.valeurRecord, styles.valeurRose]} numberOfLines={1} adjustsFontSizeToFit>
                {formaterNombre(stats.meilleur_score.score)}
              </Text>
              <Text style={styles.detail} numberOfLines={2}>
                {nomTheme(stats.meilleur_score.theme)} · {formaterDate(new Date(stats.meilleur_score.jouee_le))}
              </Text>
            </CarteNeon>
          )}
          <CarteNeon allumee couleur={couleurs.cyan} style={styles.record}>
            <Text style={styles.libelleRecord}>{t.plusLongueSerie}</Text>
            <Text style={[styles.valeurRecord, styles.valeurCyan]}>{stats.plus_longue_serie}</Text>
            <Text style={styles.detail}>{t.affilee(stats.plus_longue_serie)}</Text>
          </CarteNeon>
        </View>
      </View>

      <View style={styles.section}>
        <TitreNeon variante="section">{t.dernieresParties}</TitreNeon>
        <CarteNeon style={styles.carteListe}>
          {stats.dernieres_parties.map((partie, index) => {
            const date = new Date(partie.jouee_le);
            return (
              <View key={partie.id} style={[styles.lignePartie, index > 0 && styles.separateur]}>
                <View style={styles.textesPartie}>
                  <Text style={styles.nomTheme}>{nomTheme(partie.theme)}</Text>
                  <Text style={styles.detail}>
                    {formaterDate(date)} · {formaterHeure(date)}
                  </Text>
                </View>
                <View style={styles.scorePartie}>
                  <Text style={styles.points}>{formaterNombre(partie.score)}</Text>
                  <Text style={styles.detail}>{t.titresCourt(partie.titres_trouves, partie.nombre_manches)}</Text>
                </View>
              </View>
            );
          })}
        </CarteNeon>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  zoneSure: {
    flex: 1,
  },
  contenu: {
    flexGrow: 1,
    gap: espacements.xl,
    padding: espacements.l,
    paddingBottom: espacements.xxl,
    alignItems: 'stretch',
  },
  attente: {
    alignItems: 'center',
    gap: espacements.l,
    paddingVertical: espacements.xl,
  },
  message: {
    color: couleurs.texteDiscret,
    fontSize: 15,
    textAlign: 'center',
  },
  tuiles: {
    flexDirection: 'row',
    gap: espacements.s,
  },
  section: {
    gap: espacements.m,
  },
  carteListe: {
    gap: espacements.m,
  },
  ligneTheme: {
    gap: espacements.s,
  },
  enteteTheme: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: espacements.m,
  },
  nomTheme: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  detail: {
    color: couleurs.texteDiscret,
    fontSize: 12,
  },
  piste: {
    height: 6,
    borderRadius: arrondis.pilule,
    backgroundColor: couleurs.bordure,
  },
  barre: {
    height: '100%',
    borderRadius: arrondis.pilule,
    backgroundColor: couleurs.violet,
    boxShadow: lueur(couleurs.violet, 8, 0.9),
  },
  records: {
    flexDirection: 'row',
    gap: espacements.m,
  },
  record: {
    flex: 1,
    gap: espacements.xs,
  },
  libelleRecord: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 10,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  valeurRecord: {
    fontFamily: polices.titre,
    fontSize: 34,
    textShadowRadius: 14,
  },
  valeurRose: {
    color: couleurs.rose,
    textShadowColor: couleurs.rose,
  },
  valeurCyan: {
    color: couleurs.cyan,
    textShadowColor: couleurs.cyan,
  },
  lignePartie: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
  },
  separateur: {
    paddingTop: espacements.m,
    borderTopWidth: 1,
    borderTopColor: couleurs.bordure,
  },
  textesPartie: {
    flex: 1,
    gap: 2,
  },
  scorePartie: {
    alignItems: 'flex-end',
    gap: 2,
  },
  points: {
    color: couleurs.rose,
    fontFamily: polices.titre,
    fontSize: 18,
  },
});
