import {
  arrondis,
  couleurs,
  espacements,
  lienInvitation,
  SALON,
  secondesAvantDepart,
  serveurExpoGo,
  textes,
  THEMES,
} from '@neon-blind/shared';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarNeon } from '@/src/composants/AvatarNeon';
import { BoutonPrincipal, BoutonSecondaire } from '@/src/composants/BoutonsNeon';
import { CarteNeon } from '@/src/composants/CarteNeon';
import { FondNeon } from '@/src/composants/FondNeon';
import { PartieEnLigne } from '@/src/composants/partie/PartieEnLigne';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';
import { useNavigationUnique } from '@/src/navigation/useNavigationUnique';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';
import { useSalon } from '@/src/salon/useSalon';
import { quitterSalon, rejouerSalon, type Salon } from '@/src/supabase/salons';

/** Nom affiché d'un thème venu de la base (le code brut s'il est inconnu de cette version de l'app). */
function nomTheme(theme: string): string {
  const connu = THEMES.find((t) => t === theme);
  return connu ? textes.themes[connu] : theme;
}

/**
 * Pendant le développement : le serveur du projet ouvert dans Expo Go (« 192.168.1.172:8081 »),
 * pris dans la première des adresses données par Expo qui convient. Sans lui, la page d'invitation
 * ne saurait pas rouvrir Expo Go sur le salon.
 */
function serveurDeDeveloppement(code: string): string | undefined {
  if (!__DEV__) return undefined;
  const sources = [Constants.expoConfig?.hostUri, Constants.linkingUri, Linking.createURL(`join/${code}`)];
  for (const source of sources) {
    const serveur = source ? serveurExpoGo(source) : undefined;
    if (serveur) return serveur;
  }
  console.warn('Invitation (développement) : serveur Expo Go introuvable dans', sources);
  return undefined;
}

/**
 * Ouvre le menu de partage du téléphone (WhatsApp, SMS…) avec le code et le lien d'invitation.
 * Pendant le développement, le lien emporte aussi le serveur du projet ouvert dans Expo Go.
 */
async function inviter(salon: Salon): Promise<void> {
  const serveurDev = serveurDeDeveloppement(salon.code);
  try {
    await Share.share({
      message: textes.salon.messageInvitation(nomTheme(salon.theme), salon.code, lienInvitation(salon.code, serveurDev)),
    });
  } catch (e: unknown) {
    console.warn('Invitation : partage impossible', e);
  }
}

/**
 * Salle d'attente d'un salon en ligne (cahier des charges §5) : code à partager, joueurs en
 * direct, compte à rebours (salon public) ou « Lancer maintenant » (créateur d'un salon privé).
 * Quitter l'écran tant que la partie n'a pas commencé fait quitter le salon.
 */
