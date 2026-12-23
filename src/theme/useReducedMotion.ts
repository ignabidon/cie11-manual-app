import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Detecta si el usuario solicitó reducir movimiento en el sistema operativo
 * (Android, iOS o prefers-reduced-motion en navegadores web).
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let mounted = true;

    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      setReduced(mq.matches);
      const handler = (event: MediaQueryListEvent) => {
        if (mounted) setReduced(event.matches);
      };
      if (mq.addEventListener) {
        mq.addEventListener('change', handler);
        return () => {
          mounted = false;
          mq.removeEventListener('change', handler);
        };
      }
      return () => {
        mounted = false;
      };
    }

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduced(Boolean(enabled));
      })
      .catch(() => {
        // Mantiene valor seguro por defecto
      });

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (mounted) setReduced(Boolean(enabled));
    });

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reduced;
}
