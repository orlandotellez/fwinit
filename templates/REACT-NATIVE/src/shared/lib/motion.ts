// Motion tokens and reduce-motion guard mirroring Flutter AppMotion.
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing, Platform } from 'react-native';

export const motion = {
  durationFast: 150,
  durationBase: 220,
  durationEnter: 550,
  easeOutBezier: [0.16, 1, 0.3, 1] as const,
  revealOffset: 12,
};

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

function subscribeWebReducedMotion(onChange: () => void) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return () => {};
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function readReducedMotion(): boolean {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(readReducedMotion);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return subscribeWebReducedMotion(() => setReduced(readReducedMotion()));
    }
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduced(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}

export function motionDuration(duration: number, reduced: boolean): number {
  return reduced ? 0 : duration;
}
