import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { PlutoTheme } from '@/theme/tokens';

interface SectionHeaderProps {
  title: string;
  rightLabel?: string;
  style?: ViewStyle;
}

export function SectionHeader({ title, rightLabel, style }: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <Text style={styles.label}>{title}</Text>
      {rightLabel ? <Text style={styles.right}>{rightLabel}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: PlutoTheme.typography.sectionLabel.textTransform,
    color: PlutoTheme.colors.textSecondary,
  },
  right: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: PlutoTheme.typography.sectionLabel.textTransform,
    color: PlutoTheme.colors.textSecondary,
  },
});
