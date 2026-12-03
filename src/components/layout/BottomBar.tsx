import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeftRight,
  CalendarCheck2,
  Home,
  Plus,
  TrendingUp,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { PlutoTheme } from '@/theme/tokens';

type ExpoTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

interface BottomBarProps extends ExpoTabBarProps {
  onAddPress?: () => void;
}

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    Icon: React.ComponentType<{
      size?: number;
      color?: string;
      strokeWidth?: number;
    }>;
  }
> = {
  index: { label: 'Home', Icon: Home },
  transactions: { label: 'Transactions', Icon: ArrowLeftRight },
  invest: { label: 'Invest', Icon: TrendingUp },
  plan: { label: 'Plan', Icon: CalendarCheck2 },
};

const BAR_HEIGHT = 56;
const PLUS_DIAMETER = 60;
const PLUS_MARGIN_RING = 4;

export function BottomBar({
  state,
  emitter,
  navigateToTab,
  onAddPress,
}: BottomBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  const renderTab = (routeKey: string, routeName: string, index: number) => {
    const config = TAB_CONFIG[routeName];
    if (!config) return null;

    const isFocused = state.index === index;
    const color = isFocused
      ? PlutoTheme.colors.green
      : PlutoTheme.colors.textSecondary;
    const { Icon, label } = config;

    const onPress = () => {
      void Haptics.selectionAsync();
      const event = emitter.emit({
        type: 'tabPress',
        target: routeKey,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(routeKey);
      }
    };

    return (
      <Pressable
        key={routeKey}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={label}
        style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}
      >
        <Icon size={20} color={color} strokeWidth={1.75} />
        <Text style={[styles.tabLabel, { color }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };

  const routes = state.routes;
  const leftRoutes = routes.slice(0, 2);
  const rightRoutes = routes.slice(2, 4);

  return (
    <View style={[styles.bar, { paddingBottom: bottomPadding }]}>
      <View style={styles.row}>
        <View style={styles.sideGroup}>
          {leftRoutes.map((route, idx) =>
            renderTab(route.key, route.name, idx)
          )}
        </View>

        <View style={styles.centerSlot}>
          <View style={styles.plusCutout}>
            <Pressable
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onAddPress?.();
              }}
              accessibilityRole="button"
              accessibilityLabel="Add Expense"
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.addPressed,
              ]}
            >
              <Svg
                width={PLUS_DIAMETER}
                height={PLUS_DIAMETER}
                style={StyleSheet.absoluteFill}
              >
                <Defs>
                  <LinearGradient id="plusGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#34FF9D" />
                    <Stop offset="55%" stopColor="#00E57A" />
                    <Stop offset="100%" stopColor="#00B862" />
                  </LinearGradient>
                </Defs>
                <Rect
                  width={PLUS_DIAMETER}
                  height={PLUS_DIAMETER}
                  rx={PLUS_DIAMETER / 2}
                  fill="url(#plusGrad)"
                />
              </Svg>
              <View
                style={[StyleSheet.absoluteFill, styles.innerHighlight]}
                pointerEvents="none"
              />
              <Plus
                size={24}
                color={PlutoTheme.colors.textOnGreen}
                strokeWidth={2.35}
              />
            </Pressable>
          </View>
        </View>

        <View style={styles.sideGroup}>
          {rightRoutes.map((route, idx) =>
            renderTab(route.key, route.name, idx + 2)
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderTopWidth: 1,
    borderTopColor: PlutoTheme.colors.hairline,
    zIndex: 20,
  },
  row: {
    height: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  sideGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: PlutoTheme.spacing.minTouchTarget,
  },
  tabLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    lineHeight: 14,
  },
  centerSlot: {
    width: PLUS_DIAMETER + PLUS_MARGIN_RING * 2 + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusCutout: {
    marginTop: -18,
    width: PLUS_DIAMETER + PLUS_MARGIN_RING * 2,
    height: PLUS_DIAMETER + PLUS_MARGIN_RING * 2,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: PLUS_DIAMETER,
    height: PLUS_DIAMETER,
    borderRadius: PlutoTheme.radii.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: PlutoTheme.colors.green,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  innerHighlight: {
    borderRadius: PlutoTheme.radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
  },
  addPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
  pressed: {
    opacity: 0.7,
  },
});
