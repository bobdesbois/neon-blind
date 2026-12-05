import { couleurs, textes } from '@neon-blind/shared';
import { Tabs } from 'expo-router';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { polices } from '@/src/polices';

type PropsIcone = {
  /** Nom de l'icône : symbole Apple sur iOS, icône Material sur Android. */
  nom: SymbolViewProps['name'];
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
          borderTopColor: couleurs.bordure,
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
          tabBarIcon: ({ color }) => (
            <IconeOnglet nom={{ ios: 'house.fill', android: 'home', web: 'home' }} couleur={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="en-ligne"
        options={{
          title: textes.onglets.enLigne,
          tabBarIcon: ({ color }) => (
            <IconeOnglet nom={{ ios: 'person.2.fill', android: 'group', web: 'group' }} couleur={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: textes.onglets.stats,
          tabBarIcon: ({ color }) => (
            <IconeOnglet
              nom={{ ios: 'chart.bar.fill', android: 'bar_chart', web: 'bar_chart' }}
              couleur={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
