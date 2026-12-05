import { couleurs, textes } from '@neon-blind/shared';
import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { icones, type NomIcone } from '@/src/icones';
import { lueur, transparence } from '@/src/neon';
import { polices } from '@/src/polices';

type PropsIcone = {
  nom: NomIcone;
  couleur: ColorValue;
};

function IconeOnglet({ nom, couleur }: PropsIcone) {
  return <SymbolView name={nom} tintColor={couleur} size={24} />;
}

/** Barre d'onglets du bas : Accueil / En ligne / Stats (cahier des charges §9). */
export default function LayoutOnglets() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: couleurs.rose,
        tabBarInactiveTintColor: couleurs.texteDiscret,
        tabBarStyle: {
          backgroundColor: couleurs.carte,
          borderTopColor: transparence(couleurs.violet, 0.5),
          boxShadow: lueur(couleurs.violet, 12, 0.35),
        },
        tabBarLabelStyle: {
          fontFamily: polices.semiGras,
          fontSize: 11,
          letterSpacing: 1,
          textTransform: 'uppercase',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: textes.onglets.accueil,
          tabBarIcon: ({ color }) => <IconeOnglet nom={icones.accueil} couleur={color} />,
        }}
      />
      <Tabs.Screen
        name="en-ligne"
        options={{
          title: textes.onglets.enLigne,
          tabBarIcon: ({ color }) => <IconeOnglet nom={icones.enLigne} couleur={color} />,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: textes.onglets.stats,
          tabBarIcon: ({ color }) => <IconeOnglet nom={icones.stats} couleur={color} />,
        }}
      />
    </Tabs>
  );
}