export default function EcranSalon() {
  const t = textes.salon;
  const { id } = useLocalSearchParams<{ id?: string }>();
  const salonId = typeof id === 'string' ? id : null;
  const { etat, userId, presents, maintenantServeurMs, lancer, recharger } = useSalon(salonId);
  const unique = useNavigationUnique();

  // En quittant l'écran (bouton, geste, touche retour Android) pendant l'attente : on quitte le salon.
  // (Type réduit à ce qu'on utilise : l'événement « beforeRemove » de la pile d'écrans.)
  const navigation = useNavigation<{ addListener: (evenement: 'beforeRemove', rappel: () => void) => () => void }>();
  const enAttente = useRef(false);
  enAttente.current = etat.statut === 'pret' && etat.salon.statut === 'attente';
  useEffect(() => {
    return navigation.addListener('beforeRemove', () => {
      if (enAttente.current && salonId) void quitterSalon(salonId);
    });
  }, [navigation, salonId]);

  const fermer = () => router.back();

  // « Rejouer » en fin de partie : la base rejoint (ou crée) la revanche, et on y va.
  const [revanche, setRevanche] = useState<{ enCours: boolean; erreur: string | null }>({ enCours: false, erreur: null });
  const revancheDemandee = useRef(false);
  const rejouer = async () => {
    if (!salonId || revancheDemandee.current) return;
    revancheDemandee.current = true;
    setRevanche({ enCours: true, erreur: null });
    const resultat = await rejouerSalon(salonId);
    if (resultat.ok) {
      router.replace({ pathname: '/salon', params: { id: resultat.salonId } });
    } else {
      revancheDemandee.current = false;
      setRevanche({ enCours: false, erreur: resultat.message });
    }
  };

  // La partie a démarré : l'écran de jeu remplace la salle d'attente.
  if (etat.statut === 'pret' && (etat.salon.statut === 'en_cours' || etat.salon.statut === 'terminee')) {
    return (
      <PartieEnLigne
        salon={etat.salon}
        onQuitter={fermer}
        onRejouer={() => void rejouer()}
        rejouerEnCours={revanche.enCours}
        erreurRejouer={revanche.erreur}
      />
    );
  }

  let contenu: ReactNode;
  if (etat.statut === 'pret') {
    const salon = etat.salon;
    const estCreateur = salon.createur === userId;
    contenu = (
      <>
        <CarteNeon allumee couleur={couleurs.rose} style={styles.carteCode}>
          <Text style={styles.libelle}>{t.code}</Text>
          <Text style={styles.code} accessibilityLabel={`${t.code} : ${[...salon.code].join(' ')}`}>
            {salon.code}
          </Text>
          {salon.prive && salon.statut === 'attente' && <Text style={styles.detail}>{t.partagerCode}</Text>}
          {salon.statut === 'attente' && (
            <BoutonSecondaire
              titre={t.inviter}
              icone={icones.partager}
              onPress={() => void inviter(salon)}
              style={styles.boutonInviter}
            />
          )}
        </CarteNeon>

        <Text style={styles.reglages}>
          {t.reglages(nomTheme(salon.theme), salon.nombreManches, salon.dureeEcouteS)}
        </Text>

        <View style={styles.zoneEtat}>
          <EtatDuSalon
            salon={salon}
            estCreateur={estCreateur}
            maintenantServeurMs={maintenantServeurMs}
            onLancer={() => void lancer()}
            onSolo={unique(() => router.replace({ pathname: '/partie', params: { theme: salon.theme } }))}
          />
        </View>

        <View style={styles.section}>
          <TitreNeon variante="section">{t.joueurs(salon.joueurs.length, SALON.joueursMax)}</TitreNeon>
          <View style={styles.grilleJoueurs}>
            {salon.joueurs.map((joueur) => {
              const estMoi = joueur.userId === userId;
              // Présence : l'app est ouverte sur ce salon. Soi-même : toujours considéré présent.
              const present = estMoi || presents.has(joueur.userId);
              return (
                <View key={joueur.userId} style={[styles.joueur, !present && styles.joueurAbsent]}>
                  <AvatarNeon avatar={joueur.avatar} taille={52} allume={estMoi} />
                  <Text style={styles.pseudo} numberOfLines={1}>
                    {joueur.pseudo}
                  </Text>
                  <View style={styles.etiquettes}>
                    {salon.prive && joueur.userId === salon.createur && (
                      <SymbolView
                        name={icones.createur}
                        tintColor={couleurs.violet}
                        size={12}
                        accessibilityLabel={t.createur}
                      />
                    )}
                    <Text style={[styles.etiquette, estMoi && styles.etiquetteMoi]}>
                      {estMoi ? t.toi : present ? ' ' : t.horsLigne}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </>
    );
  } else if (etat.statut === 'chargement') {
    contenu = (
      <View style={styles.attente}>
        <ActivityIndicator color={couleurs.rose} />
        <Text style={styles.message}>{t.chargement}</Text>
      </View>
    );
  } else {
    contenu = (
      <View style={styles.attente}>
        <SymbolView name={icones.horsLigne} tintColor={couleurs.rouge} size={36} />
        <Text style={styles.message}>{etat.statut === 'absent' ? t.absent : t.erreur}</Text>
        {etat.statut === 'erreur' && <BoutonSecondaire titre={t.reessayer} onPress={() => void recharger()} />}
        <BoutonSecondaire titre={t.retour} onPress={fermer} />
      </View>
    );
  }

  const typeSalon = etat.statut === 'pret' ? (etat.salon.prive ? t.salonPrive : t.salonPublic) : '';

  return (
    <FondNeon>
      <SafeAreaView style={styles.zoneSure}>
        <View style={styles.entete}>
          <Pressable
            onPress={fermer}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t.quitter}
            style={styles.quitter}
          >
            <SymbolView name={icones.fermer} tintColor={couleurs.texteDiscret} size={16} />
            <Text style={styles.texteQuitter}>{t.quitter}</Text>
          </Pressable>
          <TitreNeon variante="surtitre">{typeSalon}</TitreNeon>
        </View>
        <ScrollView contentContainerStyle={styles.contenu}>{contenu}</ScrollView>
      </SafeAreaView>
    </FondNeon>
  );
}

type PropsEtat = {
  salon: Salon;
  estCreateur: boolean;
  maintenantServeurMs: number;
  onLancer: () => void;
  onSolo: () => void;
};

/** Le cœur de l'écran : compte à rebours, attente d'autres joueurs, ou « Lancer maintenant ». */
function EtatDuSalon({ salon, estCreateur, maintenantServeurMs, onLancer, onSolo }: PropsEtat) {
  const t = textes.salon;
  const nombre = salon.joueurs.length;

  if (salon.prive) {
    if (!estCreateur) {
      const createur = salon.joueurs.find((j) => j.userId === salon.createur);
      return <Text style={styles.message}>{t.attenteCreateur(createur?.pseudo ?? '')}</Text>;
    }
    const assez = nombre >= SALON.joueursMin;
    return (
      <BoutonPrincipal
        titre={t.lancer}
        detail={assez ? t.lancerDetail(nombre) : t.lancerMinimum(SALON.joueursMin)}
        icone={icones.jouer}
        desactive={!assez}
        onPress={onLancer}
        style={styles.boutonLarge}
      />
    );
  }

  // Salon public, seul : on attend d'autres joueurs (le délai repart à chaque arrivée).
  if (nombre < SALON.joueursMin || salon.departPrevuMs === null) {
    return (
      <>
        <ActivityIndicator color={couleurs.cyan} />
        <Text style={styles.messageFort}>{t.attenteJoueurs}</Text>
        <Text style={styles.message}>{t.attenteDetail(SALON.attenteS)}</Text>
        <BoutonSecondaire titre={t.soloEnAttendant} icone={icones.solo} onPress={onSolo} style={styles.boutonLarge} />
      </>
    );
  }

  const secondes = secondesAvantDepart(salon.departPrevuMs, maintenantServeurMs);
  return (
    <View style={styles.anneau} accessibilityLiveRegion="polite">
      {secondes > 0 ? (
        <>
          <Text style={styles.libelle}>{t.departDans}</Text>
          <Text style={styles.chrono}>{secondes}</Text>
          <Text style={styles.libelle}>{t.uniteSecondes}</Text>
        </>
      ) : (
        <Text style={styles.libelle}>{t.depart}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  zoneSure: {
    flex: 1,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: espacements.l,
    paddingVertical: espacements.s,
  },
  quitter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.xs,
  },
  texteQuitter: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  contenu: {
    flexGrow: 1,
    gap: espacements.xl,
    padding: espacements.l,
    paddingBottom: espacements.xxl,
  },
  carteCode: {
    alignItems: 'center',
    gap: espacements.xs,
  },
  libelle: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  code: {
    color: couleurs.rose,
    fontFamily: polices.titre,
    fontSize: 56,
    letterSpacing: 12,
    textShadowColor: couleurs.rose,
    textShadowRadius: 18,
  },
  detail: {
    color: couleurs.texteDiscret,
    fontSize: 13,
    textAlign: 'center',
  },
  boutonInviter: {
    alignSelf: 'stretch',
    marginTop: espacements.s,
  },
  reglages: {
    color: couleurs.texte,
    fontFamily: polices.semiGras,
    fontSize: 12,
    letterSpacing: 1.5,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  zoneEtat: {
    alignItems: 'center',
    gap: espacements.m,
    minHeight: 170,
    justifyContent: 'center',
  },
  anneau: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 3,
    borderColor: couleurs.cyan,
    backgroundColor: transparence(couleurs.cyan, 0.06),
    boxShadow: lueur(couleurs.cyan, 22, 0.8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chrono: {
    color: couleurs.texte,
    fontFamily: polices.titre,
    fontSize: 56,
    textShadowColor: couleurs.cyan,
    textShadowRadius: 16,
  },
  boutonLarge: {
    alignSelf: 'stretch',
  },
  message: {
    color: couleurs.texteDiscret,
    fontSize: 15,
    textAlign: 'center',
  },
  messageFort: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 16,
    textAlign: 'center',
  },
  attente: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacements.l,
  },
  section: {
    gap: espacements.m,
  },
  grilleJoueurs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacements.m,
  },
  joueur: {
    width: '30%',
    flexGrow: 1,
    maxWidth: '33%',
    alignItems: 'center',
    gap: espacements.xs,
    paddingVertical: espacements.m,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
  },
  joueurAbsent: {
    opacity: 0.4,
  },
  pseudo: {
    color: couleurs.texte,
    fontFamily: polices.gras,
    fontSize: 13,
    paddingHorizontal: espacements.xs,
  },
  etiquettes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacements.xs,
  },
  etiquette: {
    color: couleurs.texteDiscret,
    fontFamily: polices.semiGras,
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  etiquetteMoi: {
    color: couleurs.cyan,
  },
});
