import { arrondis, CATALOGUE_TEST, couleurs, espacements, melanger, textes } from '@neon-blind/shared';
import { Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLecteurExtrait } from '@/src/audio/useLecteurExtrait';
import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { icones } from '@/src/icones';
import { lueur } from '@/src/neon';
import { polices } from '@/src/polices';

const t = textes.testSon;

/**
 * Écran provisoire (étape 1.3) : joue les extraits du catalogue de test un par un,
 * pour vérifier le son, le préchargement et la mesure du vrai démarrage.
 */
export default function EcranTestSon() {
  // Les morceaux du catalogue, dans un ordre au hasard (tiré une seule fois).
  const morceaux = useMemo(() => melanger(CATALOGUE_TEST, Math.random), []);
  const [index, setIndex] = useState(0);
  const [delaiMs, setDelaiMs] = useState<number | null>(null);
  const heureAppui = useRef<number | null>(null);

  const lecteur = useLecteurExtrait({
    onDemarrage: (debutMs) => {
      if (heureAppui.current !== null) setDelaiMs(Math.round(debutMs - heureAppui.current));
    },
  });
  const { charger, precharger } = lecteur;

  const morceau = morceaux[index % morceaux.length]!;
  const suivant = morceaux[(index + 1) % morceaux.length]!;

  // À chaque morceau : on le charge, et on précharge le suivant.
  useEffect(() => {
    setDelaiMs(null);
    heureAppui.current = null;
    void charger(morceau.deezerId);
    void precharger(suivant.deezerId);
  }, [charger, precharger, morceau.deezerId, suivant.deezerId]);

  const enLecture = lecteur.etat === 'lecture';
  const progression = lecteur.dureeS > 0 ? Math.min(1, lecteur.positionS / lecteur.dureeS) : 0;

  const basculerLecture = () => {
    if (enLecture) {
      lecteur.mettreEnPause();
    } else {
      if (lecteur.debutMs === null) heureAppui.current = Date.now();
      lecteur.jouer();
    }
  };

  return (
    <FondNeon>
      <Stack.Screen options={{ title: t.titre }} />
      <SafeAreaView style={styles.zoneSure} edges={['bottom']}>
        <View style={styles.contenu}>
          <CarteNeon allumee={enLecture} couleur={couleurs.cyan} style={styles.carte}>
            <Text style={styles.compteur}>{t.morceau(index + 1, morceaux.length)}</Text>
            <Text style={styles.titre}>{morceau.titre}</Text>
            <Text style={styles.artiste}>
              {morceau.artiste} · {morceau.annee}
            </Text>

            <View style={styles.barre}>
              <View style={[styles.barreRemplie, { width: `${progression * 100}%` }]} />
            </View>
            <View style={styles.ligne}>
              <Text style={[styles.etat, lecteur.etat === 'erreur' && styles.etatErreur]}>
                {t.etats[lecteur.etat]}
              </Text>
              <Text style={styles.temps}>
                {lecteur.positionS.toFixed(1)} s / {Math.round(lecteur.dureeS || 30)} s
              </Text>
            </View>

            {lecteur.erreur && <Text style={styles.erreur}>{lecteur.erreur}</Text>}
            {delaiMs !== null && <Text style={styles.delai}>{t.delaiDemarrage(delaiMs)}</Text>}
          </CarteNeon>

          <BoutonPrincipal
            titre={enLecture ? t.pause : t.jouer}
            icone={icones.jouer}
            onPress={basculerLecture}
          />
          <BoutonSecondaire titre={t.suivant} onPress={() => setIndex((i) => i + 1)} />
        </View>
      </SafeAreaView>
    </FondNeon>
  );
}

const styles = StyleSheet.create({
  zoneSure: {
    flex: 1,
  },
  contenu: {
    flex: 1,
    justifyContent: 'center',
    gap: espacements.xl,
    padding: espacements.l,
  },
  carte: {
    gap: espacements.s,
  },
  compteur: {
    color: couleurs.cyan,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  titre: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 24,
  },
  artiste: {
    color: couleurs.texteDiscret,
    fontSize: 15,
  },
  barre: {
    height: 6,
    marginTop: espacements.m,
    borderRadius: arrondis.pilule,
    backgroundColor: couleurs.bordure,
    overflow: 'hidden',
  },
  barreRemplie: {
    height: '100%',
    borderRadius: arrondis.pilule,
    backgroundColor: couleurs.cyan,
    boxShadow: lueur(couleurs.cyan, 8, 0.9),
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  etat: {
    color: couleurs.texte,
    fontFamily: polices.semiGras,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  etatErreur: {
    color: couleurs.rouge,
  },
  temps: {
    color: couleurs.texteDiscret,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  erreur: {
    color: couleurs.rouge,
    fontSize: 13,
  },
  delai: {
    color: couleurs.vert,
    fontSize: 13,
  },
});
