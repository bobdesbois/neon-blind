import {
  DECENNIES,
  DUREE_ECOUTE_S,
  espacements,
  NOMBRE_MANCHES,
  STYLES,
  textes,
  type ThemeId,
  THEMES_PRINCIPAUX,
} from '@neon-blind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteGroupeThemes } from '@/src/composants/CarteGroupeThemes';
import { CarteTheme } from '@/src/composants/CarteTheme';
import { FondNeon } from '@/src/composants/FondNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';

const THEMES_DECENNIES = DECENNIES.map((annee) => `decennie-${annee}` as const);
const THEMES_STYLES = STYLES.map((style) => `style-${style}` as const);

/**
 * Accueil : choix du thème, « Partie express » et autres modes de jeu.
 * Pour l'instant, seul le choix du thème réagit ; les parties arrivent à l'étape 1.
 */
export default function EcranAccueil() {
  const [themeChoisi, setThemeChoisi] = useState<ThemeId>('tous-styles');

  const detailPartieExpress = textes.accueil.partieExpressDetail(
    NOMBRE_MANCHES.defaut,
    textes.themes[themeChoisi],
    DUREE_ECOUTE_S.defaut,
  );

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['top']}>
        <ScrollView contentContainerStyle={styles.contenu}>
          <View>
            <TitreNeon variante="surtitre">{textes.nomApp}</TitreNeon>
            <TitreNeon variante="ecran">{textes.accueil.titre}</TitreNeon>
          </View>

          <View style={styles.section}>
            <TitreNeon variante="section">{textes.accueil.choisisTonTheme}</TitreNeon>
            <View style={styles.grille}>
              {THEMES_PRINCIPAUX.map((theme) => (
                <CarteTheme
                  key={theme}
                  theme={theme}
                  choisi={theme === themeChoisi}
                  onPress={() => setThemeChoisi(theme)}
                  style={theme === 'tous-styles' ? styles.caseLarge : styles.caseGrille}
                />
              ))}
              <CarteGroupeThemes
                titre={textes.accueil.decennies}
                detail={textes.accueil.decenniesDetail}
                icone={icones.decennies}
                themes={THEMES_DECENNIES}
                themeChoisi={themeChoisi}
                onChoisir={setThemeChoisi}
                style={styles.caseLarge}
              />
              <CarteGroupeThemes
                titre={textes.accueil.styles}
                detail={textes.accueil.stylesDetail}
                icone={icones.styles}
                themes={THEMES_STYLES}
                themeChoisi={themeChoisi}
                onChoisir={setThemeChoisi}
                style={styles.caseLarge}
              />
            </View>
          </View>

          <BoutonPrincipal
            titre={textes.accueil.partieExpress}
            detail={detailPartieExpress}
            icone={icones.jouer}
            // Provisoire (étape 1.3) : ouvre le test du son. Lancera la partie à l'étape 1.4.
            onPress={() => router.push('/test-son')}
          />

          <View style={styles.section}>
            <TitreNeon variante="section">{textes.accueil.autresModes}</TitreNeon>
            <View style={styles.rangeeModes}>
              <BoutonSecondaire titre={textes.accueil.solo} icone={icones.solo} style={styles.mode} />
              <BoutonSecondaire titre={textes.accueil.local} icone={icones.local} style={styles.mode} />
              <BoutonSecondaire
                titre={textes.accueil.enLigne}
                icone={icones.mondeEnLigne}
                style={styles.mode}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </FondNeon>
  );
}

const styles = StyleSheet.create({
  zoneSure: {
    flex: 1,
  },
  contenu: {
    gap: espacements.xl,
    padding: espacements.l,
    paddingBottom: espacements.xxl,
  },
  section: {
    gap: espacements.m,
  },
  grille: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacements.m,
  },
  // Deux cartes par ligne.
  caseGrille: {
    flexBasis: '45%',
    flexGrow: 1,
  },
  // Prend toute la largeur : la place de deux cartes.
  caseLarge: {
    flexBasis: '100%',
  },
  rangeeModes: {
    flexDirection: 'row',
    gap: espacements.s,
  },
  mode: {
    flex: 1,
  },
});
