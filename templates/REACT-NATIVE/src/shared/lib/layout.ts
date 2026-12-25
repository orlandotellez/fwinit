import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

export const CONTENT_MAX_WIDTH = 1120;
export const DESKTOP_BREAKPOINT = 900;

const SERVER_DIMENSIONS = { width: 0, height: 0 };

function subscribeDimensions(onChange: () => void) {
  const subscription = Dimensions.addEventListener('change', onChange);
  return () => subscription.remove();
}

function getDimensionsSnapshot() {
  return Dimensions.get('window');
}

function getServerDimensionsSnapshot() {
  return SERVER_DIMENSIONS;
}

/**
 * Devuelve true en pantallas de escritorio. En SSR e hidratación devuelve
 * false (ancho 0) para coincidir con el HTML estático y recién después de
 * montar usa las dimensiones reales, evitando errores de hidratación.
 */
export function useIsDesktop(): boolean {
  const { width } = useSyncExternalStore(
    subscribeDimensions,
    getDimensionsSnapshot,
    getServerDimensionsSnapshot
  );
  return width >= DESKTOP_BREAKPOINT;
}
