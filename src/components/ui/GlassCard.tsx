import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

import { PlutoTheme } from '@/theme/tokens';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  borderRadius?: number;
}

export function GlassCard({
  children,
  style,
  contentStyle,
  borderRadius = PlutoTheme.radii.glass,
}: GlassCardProps) {
  return (
    <View style={[styles.container, { borderRadius }, style]}>
      <BlurView
        intensity={PlutoTheme.glass.blurIntensity}
        tint={PlutoTheme.glass.tint}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.overlay, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.glassFill,
    borderTopWidth: PlutoTheme.glass.borderWidth,
    borderTopColor: PlutoTheme.colors.glassBorder,
  },
  overlay: {
    padding: PlutoTheme.spacing.screenPadding,
  },
});
