// Indeterminate ring spinner in the accent color.
import React, { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { motion, usePalette, useReducedMotion } from '@/src/shared/lib';

const DEFAULT_SIZE = 20;
const STROKE_WIDTH = 2;
const SPIN_DURATION = motion.durationEnter * 2;

interface SpinnerProps {
  size?: number;
  color?: string;
}

export function Spinner({ size = DEFAULT_SIZE, color }: SpinnerProps) {
  const palette = usePalette();
  const reducedMotion = useReducedMotion();
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reducedMotion) {
      spin.stopAnimation();
      spin.setValue(0);
      return;
    }
    spin.setValue(0);
    const animation = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: SPIN_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    animation.start();
    return () => animation.stop();
  }, [reducedMotion, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel="Cargando"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: STROKE_WIDTH,
        borderColor: 'transparent',
        borderTopColor: color ?? palette.accent,
        transform: [{ rotate }],
      }}
    />
  );
}
