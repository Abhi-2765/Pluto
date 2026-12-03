import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { usePathname } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  CalendarPlus,
  CreditCard,
  Landmark,
  Plus,
  Target,
  TrendingUp,
  UserPlus,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';

export const BAR_HEIGHT = 56;
export const ADD_BUTTON_DIAMETER = 60;
export const ADD_BUTTON_RING = 4;

interface ActionConfig {
  id: string;
  label: string;
  colors: [string, string, string];
  glowColor: string;
  iconColor: string;
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

const DEFAULT_ACTION: ActionConfig = {
  id: 'expense',
  label: 'Add expense',
  colors: ['#34FF9D', '#00E57A', '#00B862'],
  glowColor: PlutoTheme.colors.green,
  iconColor: PlutoTheme.colors.textOnGreen,
  Icon: Plus,
};

const ROUTE_ACTIONS: Record<string, ActionConfig> = {
  '/invest': {
    id: 'invest',
    label: 'Add investment',
    colors: ['#F7DF9C', '#E8C468', '#C49A38'],
    glowColor: PlutoTheme.colors.gold,
    iconColor: PlutoTheme.colors.textOnGreen,
    Icon: TrendingUp,
  },
  '/plan': {
    id: 'plan',
    label: 'Add budget or goal',
    colors: ['#5E90FF', '#2F6BFF', '#1A4ED8'],
    glowColor: PlutoTheme.colors.blue,
    iconColor: PlutoTheme.colors.textPrimary,
    Icon: Target,
  },
  '/bank-accounts': {
    id: 'bank-account',
    label: 'Add bank account',
    colors: ['#5EEAD4', '#14B8A6', '#0D9488'],
    glowColor: '#14B8A6',
    iconColor: PlutoTheme.colors.textOnGreen,
    Icon: Landmark,
  },
  '/credit-cards': {
    id: 'credit-card',
    label: 'Add credit card',
    colors: ['#FCD34D', '#F5A623', '#D97706'],
    glowColor: PlutoTheme.colors.amber,
    iconColor: PlutoTheme.colors.textOnGreen,
    Icon: CreditCard,
  },
  '/loans': {
    id: 'loan',
    label: 'Add loan or EMI',
    colors: ['#FF8080', '#FF4D4D', '#D93636'],
    glowColor: PlutoTheme.colors.red,
    iconColor: PlutoTheme.colors.textPrimary,
    Icon: CalendarPlus,
  },
  '/lending': {
    id: 'lending',
    label: 'Add lending or split',
    colors: ['#A5B4FC', '#6366F1', '#4338CA'],
    glowColor: '#6366F1',
    iconColor: PlutoTheme.colors.textPrimary,
    Icon: UserPlus,
  },
};

interface AddButtonProps {
  onPress?: (actionId: string) => void;
  floating?: boolean;
}

export function AddButton({ onPress, floating = false }: AddButtonProps) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { triggerAction } = useQuickAdd();

  if (pathname === '/profile') {
    return null;
  }

  const isHome = pathname === '/' || pathname === '/index';
  const config = ROUTE_ACTIONS[pathname] ?? DEFAULT_ACTION;
  const { Icon, colors, glowColor, iconColor, id, label } = config;
  const gradId = `addGrad-${id}`;

  const button = (
    <View style={styles.cutout}>
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          if (onPress) {
            onPress(id);
          } else {
            triggerAction(id);
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [
          styles.button,
          { shadowColor: isHome ? '#E8C468' : glowColor },
          pressed && styles.pressed,
        ]}
      >
        {isHome ? (
          <Image
            source={require('../../../assets/images/pluto-logo.png')}
            style={styles.planetImage}
            contentFit="cover"
          />
        ) : (
          <>
            <Svg
              width={ADD_BUTTON_DIAMETER}
              height={ADD_BUTTON_DIAMETER}
              style={StyleSheet.absoluteFill}
            >
              <Defs>
                <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={colors[0]} />
                  <Stop offset="55%" stopColor={colors[1]} />
                  <Stop offset="100%" stopColor={colors[2]} />
                </LinearGradient>
              </Defs>
              <Rect
                width={ADD_BUTTON_DIAMETER}
                height={ADD_BUTTON_DIAMETER}
                rx={ADD_BUTTON_DIAMETER / 2}
                fill={`url(#${gradId})`}
              />
            </Svg>
            <Icon size={23} color={iconColor} strokeWidth={2.2} />
          </>
        )}
        <View
          style={[StyleSheet.absoluteFill, styles.innerHighlight]}
          pointerEvents="none"
        />
      </Pressable>
    </View>
  );

  if (!floating) {
    return button;
  }

  return (
    <View
      style={[
        styles.dockedBar,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={styles.dockedRow}>
        <View style={styles.raised}>{button}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockedBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderTopWidth: 1,
    borderTopColor: PlutoTheme.colors.hairline,
    zIndex: 20,
  },
  dockedRow: {
    height: BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: {
    marginTop: -18,
  },
  cutout: {
    width: ADD_BUTTON_DIAMETER + ADD_BUTTON_RING * 2,
    height: ADD_BUTTON_DIAMETER + ADD_BUTTON_RING * 2,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: ADD_BUTTON_DIAMETER,
    height: ADD_BUTTON_DIAMETER,
    borderRadius: PlutoTheme.radii.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PlutoTheme.colors.canvas,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  planetImage: {
    width: ADD_BUTTON_DIAMETER,
    height: ADD_BUTTON_DIAMETER,
  },
  innerHighlight: {
    borderRadius: PlutoTheme.radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
});
