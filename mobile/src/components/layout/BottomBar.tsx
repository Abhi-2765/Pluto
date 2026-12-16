import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import type { Tabs } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ADD_BUTTON_DIAMETER,
  ADD_BUTTON_RING,
  AddButton,
} from '@/components/layout/AddButton';
import { PlutoTheme } from '@/theme/tokens';

type ExpoTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    icon: ImageSource;
    size: number;
  }
> = {
  index: {
    label: 'Home',
    icon: require('../../../assets/icons/nav_bar/home.png'),
    size: 26,
  },
  transactions: {
    label: 'Transactions',
    icon: require('../../../assets/icons/nav_bar/transaction.png'),
    size: 26,
  },
  invest: {
    label: 'Invest',
    icon: require('../../../assets/icons/nav_bar/invest.png'),
    size: 36,
  },
  plan: {
    label: 'Plan',
    icon: require('../../../assets/icons/nav_bar/plan.png'),
    size: 26,
  },
};

const BAR_HEIGHT = 56;

export function BottomBar({
  state,
  emitter,
  navigateToTab,
}: ExpoTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  const renderTab = (routeKey: string, routeName: string, index: number) => {
    const config = TAB_CONFIG[routeName];
    if (!config) return null;

    const isFocused = state.index === index;
    const color = isFocused
      ? PlutoTheme.colors.green
      : PlutoTheme.colors.textSecondary;
    const { icon, label, size } = config;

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
        <Image
          source={icon}
          style={{ width: size, height: size }}
          tintColor={color}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={0}
        />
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
          <View style={styles.raised}>
            <AddButton />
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
    justifyContent: 'flex-end',
    paddingBottom: 4,
    gap: 2,
    height: BAR_HEIGHT,
    minHeight: PlutoTheme.spacing.minTouchTarget,
  },
  tabLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    lineHeight: 14,
  },
  centerSlot: {
    width: ADD_BUTTON_DIAMETER + ADD_BUTTON_RING * 2 + 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: {
    marginTop: -18,
  },
  pressed: {
    opacity: 0.7,
  },
});
