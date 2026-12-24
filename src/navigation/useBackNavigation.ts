import { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

/** El botón o gesto Atrás de Android deshace un paso en lugar de salir de la app. */
export function useBackNavigation(steps: number, onBack: () => void) {
  const latest = useRef({ steps, onBack });
  useEffect(() => {
    latest.current = { steps, onBack };
  });

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (latest.current.steps === 0) return false;
      latest.current.onBack();
      return true;
    });
    return () => subscription.remove();
  }, []);
}
