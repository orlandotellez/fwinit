// Muted rounded square container for a single accent icon.
import React from 'react';
import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';
import { radius, usePalette } from '@/src/shared/lib';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

interface AppIconBoxProps {
  icon: FeatherIconName;
  size?: number;
  iconSize?: number;
  color?: string;
}

export function AppIconBox({
  icon,
  size = 40,
  iconSize = 24,
  color,
}: AppIconBoxProps) {
  const palette = usePalette();

  return (
    <View
      style={[
        styles.box,
        { width: size, height: size, backgroundColor: palette.bgMuted },
      ]}
    >
      <Feather name={icon} size={iconSize} color={color ?? palette.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
});
