import { couleurs, espacements, secondesAvantDepart, textes, THEMES } from '@neon-blind/shared';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Alert, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { ChronoCirculaire } from '@/src/composants/partie/ChronoCirculaire';
import { EnTetePartie } from '@/src/composants/partie/EnTetePartie';
import { GrilleChoix } from '@/src/composants/partie/GrilleChoix';
import { OndeSonore } from '@/src/composants/partie/OndeSonore';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { lueur, transparence } from '@/src/neon';
import { usePartieEnLigne } from '@/src/partie/usePartieEnLigne';
import { polices } from '@/src/polices';
import type { Salon } from '@/src/supabase/salons';

type Props = {
  salon: Salon;
  /** Quitter l'écran (après confirmation si la partie est en cours). */
  onQuitter: () => void;
};

/** Nom affiché d'un thème venu de la base (le code brut s'il est inconnu de cette version de l'app). */
function nomTheme(theme: string): string {
  const connu = THEMES.find((t) => t === theme);
  return connu ? textes.themes[connu] : theme;
}

/**
 * Écran de jeu d'une partie en ligne : tous les téléphones suivent l'horaire fixé par la base.
 * Étape 3.3 : écoute synchronisée et choix du titre (vérification et révélation à l'étape 3.4).
 */
export function PartieEnLigne({ salon, onQuitter }: Props) {
  const t = textes.partieEnLigne;
  useKeepAwake(); // l'écran ne s'éteint pas pendant la partie
  const partie = usePartieEnLigne(salon.id);
  const { phase, manche, prochaine, maintenantMs, decalageMs, reponse } = partie;
  const terminee = phase.phase === 'terminee';

  const demanderQuitter = useCallback(() => {
    if (terminee) {
      onQuitter();
      return;
    }
    Alert.alert(t.quitter.titre, t.quitter.message, [
      { text: t.quitter.annuler, style: 'cancel' },
      { text: t.quitter.confirmer, style: 'destructive', onPress: onQuitter },
    ]);
  }, [terminee, onQuitter, t]);

  // Bouton « retour » d'Android : même confirmation que la croix.
  useFocusEffect(
    useCallback(() => {
      const abonnement = BackHandler.addEventListener('hardwareBackPress', () => {
        demanderQuitter();
        return true;
      });
      return () => abonnement.remove();
    }, [demanderQuitter]),
  );

  const numeroAffiche = manche?.numero ?? prochaine?.numero ?? salon.nombreManches;

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure}>
        <ScrollView contentContainerStyle={styles.contenu}>
          <EnTetePartie
            numeroManche={numeroAffiche}
            nombreManches={salon.nombreManches}
            nomTheme={nomTheme(salon.theme)}
            score={0}
            onQuitter={demanderQuitter}
          />

          {!partie.pret ? (
            <View style={styles.centre}>
              <ActivityIndicator color={couleurs.cyan} />
              <Text style={styles.message}>{t.synchronisation}</Text>
            </View>
          ) : phase.phase === 'preparation' && prochaine ? (
            <View style={styles.centre}>
              <Text style={styles.libelle}>{t.commenceDans}</Text>
              <View style={styles.anneau}>
                <Text style={styles.chrono}>{secondesAvantDepart(prochaine.debutMs, maintenantMs)}</Text>
                <Text style={styles.libelle}>{t.uniteSecondes}</Text>
              </View>
            </View>
          ) : phase.phase === 'terminee' ? (
            <View style={styles.centre}>
              <TitreNeon variante="ecran" style={styles.texteCentre}>
                {t.terminee}
              </TitreNeon>
              <Text style={styles.message}>{t.termineeDetail}</Text>
              <BoutonSecondaire titre={t.retour} onPress={onQuitter} style={styles.large} />
            </View>
          ) : manche ? (
            <>
              <View style={styles.scene}>
                <ChronoCirculaire
                  // L'heure de départ du serveur, ramenée sur l'horloge du téléphone : même chrono partout.
                  debutMs={manche.debutMs - decalageMs}
                  dureeMs={salon.dureeEcouteS * 1000}
                  actif={phase.phase === 'ecoute'}
                />
                <OndeSonore actif={partie.musiqueEnCours} />
                <Text style={[styles.statut, partie.extraitEnErreur && styles.statutErreur]}>
                  {phase.phase === 'ecoute' &&
                    (partie.extraitEnErreur ? t.extraitIndisponible : textes.partie.pochetteMasquee)}
                </Text>
              </View>

              <View style={styles.bas}>
                {phase.phase === 'ecoute' &&
                  (manche.choixTitres ? (
                    <>
                      <GrilleChoix
                        question={textes.partie.questionTitre}
                        choix={manche.choixTitres}
                        reponse={null}
                        actif={reponse === null}
                        onChoisir={partie.choisirTitre}
                      />
                      {reponse !== null && (
                        <View style={styles.encart}>
                          <Text style={styles.reponse}>{t.taReponse(reponse)}</Text>
                          <Text style={styles.detail}>{t.verificationBientot}</Text>
                        </View>
                      )}
                    </>
                  ) : (
                    <Text style={styles.message}>{t.chargementChoix}</Text>
                  ))}

                {phase.phase === 'revelation' && (
                  <View style={styles.encart}>
                    <TitreNeon variante="section">{t.finEcoute}</TitreNeon>
                    <Text style={styles.detail}>{t.revelationBientot}</Text>
                    <Text style={styles.reponse}>
                      {prochaine
                        ? t.mancheSuivanteDans(secondesAvantDepart(prochaine.debutMs, maintenantMs))
                        : t.derniereManche}
                    </Text>
                  </View>
                )}
              </View>
            </>
          ) : null}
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
    gap: espacements.l,
    padding: espacements.l,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.l,
  },
  texteCentre: {
    textAlign: 'center',
  },
  large: {
    alignSelf: 'stretch',
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  anneau: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 3,
    borderColor: couleurs.rose,
    backgroundColor: transparence(couleurs.rose, 0.06),
    boxShadow: lueur(couleurs.rose, 22, 0.8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chrono: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 72,
    textShadowColor: couleurs.rose,
    textShadowRadius: 18,
  },
  scene: {
    alignItems: 'center',
    gap: espacements.m,
  },
  statut: {
    minHeight: 16,
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  statutErreur: {
    color: couleurs.rouge,
  },
  bas: {
    minHeight: 260,
    gap: espacements.m,
  },
  encart: {
    alignItems: 'center',
    gap: espacements.s,
  },
  reponse: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 15,
    textAlign: 'center',
  },
  detail: {
    color: couleurs.texteDiscret,
    fontSize: 13,
    textAlign: 'center',
  },
  message: {
    color: couleurs.texteDiscret,
    fontSize: 15,
    textAlign: 'center',
  },
});
