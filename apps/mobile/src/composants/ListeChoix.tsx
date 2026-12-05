import { arrondis, couleurs, espacements, rechercher, textes } from '@neon-blind/shared';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FondNeon } from '@/src/composants/FondNeon';
import { TitreNeon } from '@/src/composants/TitreNeon';
import { icones } from '@/src/icones';
import { transparence } from '@/src/neon';
import { polices } from '@/src/polices';

export type ElementChoix = { code: string; nom: string };

type Props = {
  visible: boolean;
  titre: string;
  elements: readonly ElementChoix[];
  /** Code de l'élément actuellement choisi (mis en évidence). */
  choisi: string | null;
  /** Ajoute une ligne « Aucun » en tête (pour effacer le choix). */
  avecAucun?: boolean;
  onChoisir: (code: string | null) => void;
  onFermer: () => void;
};

/** Grande liste à choisir (pays, régions…), plein écran, avec une recherche sans accents ni majuscules. */
export function ListeChoix({ visible, titre, elements, choisi, avecAucun = false, onChoisir, onFermer }: Props) {
  const [recherche, setRecherche] = useState('');
  const resultats = rechercher(elements, recherche);
  const lignes: ElementChoix[] =
    avecAucun && recherche.trim() === '' ? [{ code: '', nom: textes.profil.aucun }, ...resultats] : [...resultats];

  const choisir = (code: string) => {
    setRecherche('');
    onChoisir(code === '' ? null : code);
  };
  const fermer = () => {
    setRecherche('');
    onFermer();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={fermer}>
      <FondNeon>
        <SafeAreaView style={styles.zoneSure}>
          <View style={styles.entete}>
            <TitreNeon variante="section" style={styles.titre}>
              {titre}
            </TitreNeon>
            <Pressable
              onPress={fermer}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={textes.profil.fermer}
              style={styles.fermer}
            >
              <SymbolView name={icones.fermer} tintColor={couleurs.texteDiscret} size={18} />
            </Pressable>
          </View>

          <TextInput
            value={recherche}
            onChangeText={setRecherche}
            placeholder={textes.profil.rechercher}
            placeholderTextColor={couleurs.texteDiscret}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
            style={styles.recherche}
          />

          <FlatList
            data={lignes}
            keyExtractor={(element) => element.code || 'aucun'}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={20}
            contentContainerStyle={styles.liste}
            ListEmptyComponent={<Text style={styles.vide}>{textes.profil.aucunResultat}</Text>}
            renderItem={({ item }) => {
              const estChoisi = (item.code || null) === choisi;
              return (
                <Pressable
                  onPress={() => choisir(item.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: estChoisi }}
                  style={({ pressed }) => [styles.ligne, (pressed || estChoisi) && styles.ligneAllumee]}
                >
                  <Text style={[styles.nom, estChoisi && styles.nomChoisi, item.code === '' && styles.aucun]}>
                    {item.nom}
                  </Text>
                  {estChoisi && <SymbolView name={icones.valide} tintColor={couleurs.rose} size={18} />}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </FondNeon>
    </Modal>
  );
}

const styles = StyleSheet.create({
  zoneSure: {
    flex: 1,
    paddingHorizontal: espacements.l,
    gap: espacements.m,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: espacements.m,
  },
  titre: {
    flex: 1,
  },
  fermer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recherche: {
    color: couleurs.texte,
    fontSize: 16,
    paddingVertical: espacements.m,
    paddingHorizontal: espacements.l,
    borderRadius: arrondis.moyen,
    borderWidth: 1,
    borderColor: couleurs.bordure,
    backgroundColor: couleurs.carte,
  },
  liste: {
    paddingBottom: espacements.xxl,
  },
  ligne: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: espacements.m,
    paddingHorizontal: espacements.m,
    borderRadius: arrondis.petit,
  },
  ligneAllumee: {
    backgroundColor: transparence(couleurs.rose, 0.1),
  },
  nom: {
    flex: 1,
    color: couleurs.texte,
    fontSize: 16,
  },
  nomChoisi: {
    color: couleurs.rose,
    fontFamily: polices.gras,
  },
  aucun: {
    color: couleurs.texteDiscret,
    fontStyle: 'italic',
  },
  vide: {
    color: couleurs.texteDiscret,
    textAlign: 'center',
    marginTop: espacements.xl,
  },
});
