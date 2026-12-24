import { useEffect, useRef } from 'react';

const getStep = (state: unknown) =>
  (state as { cie11Step?: number } | null)?.cie11Step ?? 0;

/**
 * Refleja cada paso de navegación en el historial del navegador, para que Atrás lo deshaga
 * en lugar de salir de la app.
 */
export function useBackNavigation(steps: number, onBack: () => void) {
  const latest = useRef({ steps, onBack });
  /** Paso en el que quedó el historial del navegador. */
  const historyStep = useRef(0);

  useEffect(() => {
    latest.current = { steps, onBack };
    if (steps > historyStep.current) {
      for (let step = historyStep.current + 1; step <= steps; step++) {
        window.history.pushState({ cie11Step: step }, '');
      }
    } else if (steps < historyStep.current) {
      window.history.go(steps - historyStep.current);
    }
    historyStep.current = steps;
  });

  useEffect(() => {
    // Al recargar, la app arranca en Inicio aunque el historial haya quedado más adelante.
    window.history.replaceState({ cie11Step: 0 }, '');

    const handlePopState = (event: PopStateEvent) => {
      const target = getStep(event.state);
      const current = latest.current.steps;
      if (target === current) return;
      if (target > current) {
        // «Adelante» no reabre lo cerrado.
        window.history.go(current - target);
        return;
      }
      historyStep.current = current - 1;
      // Si el navegador saltó varios pasos, se deshace uno y el efecto repone el resto.
      if (target < current - 1) historyStep.current = target;
      latest.current.onBack();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
}
