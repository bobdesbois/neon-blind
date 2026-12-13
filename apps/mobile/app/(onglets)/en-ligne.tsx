import {
  arrondis,
  CATALOGUE_TEST,
  codeComplet,
  couleurs,
  DUREE_ECOUTE_S,
  espacements,
  nettoyerCode,
  NOMBRE_MANCHES,
  textes,
  type ThemeId,
  THEMES,
  themeJouable,
} from '@neon-blind/shared';
import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { ListeChoix } from '@/src/composants/ListeChoix';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { VoyantConnexion } from '@/src/composants/VoyantConnexion';
import { iconeDuTheme, icones } from '@/src/icones';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';
import { useNavigationUnique } from '@/src/navigation/useNavigationUnique';
import { useCompte } from '@/src/supabase/Compte';
import {
  type MaPartie,
  maPartieEnCours,
  rejoindrePartieRapide,
  rejoindreSalon,
  type Resultat,
} from '@/src/supabase/salons';

/** Thèmes qui ont assez de morceaux pour une partie (la base fait la même vérification). */
const THEMES_JOUABLES = THEMES.filter((t) => themeJouable(CATALOGUE_TEST, t)).map((t) => ({
  code: t,
  nom: textes.themes[t],
}));

/** Nom affiché d'un thème venu de la base (le code brut s'il est inconnu de cette version de l'app). */
function nomTheme(theme: string): string {
  const connu = THEMES.find((t) => t === theme);
  return connu ? textes.themes[connu] : theme;
}

/**
 * Onglet « En ligne » (cahier des charges §4.3) : partie rapide dans un salon public,
 * création d'un salon privé, ou entrée dans un salon avec son code.
 * Si on a quitté une partie pas encore finie (ou fermé l'app), on peut la reprendre.
 */
