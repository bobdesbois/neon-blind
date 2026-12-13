import { couleurs, espacements, secondesAvantDepart, textes, THEMES } from '@neon-blind/shared';
import { useKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, Alert, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FondNeon } from '@/src/composants/FondNeon';
import { BandeauReponse } from '@/src/composants/partie/BandeauReponse';
import { ChronoCirculaire } from '@/src/composants/partie/ChronoCirculaire';
import { ClassementProvisoire } from '@/src/composants/partie/ClassementProvisoire';
import { EnTetePartie } from '@/src/composants/partie/EnTetePartie';
import { GrilleChoix } from '@/src/composants/partie/GrilleChoix';
import { OndeSonore } from '@/src/composants/partie/OndeSonore';
import { couleurRevelation, PanneauRevelation } from '@/src/composants/partie/PanneauRevelation';
import { PochetteRevelee } from '@/src/composants/partie/PochetteRevelee';
import { ResultatsEnLigne } from '@/src/composants/resultats/ResultatsEnLigne';
import { lueur, transparence } from '@/src/neon';
import { usePartieEnLigne } from '@/src/partie/usePartieEnLigne';
import { polices } from '@/src/polices';
import type { Salon } from '@/src/supabase/salons';

type Props = {
  salon: Salon;
  /** Quitter l'écran (après confirmation si la partie est en cours). */
  onQuitter: () => void;
  /** Fin de partie : « Rejouer » (revanche aux mêmes réglages). */
  onRejouer: () => void;
  rejouerEnCours: boolean;
  erreurRejouer: string | null;
};

/** Nom affiché d'un thème venu de la base (le code brut s'il est inconnu de cette version de l'app). */
function nomTheme(theme: string): string {
  const connu = THEMES.find((t) => t === theme);
  return connu ? textes.themes[connu] : theme;
}

/**
 * Écran de jeu d'une partie en ligne : tous les téléphones suivent l'horaire fixé par la base.
 * Écoute synchronisée, réponses vérifiées par la base (titre puis artiste, comme en Solo),
 * révélation avec la pochette et le classement provisoire, puis les résultats (podium, revanche).
 */
export function PartieEnLigne({ salon, onQuitter, onRejouer, rejouerEnCours, erreurRejouer }: Props) {
  const t = textes.partieEnLigne;
  useKeepAwake(); // l'écran ne s'éteint pas pendant la partie
  const partie = usePartieEnLigne(salon.id);
  const { phase, manche, prochaine, maintenantMs, decalageMs, mesReponses, revelation } = partie;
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
  /** Mes points à la manche révélée (d'après la base). */
  const pointsDeLaManche = revelation?.classement.find((c) => c.userId === partie.userId)?.pointsManche ?? 0;

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure}>
        <ScrollView contentContainerStyle={styles.contenu}>
          {/* Les résultats ont leur propre en-tête. */}
          {!(terminee && partie.resultats) && (
            <EnTetePartie
              numeroManche={numeroAffiche}
              nombreManches={salon.nombreManches}
              nomTheme={nomTheme(salon.theme)}
              score={partie.score}
              onQuitter={demanderQuitter}
            />
          )}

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
            partie.resultats ? (
              <ResultatsEnLigne
                salon={salon}
                resultats={partie.resultats}
                pochettes={partie.pochettes}
                userId={partie.userId}
                onRejouer={onRejouer}
                rejouerEnCours={rejouerEnCours}
                erreurRejouer={erreurRejouer}
                onRetour={onQuitter}
              />
            ) : (
              <View style={styles.centre}>
                <ActivityIndicator color={couleurs.rose} />
                <Text style={styles.message}>{textes.resultatsEnLigne.chargement}</Text>
              </View>
            )
          ) : manche ? (
            <>
              <View style={styles.scene}>
                {/* Pendant l'écoute, le chrono ; à la révélation, la pochette prend sa place. */}
                {phase.phase === 'revelation' && revelation ? (
                  <PochetteRevelee
                    pochette={partie.pochette}
                    titre={revelation.titre}
                    couleur={couleurRevelation(pointsDeLaManche)}
                  />
                ) : (
                  <ChronoCirculaire
                    // L'heure de départ du serveur, ramenée sur l'horloge du téléphone : même chrono partout.
                    debutMs={manche.debutMs - decalageMs}
                    dureeMs={salon.dureeEcouteS * 1000}
                    actif={phase.phase === 'ecoute'}
                  />
                )}
                <OndeSonore actif={partie.musiqueEnCours} />
                <Text style={[styles.statut, partie.extraitEnErreur && styles.statutErreur]}>
                  {phase.phase === 'ecoute' &&
                    (partie.extraitEnErreur ? t.extraitIndisponible : textes.partie.pochetteMasquee)}
                </Text>
              </View>

              <View style={styles.bas}>
                {/* Écoute : d'abord le titre, puis (bon ou mauvais titre) l'artiste — c'est la base qui dit juste ou faux. */}
                {phase.phase === 'ecoute' &&
                  (mesReponses.titre ? (
                    <>
                      <BandeauReponse reponse={mesReponses.titre} />
                      <GrilleChoix
                        question={textes.partie.questionArtiste}
                        choix={mesReponses.choixArtistes ?? []}
                        reponse={mesReponses.artiste}
                        actif={!mesReponses.envoi && !mesReponses.close}
                        onChoisir={partie.choisirArtiste}
                      />
                      {mesReponses.artiste && <BandeauReponse question="artiste" reponse={mesReponses.artiste} />}
                    </>
                  ) : manche.choixTitres ? (
                    <GrilleChoix
                      question={textes.partie.questionTitre}
                      choix={manche.choixTitres}
                      reponse={null}
                      actif={!mesReponses.envoi && !mesReponses.close}
                      onChoisir={partie.choisirTitre}
                    />
                  ) : (
                    <Text style={styles.message}>{t.chargementChoix}</Text>
                  ))}
                {phase.phase === 'ecoute' && (mesReponses.envoi || mesReponses.close) && (
                  <Text style={styles.detail}>{mesReponses.envoi ? t.envoi : t.tropTard}</Text>
                )}

                {phase.phase === 'revelation' &&
                  (revelation ? (
                    <>
                      <PanneauRevelation
                        titre={revelation.titre}
                        artiste={revelation.artiste}
                        annee={revelation.annee}
                        points={pointsDeLaManche}
                        suite={
                          prochaine
                            ? t.mancheSuivanteDans(secondesAvantDepart(prochaine.debutMs, maintenantMs))
                            : t.derniereManche
                        }
                      />
                      <ClassementProvisoire classement={revelation.classement} userId={partie.userId} />
                    </>
                  ) : (
                    <View style={styles.encart}>
                      <ActivityIndicator color={couleurs.violet} />
                      <Text style={styles.detail}>{t.revelationChargement}</Text>
                    </View>
                  ))}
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
