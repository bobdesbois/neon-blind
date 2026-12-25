import { codeComplet, couleurs, espacements, nettoyerCode, textes } from '@neon-blind/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { icones } from '@/src/icones';
import { useCompte } from '@/src/supabase/Compte';
import { rejoindreSalon } from '@/src/supabase/salons';

/**
 * Écran ouvert par un lien d'invitation (cahier des charges §6) : `neonblind://join/K7NX`
 * (ou `exp://…/--/join/K7NX` dans Expo Go). On entre dans le salon dès que le compte est
 * connecté, puis la salle d'attente remplace cet écran.
 */
export default function EcranInvitation() {
  const t = textes.invitation;
  const { code: brut } = useLocalSearchParams<{ code?: string }>();
  const code = nettoyerCode(typeof brut === 'string' ? brut : '');
  const valide = codeComplet(code);
  const compte = useCompte();
  const [erreur, setErreur] = useState<string | null>(null);
  /** Une demande est partie : pas de deuxième essai en parallèle. */
  const demandee = useRef(false);

  const entrer = useCallback(async () => {
    if (demandee.current) return;
    demandee.current = true;
    setErreur(null);
    const resultat = await rejoindreSalon(code);
    if (resultat.ok) {
      router.replace({ pathname: '/salon', params: { id: resultat.salonId } });
    } else {
      demandee.current = false;
      setErreur(resultat.message);
    }
  }, [code]);

  useEffect(() => {
    if (valide && compte.statut === 'connecte') void entrer();
  }, [valide, compte.statut, entrer]);

  // Retour à l'onglet En ligne (l'app a pu être ouverte directement sur cet écran).
  const retour = () => router.replace('/en-ligne');

  let message: string;
  if (!valide) message = t.lienInvalide;
  else if (erreur) message = erreur;
  else if (compte.statut === 'horsLigne') message = t.horsLigne;
  else if (compte.statut === 'connexion') message = t.attenteConnexion;
  else message = t.entree(code);

  const probleme = !valide || erreur !== null || compte.statut === 'horsLigne';

  return (
    <FondNeon>
      <SafeAreaView style={styles.zone}>
        <View style={styles.centre}>
          {probleme ? (
            <SymbolView name={icones.horsLigne} tintColor={couleurs.rouge} size={36} />
          ) : (
            <ActivityIndicator color={couleurs.rose} />
          )}
          <Text style={styles.message}>{message}</Text>
          {valide && erreur !== null && (
            <BoutonSecondaire titre={t.reessayer} onPress={() => void entrer()} style={styles.bouton} />
          )}
          {probleme && <BoutonSecondaire titre={t.retour} onPress={retour} style={styles.bouton} />}
        </View>
      </SafeAreaView>
    </FondNeon>
  );
}

const styles = StyleSheet.create({
  zone: {
    flex: 1,
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.l,
    padding: espacements.xl,
  },
  message: {
    color: couleurs.texte,
    fontSize: 16,
    textAlign: 'center',
  },
  bouton: {
    alignSelf: 'stretch',
  },
});