export default function EcranEnLigne() {
  const t = textes.enLigne;
  const compte = useCompte();
  const connecte = compte.statut === 'connecte';
  const [theme, setTheme] = useState<ThemeId>('tous-styles');
  const [listeOuverte, setListeOuverte] = useState(false);
  const [code, setCode] = useState('');
  /** Une demande est en route : les boutons attendent (pas de double salon). */
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  // Un seul écran de salon ouvert, même après plusieurs appuis.
  const unique = useNavigationUnique();

  // Partie à reprendre : vérifiée à chaque ouverture de l'onglet.
  const [aReprendre, setAReprendre] = useState<MaPartie | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!connecte) return;
      let actif = true;
      void maPartieEnCours().then((partie) => {
        if (actif) setAReprendre(partie);
      });
      return () => {
        actif = false;
      };
    }, [connecte]),
  );

  /** Lance une action ; si elle réussit, ouvre la salle d'attente du salon. */
  const agir = async (action: () => Promise<Resultat>) => {
    if (occupe) return;
    setOccupe(true);
    setErreur(null);
    const resultat = await action();
    setOccupe(false);
    if (resultat.ok) {
      setCode('');
      unique(() => router.push({ pathname: '/salon', params: { id: resultat.salonId } }))();
    } else {
      setErreur(resultat.message);
    }
  };

  const bloque = occupe || !connecte;

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['top']}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          <View>
            <TitreNeon variante="surtitre">{textes.nomApp}</TitreNeon>
            <TitreNeon variante="ecran">{t.titre}</TitreNeon>
          </View>

          {aReprendre && (
            <CarteNeon allumee couleur={couleurs.rose} style={styles.carteReprendre}>
              <Text style={styles.libelle}>{t.codeSalon(aReprendre.code)}</Text>
              <Text style={styles.texteReprendre}>
                {aReprendre.statut === 'en_cours'
                  ? t.partieEnCours(nomTheme(aReprendre.theme))
                  : t.salonEnAttente(nomTheme(aReprendre.theme))}
              </Text>
              <BoutonPrincipal
                titre={t.reprendre}
                icone={icones.jouer}
                onPress={unique(() => router.push({ pathname: '/salon', params: { id: aReprendre.id } }))}
              />
            </CarteNeon>
          )}

          <View style={styles.section}>
            <TitreNeon variante="section">{t.theme}</TitreNeon>
            <Pressable
              onPress={() => setListeOuverte(true)}
              accessibilityRole="button"
              accessibilityLabel={`${t.theme} : ${textes.themes[theme]}. ${t.changerTheme}`}
            >
              <CarteNeon allumee couleur={couleurs.cyan} style={styles.carteTheme}>
                <SymbolView name={iconeDuTheme(theme)} tintColor={couleurs.cyan} size={22} />
                <Text style={styles.nomTheme} numberOfLines={1}>
                  {textes.themes[theme]}
                </Text>
                <Text style={styles.changer}>{t.changerTheme}</Text>
              </CarteNeon>
            </Pressable>
          </View>

          <BoutonPrincipal
            titre={t.partieRapide}
            detail={t.partieRapideDetail(textes.themes[theme], NOMBRE_MANCHES.defaut, DUREE_ECOUTE_S.defaut)}
            icone={icones.jouer}
            desactive={bloque}
            onPress={() => void agir(() => rejoindrePartieRapide(theme))}
          />

          <View style={styles.section}>
            <TitreNeon variante="section">{t.entreAmis}</TitreNeon>
            <BoutonSecondaire
              titre={t.creerSalon}
              icone={icones.prive}
              desactive={bloque}
              // Les réglages (durée, manches) se choisissent d'abord, sur l'écran Réglages.
              onPress={unique(() => router.push({ pathname: '/reglages', params: { theme, mode: 'prive' } }))}
            />
            <Text style={styles.libelle}>{t.rejoindreAvecCode}</Text>
            <View style={styles.rangeeCode}>
              <TextInput
                value={code}
                onChangeText={(saisie) => setCode(nettoyerCode(saisie))}
                placeholder={t.exempleCode}
                placeholderTextColor={transparence(couleurs.texteDiscret, 0.4)}
                autoCapitalize="characters"
                autoCorrect={false}
                autoComplete="off"
                returnKeyType="go"
                onSubmitEditing={() => {
                  if (codeComplet(code) && !bloque) void agir(() => rejoindreSalon(code));
                }}
                accessibilityLabel={t.rejoindreAvecCode}
                style={[styles.champCode, codeComplet(code) && styles.champCodeComplet]}
              />
              <BoutonSecondaire
                titre={t.rejoindre}
                icone={icones.rejoindre}
                desactive={bloque || !codeComplet(code)}
                onPress={() => void agir(() => rejoindreSalon(code))}
                style={styles.boutonRejoindre}
              />
            </View>
          </View>

          {erreur && <Text style={styles.erreur}>{erreur}</Text>}
          {compte.statut === 'horsLigne' && <Text style={styles.erreur}>{t.horsLigne}</Text>}

          <VoyantConnexion />
        </ScrollView>
      </SafeAreaView>

      <ListeChoix
        visible={listeOuverte}
        titre={t.choisirTheme}
        elements={THEMES_JOUABLES}
        choisi={theme}
        onChoisir={(choix) => {
          const trouve = THEMES.find((th) => th === choix);
          if (trouve) setTheme(trouve);
          setListeOuverte(false);
        }}
        onFermer={() => setListeOuverte(false)}
      />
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
    paddingBottom: espacements.xxl,
  },
  section: {
    gap: espacements.m,
  },
  carteReprendre: {
    gap: espacements.s,
  },
  texteReprendre: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 16,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  carteTheme: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
  },
  nomTheme: {
    flex: 1,
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 16,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  changer: {
    color: couleurs.cyan,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  rangeeCode: {
    flexDirection: 'row',
    gap: espacements.s,
  },
  champCode: {
    flex: 1,
    paddingHorizontal: espacements.l,
    paddingVertical: espacements.s,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
    color: couleurs.rose,
    fontFamily: polices.titre,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
  },
  champCodeComplet: {
    borderColor: couleurs.rose,
    boxShadow: lueur(couleurs.rose, 10, 0.6),
  },
  boutonRejoindre: {
    flex: 1,
    justifyContent: 'center',
  },
  erreur: {
    color: couleurs.rouge,
    fontSize: 14,
    textAlign: 'center',
  },
});
