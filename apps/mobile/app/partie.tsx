import {
  couleurs,
  DUREE_ECOUTE_S,
  espacements,
  NOMBRE_MANCHES,
  pointsManche,
  scorePartie,
  textes,
} from '@neon-blind/shared';
import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { Alert, BackHandler, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FondNeon } from '@/src/composants/FondNeon';
import { BandeauReponse } from '@/src/composants/partie/BandeauReponse';
import { ChronoCirculaire } from '@/src/composants/partie/ChronoCirculaire';
import { EnTetePartie } from '@/src/composants/partie/EnTetePartie';
import { GrilleChoix } from '@/src/composants/partie/GrilleChoix';
import { OndeSonore } from '@/src/composants/partie/OndeSonore';
import { PanneauErreur } from '@/src/composants/partie/PanneauErreur';
import { couleurRevelation, PanneauRevelation } from '@/src/composants/partie/PanneauRevelation';
import { PochetteRevelee } from '@/src/composants/partie/PochetteRevelee';
import { EcranResultats } from '@/src/composants/resultats/EcranResultats';
import { useEnregistrementSolo } from '@/src/partie/useEnregistrementSolo';
import { usePartieSolo } from '@/src/partie/usePartieSolo';
import { useNavigationUnique } from '@/src/navigation/useNavigationUnique';
import { nombreOuDefaut, themeValide } from '@/src/partie/parametres';
import { polices } from '@/src/polices';

/** Écran de jeu d'une partie Solo (Partie express) : écoute, réponses, révélation, puis Résultats. */
export default function EcranPartie() {
  // Réglages reçus dans l'adresse (Partie express : seulement le thème, le reste par défaut).
  // Les règles (packages/shared) ramènent ensuite chaque valeur dans les limites permises.
  const parametres = useLocalSearchParams<{ theme?: string; manches?: string; duree?: string }>();
  const theme = themeValide(parametres.theme);

  // L'écran ne s'éteint pas pendant la partie.
  useKeepAwake();

  const solo = usePartieSolo({
    theme,
    nombreManches: nombreOuDefaut(parametres.manches, NOMBRE_MANCHES.defaut),
    dureeEcouteS: nombreOuDefaut(parametres.duree, DUREE_ECOUTE_S.defaut),
  });
  const { partie, idPartie, manche, connexionPerdue, musiqueEnCours, pochette, pochettes } = solo;
  const { choisirTitre, choisirArtiste, rejouer } = solo;
  const { phase } = partie;
  const terminee = phase === 'terminee';
  /** Plus aucune manche jouable : extraits impossibles à charger (connexion ?). */
  const enErreur = connexionPerdue || partie.manches.length === 0;
  // Partie finie (et vraiment jouée) : elle part dans « Mes stats ».
  const enregistrement = useEnregistrementSolo(idPartie, terminee && !enErreur ? partie : null);

  /** Retour à l'accueil, une seule fois même si on appuie plusieurs fois. */
  const unique = useNavigationUnique();
  const retourAccueil = useMemo(() => unique(() => router.back()), [unique]);

  /** Demande confirmation avant de quitter une partie en cours. */
  const demanderQuitter = useCallback(() => {
    if (terminee || enErreur) {
      retourAccueil();
      return;
    }
    const t = textes.partie.quitter;
    Alert.alert(t.titre, t.message, [
      { text: t.annuler, style: 'cancel' },
      { text: t.confirmer, style: 'destructive', onPress: retourAccueil },
    ]);
  }, [terminee, enErreur, retourAccueil]);

  // Bouton « retour » d'Android : même confirmation que la croix.
  useFocusEffect(
    useCallback(() => {
      const abonnement = BackHandler.addEventListener('hardwareBackPress', () => {
        demanderQuitter();
        return true; // on gère nous-mêmes le retour
      });
      return () => abonnement.remove();
    }, [demanderQuitter]),
  );

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure}>
        {/* Nouvelle vue (remise en haut) à chaque passage entre le jeu et les Résultats. */}
        <ScrollView key={enErreur ? 'erreur' : terminee ? 'resultats' : 'jeu'} contentContainerStyle={styles.contenu}>
          {enErreur ? (
            <PanneauErreur onReessayer={rejouer} onAccueil={retourAccueil} />
          ) : terminee || !manche ? (
            <EcranResultats
              partie={partie}
              pochettes={pochettes}
              enregistrement={enregistrement}
              onRejouer={rejouer}
              onAccueil={retourAccueil}
            />
          ) : (
            <>
              <EnTetePartie
                numeroManche={partie.indexManche + 1}
                nombreManches={partie.manches.length}
                nomTheme={textes.themes[theme]}
                score={scorePartie(partie)}
                onQuitter={demanderQuitter}
              />

              <View style={styles.scene}>
                {/* Pendant l'écoute, le chrono ; à la révélation, la pochette prend sa place. */}
                {phase === 'revelation' ? (
                  <PochetteRevelee
                    pochette={pochette}
                    titre={manche.morceau.titre}
                    couleur={couleurRevelation(pointsManche(manche))}
                  />
                ) : (
                  <ChronoCirculaire
                    debutMs={manche.debutEcouteMs}
                    dureeMs={partie.reglages.dureeEcouteS * 1000}
                    actif={phase === 'ecoute'}
                  />
                )}
                <OndeSonore actif={musiqueEnCours} />
                <Text style={styles.statut}>
                  {phase === 'preparation' && textes.partie.chargement}
                  {phase === 'ecoute' && textes.partie.pochetteMasquee}
                </Text>
              </View>

              <View style={styles.bas}>
                {/* Écoute : d'abord le titre, puis (bon ou mauvais titre) l'artiste. */}
                {phase === 'ecoute' &&
                  (manche.reponseTitre ? (
                    <>
                      <BandeauReponse reponse={manche.reponseTitre} />
                      <GrilleChoix
                        question={textes.partie.questionArtiste}
                        choix={manche.choixArtistes}
                        reponse={manche.reponseArtiste}
                        actif
                        onChoisir={choisirArtiste}
                      />
                      {manche.reponseArtiste && <BandeauReponse question="artiste" reponse={manche.reponseArtiste} />}
                    </>
                  ) : (
                    <GrilleChoix
                      question={textes.partie.questionTitre}
                      choix={manche.choixTitres}
                      reponse={null}
                      actif
                      onChoisir={choisirTitre}
                    />
                  ))}

                {phase === 'revelation' && (
                  <PanneauRevelation
                    titre={manche.morceau.titre}
                    artiste={manche.morceau.artiste}
                    annee={manche.morceau.annee}
                    points={pointsManche(manche)}
                    suite={
                      partie.indexManche + 1 >= partie.manches.length
                        ? textes.partie.dernierResultat
                        : textes.partie.mancheSuivante
                    }
                  />
                )}
              </View>
            </>
          )}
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
  scene: {
    alignItems: 'center',
    gap: espacements.m,
  },
  statut: {
    minHeight: 16, // garde sa place même vide (pas de saut d'écran)
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  // Réserve la place des choix : l'écran ne « saute » pas entre les phases.
  bas: {
    minHeight: 260,
    gap: espacements.m,
  },
});
