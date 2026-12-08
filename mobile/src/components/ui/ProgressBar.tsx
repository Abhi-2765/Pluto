import React from 'react';
import { StyleSheet, View } from 'react-native';

import { PlutoTheme } from '@/theme/tokens';

interface ProgressBarProps {
  progress: number; // 0 to 1
  color?: string;
  height?: number;
}

export function ProgressBar({
  progress,
  color = PlutoTheme.colors.green,
  height = 6,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, progress));

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(clamped * 100)}%`,
            backgroundColor: color,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: PlutoTheme.colors.surfaceHigh,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
