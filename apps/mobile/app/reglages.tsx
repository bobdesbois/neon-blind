import {
  CATALOGUE_TEST,
  couleurs,
  DUREE_ECOUTE_S,
  espacements,
  manchesMax,
  NOMBRE_MANCHES,
  textes,
  type ThemeId,
  THEMES,
  themeJouable,
} from '@neon-blind/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoutonPrincipal } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { CurseurNeon } from '@/src/composants/CurseurNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { PastilleNeon } from '@/src/composants/PastilleNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { iconeDuTheme, icones } from '@/src/icones';
import { polices } from '@/src/polices';

/** Thème reçu dans l'adresse de l'écran : s'il est inconnu ou injouable, on prend « Tous styles ». */
function themeValide(valeur: string | undefined): ThemeId {
  const theme = THEMES.find((t) => t === valeur);
  return theme && themeJouable(CATALOGUE_TEST, theme) ? theme : 'tous-styles';
}

/** Réglages d'une partie Solo (bouton « Solo » de l'accueil) : durée d'écoute et nombre de manches. */
export default function EcranReglages() {
  const t = textes.reglages;
  const { theme: parametreTheme } = useLocalSearchParams<{ theme?: string }>();
  const theme = themeValide(parametreTheme);
  const nomTheme = textes.themes[theme];
  const max = manchesMax(CATALOGUE_TEST, theme);

  const [dureeEcouteS, setDureeEcouteS] = useState<number>(DUREE_ECOUTE_S.defaut);
  const [nombreManches, setNombreManches] = useState<number>(NOMBRE_MANCHES.defaut);
  const manchesGrisees = NOMBRE_MANCHES.choix.some((n) => n > max);

  const lancer = () =>
    // « replace » : en quittant la partie, on revient à l'accueil (pas à ces réglages).
    router.replace({
      pathname: '/partie',
      params: { theme, manches: String(nombreManches), duree: String(dureeEcouteS) },
    });

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.contenu}>
          {/* Thème choisi sur l'accueil. */}
          <CarteNeon allumee couleur={couleurs.rose} style={styles.carteTheme}>
            <SymbolView name={iconeDuTheme(theme)} tintColor={couleurs.rose} size={30} />
            <View style={styles.textesTheme}>
              <Text style={styles.surtitre}>{t.theme}</Text>
              <Text style={styles.nomTheme}>{nomTheme}</Text>
              <Text style={styles.detail}>{t.extraitsDisponibles(max)}</Text>
            </View>
            <Pressable onPress={() => router.back()} hitSlop={10} accessibilityRole="button">
              <Text style={styles.lien}>{t.changerTheme}</Text>
            </Pressable>
          </CarteNeon>

          {/* Durée d'écoute. */}
          <View style={styles.section}>
            <View style={styles.enteteSection}>
              <View style={styles.textesSection}>
                <TitreNeon variante="section">{t.dureeEcoute}</TitreNeon>
                <Text style={styles.detail}>{t.dureeDetail}</Text>
              </View>
              {dureeEcouteS === DUREE_ECOUTE_S.defaut && <Text style={styles.parDefaut}>{t.parDefaut}</Text>}
            </View>
            <Text style={styles.valeur}>
              {dureeEcouteS}
              <Text style={styles.unite}> s</Text>
            </Text>
            <CurseurNeon
              valeur={dureeEcouteS}
              min={DUREE_ECOUTE_S.min}
              max={DUREE_ECOUTE_S.max}
              pas={DUREE_ECOUTE_S.pas}
              onChange={setDureeEcouteS}
              libelleAccessible={t.dureeEcoute}
              texteValeur={t.secondes}
            />
          </View>

          {/* Nombre de manches (pas plus que d'extraits dans le thème). */}
          <View style={styles.section}>
            <View style={styles.enteteSection}>
              <TitreNeon variante="section">{t.nombreManches}</TitreNeon>
              {nombreManches === NOMBRE_MANCHES.defaut && <Text style={styles.parDefaut}>{t.parDefaut}</Text>}
            </View>
            <View style={styles.rangee}>
              {NOMBRE_MANCHES.choix.map((n) => (
                <PastilleNeon
                  key={n}
                  libelle={String(n)}
                  choisie={n === nombreManches}
                  desactivee={n > max}
                  onPress={() => setNombreManches(n)}
                  style={styles.choixManches}
                />
              ))}
            </View>
            {manchesGrisees && <Text style={styles.detail}>{t.manchesLimitees(max)}</Text>}
          </View>

          <View style={styles.espace} />

          <BoutonPrincipal
            titre={t.lancer}
            detail={t.resume(nombreManches, nomTheme, dureeEcouteS)}
            icone={icones.jouer}
            onPress={lancer}
          />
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
    flexGrow: 1,
    gap: espacements.xl,
    padding: espacements.l,
  },
  carteTheme: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
  },
  textesTheme: {
    flex: 1,
    gap: 2,
  },
  surtitre: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  nomTheme: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 18,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  lien: {
    color: couleurs.cyan,
    fontFamily: polices.semiGras,
    fontSize: 12,
  },
  section: {
    gap: espacements.m,
  },
  enteteSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: espacements.m,
  },
  textesSection: {
    flex: 1,
    gap: espacements.xs,
  },
  detail: {
    color: couleurs.texteDiscret,
    fontSize: 12,
  },
  parDefaut: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
  },
  valeur: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 44,
    textShadowColor: couleurs.rose,
    textShadowRadius: 14,
  },
  unite: {
    color: couleurs.texteDiscret,
    fontSize: 20,
  },
  rangee: {
    flexDirection: 'row',
    gap: espacements.s,
  },
  choixManches: {
    flex: 1,
  },
  // Pousse le bouton « Lancer » vers le bas de l'écran.
  espace: {
    flex: 1,
  },
});
