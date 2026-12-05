import {
  AVATAR_DEFAUT,
  CATALOGUE_TEST,
  couleurs,
  DECENNIES,
  DUREE_ECOUTE_S,
  espacements,
  NOMBRE_MANCHES,
  STYLES,
  textes,
  type ThemeId,
  THEMES,
  THEMES_PRINCIPAUX,
  themeJouable,
} from '@neon-blind/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarNeon } from '@/src/composants/AvatarNeon';
import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteGroupeThemes } from '@/src/composants/CarteGroupeThemes';
import { CarteTheme } from '@/src/composants/CarteTheme';
import { FondNeon } from '@/src/composants/FondNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';
import { useNavigationUnique } from '@/src/navigation/useNavigationUnique';
import { polices } from '@/src/polices';
import { useProfil } from '@/src/supabase/Profil';

const THEMES_DECENNIES = DECENNIES.map((annee) => `decennie-${annee}` as const);
const THEMES_STYLES = STYLES.map((style) => `style-${style}` as const);
/** Thèmes qui ont assez de morceaux pour une partie : les autres sont grisés. */
const THEMES_JOUABLES: ReadonlySet<ThemeId> = new Set(THEMES.filter((t) => themeJouable(CATALOGUE_TEST, t)));

/**
 * Accueil : choix du thème, « Partie express » et autres modes de jeu.
 * « Partie express » lance une partie Solo avec le thème choisi et les réglages par défaut ;
 * « Solo » ouvre les réglages de partie. Local et En ligne arrivent plus tard.
 */
export default function EcranAccueil() {
  const [themeChoisi, setThemeChoisi] = useState<ThemeId>('tous-styles');
  // Un seul écran ouvert, même si on appuie plusieurs fois sur un bouton.
  const unique = useNavigationUnique();
  const { etat: etatProfil } = useProfil();
  const profil = etatProfil.statut === 'pret' ? etatProfil.profil : null;

  const detailPartieExpress = textes.accueil.partieExpressDetail(
    NOMBRE_MANCHES.defaut,
    textes.themes[themeChoisi],
    DUREE_ECOUTE_S.defaut,
  );

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['top']}>
        <ScrollView contentContainerStyle={styles.contenu}>
          <View style={styles.entete}>
            <View style={styles.titres}>
              <TitreNeon variante="surtitre">{textes.nomApp}</TitreNeon>
              <TitreNeon variante="ecran">{textes.accueil.titre}</TitreNeon>
            </View>
            {/* Pastille du joueur : ouvre le profil. */}
            <Pressable
              onPress={unique(() => router.push('/profil'))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={textes.profil.ouvrir}
              style={styles.joueur}
            >
              {profil && (
                <Text style={styles.pseudo} numberOfLines={1}>
                  {profil.pseudo}
                </Text>
              )}
              <AvatarNeon avatar={profil?.avatar ?? AVATAR_DEFAUT} taille={40} />
            </Pressable>
          </View>

          <View style={styles.section}>
            <TitreNeon variante="section">{textes.accueil.choisisTonTheme}</TitreNeon>
            <View style={styles.grille}>
              {THEMES_PRINCIPAUX.map((theme) => (
                <CarteTheme
                  key={theme}
                  theme={theme}
                  choisi={theme === themeChoisi}
                  desactivee={!THEMES_JOUABLES.has(theme)}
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
                themesJouables={THEMES_JOUABLES}
                onChoisir={setThemeChoisi}
                style={styles.caseLarge}
              />
              <CarteGroupeThemes
                titre={textes.accueil.styles}
                detail={textes.accueil.stylesDetail}
                icone={icones.styles}
                themes={THEMES_STYLES}
                themeChoisi={themeChoisi}
                themesJouables={THEMES_JOUABLES}
                onChoisir={setThemeChoisi}
                style={styles.caseLarge}
              />
            </View>
          </View>

          <BoutonPrincipal
            titre={textes.accueil.partieExpress}
            detail={detailPartieExpress}
            icone={icones.jouer}
            onPress={unique(() => router.push({ pathname: '/partie', params: { theme: themeChoisi } }))}
          />

          <View style={styles.section}>
            <TitreNeon variante="section">{textes.accueil.autresModes}</TitreNeon>
            <View style={styles.rangeeModes}>
              <BoutonSecondaire
                titre={textes.accueil.solo}
                icone={icones.solo}
                onPress={unique(() => router.push({ pathname: '/reglages', params: { theme: themeChoisi } }))}
                style={styles.mode}
              />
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
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
  },
  titres: {
    flex: 1,
  },
  joueur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.s,
    maxWidth: '50%',
  },
  pseudo: {
    flexShrink: 1,
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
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
