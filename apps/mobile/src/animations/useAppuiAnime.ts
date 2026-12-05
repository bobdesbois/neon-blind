import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/**
 * Petit effet « enfoncé » : l'élément rétrécit légèrement pendant l'appui.
 * Usage : brancher auDebutAppui / aLaFinAppui sur un Pressable, et styleAnime sur un Animated.View.
 * @param echelleAppui taille pendant l'appui (0,96 = 96 % de la taille normale)
 */
export function useAppuiAnime(echelleAppui = 0.96) {
  const echelle = useSharedValue(1);

  const styleAnime = useAnimatedStyle(() => ({
    transform: [{ scale: echelle.value }],
  }));

  const auDebutAppui = () => {
    echelle.value = withTiming(echelleAppui, { duration: 80 });
  };

  const aLaFinAppui = () => {
    echelle.value = withTiming(1, { duration: 160 });
  };

  return { styleAnime, auDebutAppui, aLaFinAppui };
}
