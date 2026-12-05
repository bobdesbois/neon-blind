import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';

/**
 * Évite les doubles appuis sur un bouton qui change d'écran (sinon : plusieurs écrans empilés).
 * Le premier appui passe ; les suivants sont ignorés jusqu'à ce que cet écran redevienne visible.
 *
 * Utilisation : `const unique = useNavigationUnique();` puis `onPress={unique(() => router.push(…))}`.
 */
export function useNavigationUnique() {
  const verrou = useRef(false);

  // L'écran est (re)devenu visible : on peut de nouveau naviguer.
  useFocusEffect(
    useCallback(() => {
      verrou.current = false;
    }, []),
  );

  return useCallback(
    (action: () => void) => () => {
      if (verrou.current) return;
      verrou.current = true;
      action();
    },
    [],
  );
}
