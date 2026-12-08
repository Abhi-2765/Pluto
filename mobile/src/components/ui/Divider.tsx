import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { PlutoTheme } from '@/theme/tokens';

interface DividerProps {
  vertical?: boolean;
  style?: ViewStyle;
}

export function Divider({ vertical = false, style }: DividerProps) {
  return <View style={[vertical ? styles.vertical : styles.horizontal, style]} />;
}

const styles = StyleSheet.create({
  horizontal: {
    height: StyleSheet.hairlineWidth > 1 ? StyleSheet.hairlineWidth : 1,
    width: '100%',
    backgroundColor: PlutoTheme.colors.hairline,
  },
  vertical: {
    width: StyleSheet.hairlineWidth > 1 ? StyleSheet.hairlineWidth : 1,
    height: '100%',
    backgroundColor: PlutoTheme.colors.hairline,
  },
});
