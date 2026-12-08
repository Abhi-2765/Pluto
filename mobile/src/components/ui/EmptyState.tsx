import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CategoryBadge } from '@/components/ui/CategoryIcon';
import { PlutoTheme } from '@/theme/tokens';

interface EmptyStateProps {
  emoji: string;
  color?: string;
  title: string;
  subtitle: string;
  hint?: string;
}

export function EmptyState({
  emoji,
  color = PlutoTheme.colors.textSecondary,
  title,
  subtitle,
  hint = 'Tap or hold & drag the + button below',
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <CategoryBadge emoji={emoji} color={color} size={56} emojiSize={28} />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 32,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
    marginTop: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: 20,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  hint: {
    marginTop: 4,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.green,
    textAlign: 'center',
  },
});
