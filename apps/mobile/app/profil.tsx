import {
  arrondis,
  AVATARS,
  couleurs,
  erreurPseudo,
  espacements,
  nettoyerPseudo,
  PAYS,
  PSEUDO,
  textes,
  trouverPays,
  trouverRegion,
} from '@neon-blind/shared';
import * as Haptics from 'expo-haptics';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarNeon } from '@/src/composants/AvatarNeon';
import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { ListeChoix } from '@/src/composants/ListeChoix';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';
import { polices } from '@/src/polices';
import { useCompte } from '@/src/supabase/Compte';
import { type Profil, useProfil } from '@/src/supabase/Profil';

type Message = { texte: string; erreur: boolean } | null;

/** Écran Profil : pseudo, avatar, pays et région (ouvert depuis la pastille de l'accueil). */
export default function EcranProfil() {
  const t = textes.profil;
  const compte = useCompte();
  const { etat, recharger, enregistrer } = useProfil();

  if (etat.statut !== 'pret') {
    const horsLigne = compte.statut === 'horsLigne' || etat.statut === 'erreur';
    return (
      <FondNeon>
        <View style={styles.attente}>
          {horsLigne ? (
            <>
              <SymbolView name={icones.horsLigne} tintColor={couleurs.rouge} size={40} />
              <Text style={styles.texteAttente}>{t.horsLigne}</Text>
              <BoutonSecondaire titre={textes.partie.erreurConnexion.reessayer} onPress={recharger} />
            </>
          ) : (
            <>
              <ActivityIndicator color={couleurs.rose} />
              <Text style={styles.texteAttente}>{t.chargement}</Text>
            </>
          )}
        </View>
      </FondNeon>
    );
  }

  return <FormulaireProfil profil={etat.profil} enregistrer={enregistrer} />;
}

