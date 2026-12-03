import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Eye, EyeOff, Menu } from 'lucide-react-native';

import { useHideBalances } from '@/hooks/useHideBalances';
import { PlutoTheme } from '@/theme/tokens';

interface TopBarProps {
  title?: string;
  onMenuPress?: () => void;
}

export function TopBar({ title = 'PLUTO', onMenuPress }: TopBarProps) {
  const { hidden, toggleHidden } = useHideBalances();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.actions}>
        <Pressable
          onPress={toggleHidden}
          accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
          accessibilityRole="button"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          {hidden ? (
            <EyeOff size={20} color={PlutoTheme.colors.textSecondary} strokeWidth={1.75} />
          ) : (
            <Eye size={20} color={PlutoTheme.colors.textSecondary} strokeWidth={1.75} />
          )}
        </Pressable>

        <Pressable
          onPress={onMenuPress}
          accessibilityLabel="Open menu"
          accessibilityRole="button"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <Menu size={20} color={PlutoTheme.colors.textSecondary} strokeWidth={1.75} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: PlutoTheme.spacing.md,
    paddingTop: PlutoTheme.spacing.sm,
    paddingBottom: PlutoTheme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: PlutoTheme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 3.2,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textPrimary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: -10,
  },
  iconBtn: {
    width: PlutoTheme.spacing.minTouchTarget,
    height: PlutoTheme.spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.65,
  },
});
