import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import type { ImageSource } from 'expo-image';
import { Image } from 'expo-image';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { getLimitLeftColor } from '@/theme/visuals';
import { formatOrdinalDay } from '@/utils/creditCards';
import { PlutoTheme } from '@/theme/tokens';
import type { CardNetwork, CreditCardItem } from '@/types/finance';

const NETWORK_AURA_COLOR: Record<CardNetwork, string> = {
  Visa: PlutoTheme.colors.amber,
  Mastercard: PlutoTheme.colors.red,
  Amex: PlutoTheme.colors.blue,
  RuPay: '#FFFFFF',
  Other: PlutoTheme.colors.textSecondary,
};

const NETWORK_IMAGE: Partial<Record<CardNetwork, ImageSource>> = {
  Visa: require('../../../assets/images/visa.png'),
  Mastercard: require('../../../assets/images/mastercard.png'),
  Amex: require('../../../assets/images/amex.png'),
  RuPay: require('../../../assets/images/rupay.png'),
};

interface CreditCardGlassProps {
  card: CreditCardItem;
  onPress: (card: CreditCardItem) => void;
}

/** Frosted glass credit card with network-matched aura and limit-left health bar. */
export function CreditCardGlass({ card, onPress }: CreditCardGlassProps) {
  const limitLeft = Math.max(0, card.limit - card.outstanding);
  const limitLeftRatio = card.limit > 0 ? limitLeft / card.limit : 0;
  const limitLeftPct = Math.max(0, Math.min(100, limitLeftRatio * 100));
  const barColor = getLimitLeftColor(limitLeftPct);
  const auraColor = NETWORK_AURA_COLOR[card.network];
  const gradPrefix = `cc-${card.id}`;

  return (
    <Pressable
      onPress={() => onPress(card)}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${card.name}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <BlurView intensity={26} tint="dark" style={StyleSheet.absoluteFill} />

      {/* Glass sheen & network-colored aura */}
      <Svg
        width="100%"
        height="100%"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient
            id={`${gradPrefix}-sheen`}
            x1="0"
            y1="0"
            x2="1"
            y2="1"
          >
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.07" />
            <Stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.01" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.03" />
          </LinearGradient>
          <RadialGradient
            id={`${gradPrefix}-aura`}
            cx="88%"
            cy="18%"
            r="68%"
          >
            <Stop
              offset="0%"
              stopColor={auraColor}
              stopOpacity={card.network === 'RuPay' ? '0.26' : '0.18'}
            />
            <Stop
              offset="55%"
              stopColor={auraColor}
              stopOpacity={card.network === 'RuPay' ? '0.09' : '0.05'}
            />
            <Stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect
          width="100%"
          height="100%"
          fill={`url(#${gradPrefix}-sheen)`}
        />
        <Rect width="100%" height="100%" fill={`url(#${gradPrefix}-aura)`} />
        <Circle
          cx="92%"
          cy="16%"
          r="58"
          stroke="rgba(255, 255, 255, 0.05)"
          strokeWidth="1"
          fill="none"
        />
        <Circle
          cx="92%"
          cy="16%"
          r="86"
          stroke="rgba(255, 255, 255, 0.035)"
          strokeWidth="1"
          fill="none"
        />
      </Svg>

      <View style={styles.inner}>
        {/* Top Row: Name + Bill/Due Dates on left, Card Network Logo on top-right */}
        <View style={styles.topRow}>
          <View style={styles.titleWrap}>
            <Text style={styles.cardName} numberOfLines={1}>
              {card.name}
            </Text>
            <View style={styles.datesRow}>
              <Text style={styles.dateItem}>
                Bill{' '}
                <Text style={styles.dateValue}>
                  {formatOrdinalDay(card.billingDay)}
                </Text>
              </Text>
              <Text style={styles.dateDot}>·</Text>
              <Text style={styles.dateItem}>
                Due{' '}
                <Text style={styles.dateValue}>
                  {formatOrdinalDay(card.dueDay)}
                </Text>
              </Text>
            </View>
          </View>

          {NETWORK_IMAGE[card.network] ? (
            <Image
              source={NETWORK_IMAGE[card.network]}
              style={
                card.network === 'RuPay'
                  ? styles.rupayNetworkLogo
                  : styles.networkLogo
              }
              contentFit="contain"
              cachePolicy="memory-disk"
              transition={0}
              accessibilityLabel={card.network}
            />
          ) : (
            <Text style={styles.otherNetworkText}>OTHER</Text>
          )}
        </View>

        {/* Masked Card Digits */}
        <Text style={styles.maskedDigits}>
          ••••  ••••  ••••  {card.last4}
        </Text>

        <Divider />

        {/* Outstanding vs Limit Left */}
        <View style={styles.metricsRow}>
          <View style={styles.metricCol}>
            <Text style={styles.metricLabel}>OUTSTANDING</Text>
            <AmountText amount={card.outstanding} style={styles.outstanding} />
          </View>

          <View style={[styles.metricCol, styles.metricRight]}>
            <Text style={styles.metricLabel}>
              LIMIT LEFT ·{' '}
              <Text style={{ color: barColor }}>
                {Math.round(limitLeftPct)}%
              </Text>
            </Text>
            <View style={styles.limitPair}>
              <AmountText
                amount={limitLeft}
                style={[styles.limitLeft, { color: barColor }]}
              />
              <Text style={styles.limitSlash}> / </Text>
              <AmountText amount={card.limit} style={styles.limitTotal} />
            </View>
          </View>
        </View>

        {/* Limit Left Health Bar */}
        <ProgressBar progress={limitLeftRatio} color={barColor} height={5} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 20,
    backgroundColor: 'rgba(20, 20, 24, 0.72)',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderTopColor: 'rgba(255, 255, 255, 0.26)',
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  inner: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  cardName: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.2,
    color: PlutoTheme.colors.textPrimary,
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateItem: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  dateValue: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: '#D4D4D8',
  },
  dateDot: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  networkLogo: {
    width: 64,
    height: 42,
    borderRadius: 4,
  },
  rupayNetworkLogo: {
    width: 78,
    height: 44,
  },
  maskedDigits: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 1.4,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: 'rgba(255, 255, 255, 0.76)',
    paddingTop: 2,
  },
  otherNetworkText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
    letterSpacing: 1.2,
    color: PlutoTheme.colors.textSecondary,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  metricCol: {
    gap: 4,
  },
  metricRight: {
    alignItems: 'flex-end',
  },
  metricLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  outstanding: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.5,
    color: PlutoTheme.colors.textPrimary,
  },
  limitPair: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  limitLeft: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  limitSlash: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  limitTotal: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
    color: PlutoTheme.colors.textSecondary,
  },
});
