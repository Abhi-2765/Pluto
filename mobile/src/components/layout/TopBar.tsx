import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Eye, EyeOff, Menu, Search } from 'lucide-react-native';

import { useHideBalances } from '@/hooks/useHideBalances';
import { useMenuDrawer } from '@/hooks/useMenuDrawer';
import { PlutoTheme } from '@/theme/tokens';

interface TopBarProps {
  title?: string;
  showBack?: boolean;
  onMenuPress?: () => void;
  onSearchPress?: () => void;
  searchActive?: boolean;
}

export function TopBar({
  title = 'PLUTO',
  showBack = false,
  onMenuPress,
  onSearchPress,
  searchActive = false,
}: TopBarProps) {
  const { hidden, toggleHidden } = useHideBalances();
  const { openMenu } = useMenuDrawer();

  return (
    <View style={styles.container}>
      <View style={styles.left}>
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <ArrowLeft
              size={20}
              color={PlutoTheme.colors.textPrimary}
              strokeWidth={1.75}
            />
          </Pressable>
        ) : null}
        <Text style={[styles.title, showBack && styles.detailTitle]}>
          {title}
        </Text>
      </View>

      <View style={styles.actions}>
        {onSearchPress ? (
          <Pressable
            onPress={onSearchPress}
            accessibilityLabel="Search"
            accessibilityRole="button"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Search
              size={20}
              color={
                searchActive
                  ? PlutoTheme.colors.textPrimary
                  : PlutoTheme.colors.textSecondary
              }
              strokeWidth={1.75}
            />
          </Pressable>
        ) : null}

        <Pressable
          onPress={toggleHidden}
          accessibilityLabel={hidden ? 'Show balances' : 'Hide balances'}
          accessibilityRole="button"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          {hidden ? (
            <EyeOff
              size={20}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          ) : (
            <Eye
              size={20}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          )}
        </Pressable>

        {!showBack ? (
          <Pressable
            onPress={onMenuPress ?? openMenu}
            accessibilityLabel="Open menu"
            accessibilityRole="button"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Menu
              size={20}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          </Pressable>
        ) : null}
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
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  backBtn: {
    width: PlutoTheme.spacing.minTouchTarget,
    height: PlutoTheme.spacing.minTouchTarget,
    marginLeft: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 24,
    letterSpacing: 3.2,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textPrimary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  detailTitle: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: 1.2,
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
