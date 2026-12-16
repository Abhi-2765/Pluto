import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import type { LucideIcon } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { FLATICON_GLYPHS } from '@/theme/flaticonGlyphs';
import { PlutoTheme } from '@/theme/tokens';
import type { CategoryIconName } from '@/types/finance';

export type EmptyStateImageKey =
  | 'account'
  | 'budget'
  | 'card'
  | 'goal'
  | 'group'
  | 'investment'
  | 'loan'
  | 'people'
  | 'transaction';

const EMPTY_SCREEN_IMAGES: Record<EmptyStateImageKey, ImageSource> = {
  account: require('../../../assets/icons/empty_screens/no_account.png'),
  budget: require('../../../assets/icons/empty_screens/no_budget.png'),
  card: require('../../../assets/icons/empty_screens/no_card.png'),
  goal: require('../../../assets/icons/empty_screens/no_goal.png'),
  group: require('../../../assets/icons/empty_screens/no_group.png'),
  investment: require('../../../assets/icons/empty_screens/no_investment.png'),
  loan: require('../../../assets/icons/empty_screens/no_loan.png'),
  people: require('../../../assets/icons/empty_screens/no_people.png'),
  transaction: require('../../../assets/icons/empty_screens/no_transaction.png'),
};

const ICON_NAME_TO_EMPTY_IMAGE: Partial<
  Record<CategoryIconName, EmptyStateImageKey>
> = {
  'trending-up': 'investment',
  'pie-chart': 'budget',
  'piggy-bank': 'goal',
  'users-round': 'group',
  'user-round': 'people',
  receipt: 'transaction',
  'credit-card': 'card',
  landmark: 'account',
};

interface EmptyStateProps {
  image?: EmptyStateImageKey;
  iconName?: CategoryIconName;
  icon?: LucideIcon;
  color?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  image,
  iconName,
  icon: Icon,
  color = PlutoTheme.colors.textSecondary,
  title,
  subtitle,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const imageKey =
    image ?? (iconName ? ICON_NAME_TO_EMPTY_IMAGE[iconName] : undefined);
  const imageSource = imageKey ? EMPTY_SCREEN_IMAGES[imageKey] : undefined;
  const glyph =
    !imageSource && iconName ? FLATICON_GLYPHS[iconName] : undefined;

  return (
    <View style={styles.container}>
      {imageSource ? (
        <View style={styles.halo}>
          <Image
            source={imageSource}
            style={styles.emptyImage}
            tintColor={color}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={0}
          />
        </View>
      ) : glyph ? (
        <View style={styles.halo}>
          <Text style={[styles.flaticonGlyph, { color }]}>{glyph}</Text>
        </View>
      ) : Icon ? (
        <View style={styles.halo}>
          <Icon size={44} color={color} strokeWidth={1.4} />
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
    width: '100%',
    minHeight: 260,
    paddingVertical: 32,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    width: 96,
    height: 96,
    borderRadius: 28,
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  emptyImage: {
    width: 56,
    height: 56,
  },
  flaticonGlyph: {
    fontFamily: 'FlaticonRR',
    fontSize: 44,
    lineHeight: 48,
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
    opacity: 0.72,
  },
  actionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.green,
  },
});