function FormulaireProfil({
  profil,
  enregistrer,
}: {
  profil: Profil;
  enregistrer: (profil: Profil) => Promise<boolean>;
}) {
  const t = textes.profil;
  // Brouillon : les changements ne partent dans la base qu'avec « Enregistrer ».
  const [brouillon, setBrouillon] = useState<Profil>(profil);
  const [listeOuverte, setListeOuverte] = useState<'pays' | 'region' | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  // Le message « enregistré » s'efface au bout de quelques secondes.
  useEffect(() => {
    if (!message || message.erreur) return;
    const minuterie = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(minuterie);
  }, [message]);

  const modifier = (changement: Partial<Profil>) => {
    setMessage(null);
    setBrouillon((avant) => ({ ...avant, ...changement }));
  };

  const erreur = erreurPseudo(brouillon.pseudo);
  const pays = trouverPays(brouillon.pays);
  const region = trouverRegion(brouillon.region);
  const aChange =
    nettoyerPseudo(brouillon.pseudo) !== profil.pseudo ||
    brouillon.avatar !== profil.avatar ||
    brouillon.pays !== profil.pays ||
    brouillon.region !== profil.region;

  const texteErreur =
    erreur === 'tropCourt'
      ? t.erreursPseudo.tropCourt(PSEUDO.min)
      : erreur === 'tropLong'
        ? t.erreursPseudo.tropLong(PSEUDO.max)
        : erreur === 'caracteres'
          ? t.erreursPseudo.caracteres
          : null;

  const surEnregistrer = async () => {
    setEnCours(true);
    const reussi = await enregistrer({ ...brouillon, pseudo: nettoyerPseudo(brouillon.pseudo) });
    setEnCours(false);
    if (reussi) {
      setBrouillon((avant) => ({ ...avant, pseudo: nettoyerPseudo(avant.pseudo) }));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    setMessage({ texte: reussi ? t.enregistre : t.erreurEnregistrement, erreur: !reussi });
  };

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.contenu} keyboardShouldPersistTaps="handled">
          {/* Aperçu : l'avatar et le pseudo tels qu'ils apparaîtront. */}
          <View style={styles.apercu}>
            <AvatarNeon avatar={brouillon.avatar} taille={88} allume />
            <Text style={styles.pseudoApercu} numberOfLines={1}>
              {nettoyerPseudo(brouillon.pseudo) || ' '}
            </Text>
          </View>

          <View style={styles.section}>
            <TitreNeon variante="section">{t.pseudo}</TitreNeon>
            <TextInput
              value={brouillon.pseudo}
              onChangeText={(pseudo) => modifier({ pseudo })}
              maxLength={PSEUDO.max + 5}
              autoCorrect={false}
              autoCapitalize="words"
              returnKeyType="done"
              accessibilityLabel={t.pseudo}
              style={[styles.champ, erreur !== null && styles.champErreur]}
            />
            <Text style={[styles.aide, texteErreur !== null && styles.aideErreur]}>
              {texteErreur ?? t.pseudoAide(PSEUDO.min, PSEUDO.max)}
            </Text>
          </View>

          <View style={styles.section}>
            <TitreNeon variante="section">{t.avatar}</TitreNeon>
            <View style={styles.grilleAvatars}>
              {AVATARS.map((avatar) => (
                <Pressable
                  key={avatar}
                  onPress={() => modifier({ avatar })}
                  accessibilityRole="button"
                  accessibilityLabel={t.avatars[avatar]}
                  accessibilityState={{ selected: avatar === brouillon.avatar }}
                  hitSlop={4}
                >
                  <AvatarNeon avatar={avatar} taille={46} allume={avatar === brouillon.avatar} />
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <CarteNeon style={styles.carteLieu}>
              <LigneChoix
                libelle={t.pays}
                valeur={pays?.nom ?? t.nonRenseigne}
                onPress={() => setListeOuverte('pays')}
              />
              <View style={styles.separateur} />
              <LigneChoix
                libelle={t.region}
                valeur={
                  !pays
                    ? t.nonRenseigne
                    : pays.regions.length === 0
                      ? t.pasDeRegion
                      : (region?.nom ?? t.nonRenseigne)
                }
                desactivee={!pays || pays.regions.length === 0}
                onPress={() => setListeOuverte('region')}
              />
            </CarteNeon>
            <Text style={styles.aide}>{t.pourquoiPays}</Text>
          </View>

          <View style={styles.espace} />

          {message && <Text style={[styles.message, message.erreur && styles.aideErreur]}>{message.texte}</Text>}
          <BoutonPrincipal
            titre={enCours ? t.enregistrement : t.enregistrer}
            icone={icones.valide}
            desactive={!aChange || erreur !== null || enCours}
            onPress={() => void surEnregistrer()}
          />
        </ScrollView>
      </SafeAreaView>

      <ListeChoix
        visible={listeOuverte === 'pays'}
        titre={t.choisirPays}
        elements={PAYS}
        choisi={brouillon.pays}
        avecAucun
        onChoisir={(code) => {
          // Nouveau pays : l'ancienne région ne va plus avec.
          modifier({ pays: code, region: code === brouillon.pays ? brouillon.region : null });
          setListeOuverte(null);
        }}
        onFermer={() => setListeOuverte(null)}
      />
      <ListeChoix
        visible={listeOuverte === 'region'}
        titre={t.choisirRegion}
        elements={pays?.regions ?? []}
        choisi={brouillon.region}
        avecAucun
        onChoisir={(code) => {
          modifier({ region: code });
          setListeOuverte(null);
        }}
        onFermer={() => setListeOuverte(null)}
      />
    </FondNeon>
  );
}

/** Ligne « Pays : France › » qui ouvre une liste de choix. */
function LigneChoix({
  libelle,
  valeur,
  desactivee = false,
  onPress,
}: {
  libelle: string;
  valeur: string;
  desactivee?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivee}
      accessibilityRole="button"
      accessibilityLabel={`${libelle} : ${valeur}`}
      accessibilityState={{ disabled: desactivee }}
      style={[styles.ligneChoix, desactivee && styles.ligneDesactivee]}
    >
      <Text style={styles.libelleChoix}>{libelle}</Text>
      <Text style={styles.valeurChoix} numberOfLines={1}>
        {valeur}
      </Text>
      {!desactivee && <SymbolView name={icones.suivant} tintColor={couleurs.texteDiscret} size={14} />}
    </Pressable>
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
  attente: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.l,
    padding: espacements.xl,
  },
  texteAttente: {
    color: couleurs.texteDiscret,
    fontSize: 15,
    textAlign: 'center',
  },
  apercu: {
    alignItems: 'center',
    gap: espacements.m,
  },
  pseudoApercu: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 24,
    letterSpacing: 1,
  },
  section: {
    gap: espacements.m,
  },
  champ: {
    color: couleurs.texte,
    fontFamily: polices.semiGras,
    fontSize: 18,
    paddingVertical: espacements.m,
    paddingHorizontal: espacements.l,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    borderColor: couleurs.rose,
    backgroundColor: couleurs.carte,
  },
  champErreur: {
    borderColor: couleurs.rouge,
  },
  aide: {
    color: couleurs.texteDiscret,
    fontSize: 12,
  },
  aideErreur: {
    color: couleurs.rouge,
  },
  grilleAvatars: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: espacements.m,
  },
  carteLieu: {
    paddingVertical: espacements.xs,
  },
  ligneChoix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.m,
    paddingVertical: espacements.m,
  },
  ligneDesactivee: {
    opacity: 0.5,
  },
  libelleChoix: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  valeurChoix: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 16,
    textAlign: 'right',
  },
  separateur: {
    height: 1,
    backgroundColor: couleurs.bordure,
  },
  espace: {
    flex: 1,
  },
  message: {
    color: couleurs.vert,
    fontFamily: polices.semiGras,
    textAlign: 'center',
  },
});
