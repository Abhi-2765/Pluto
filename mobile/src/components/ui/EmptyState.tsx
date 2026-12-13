import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { FLATICON_GLYPHS } from '@/theme/flaticonGlyphs';
import { PlutoTheme } from '@/theme/tokens';
import type { CategoryIconName } from '@/types/finance';

interface EmptyStateProps {
  iconName?: CategoryIconName;
  icon?: LucideIcon;
  color?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  iconName,
  icon: Icon,
  color = PlutoTheme.colors.textSecondary,
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const glyph = iconName ? FLATICON_GLYPHS[iconName] : undefined;

  return (
    <View style={styles.container}>
      {glyph ? (
        <View style={styles.halo}>
          <Text style={[styles.flaticonGlyph, { color }]}>{glyph}</Text>
        </View>
      ) : Icon ? (
        <View style={styles.halo}>
          <Icon size={30} color={color} strokeWidth={1.4} />
        </View>
      ) : null}

      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      {actionLabel && onAction ? (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onAction();
          }}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={12}
          style={({ pressed }) => [
            styles.actionLink,
            pressed && styles.actionPressed,
          ]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 260,
    paddingVertical: 32,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  flaticonGlyph: {
    fontFamily: 'FlaticonRR',
    fontSize: 32,
    lineHeight: 36,
    textAlign: 'center',
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    letterSpacing: -0.2,
    color: PlutoTheme.colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 19,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 248,
  },
  actionLink: {
    marginTop: 18,
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPressed: {
    opacity: 0.65,
  },
  actionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.textPrimary,
  },
});
