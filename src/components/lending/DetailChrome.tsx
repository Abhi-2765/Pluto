import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  ArrowLeft,
  ChevronRight,
  MoreHorizontal,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AmountText } from '@/components/ui/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { PlutoTheme } from '@/theme/tokens';

interface DetailTopBarProps {
  backLabel?: string;
  moreLabel?: string;
  onMorePress?: () => void;
}

/** Shared top navigation bar for friend and group detail screens. */
export function DetailTopBar({
  backLabel = 'Back to Ledger',
  moreLabel = 'More options',
  onMorePress,
}: DetailTopBarProps) {
  return (
    <View style={styles.topBar}>
      <Pressable
        onPress={() => router.back()}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
      >
        <ArrowLeft
          size={20}
          color={PlutoTheme.colors.textPrimary}
          strokeWidth={1.75}
        />
      </Pressable>

      {onMorePress ? (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onMorePress();
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={moreLabel}
          style={({ pressed }) => [
            styles.iconBtn,
            styles.iconBtnRight,
            pressed && styles.pressed,
          ]}
        >
          <MoreHorizontal
            size={20}
            color={PlutoTheme.colors.textSecondary}
            strokeWidth={1.75}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

interface DetailBalanceCardProps {
  eyebrow: string;
  balance: number;
  glowId: string;
  meta: React.ReactNode;
}

/** Shared glass balance card with radial glow for friend and group detail screens. */
export function DetailBalanceCard({
  eyebrow,
  balance,
  glowId,
  meta,
}: DetailBalanceCardProps) {
  const isPositive = balance > 0;
  const isNegative = balance < 0;
  const balanceColor = isPositive
    ? PlutoTheme.colors.green
    : isNegative
      ? PlutoTheme.colors.red
      : PlutoTheme.colors.textSecondary;

  return (
    <View style={styles.heroWrap}>
      <Svg
        width="100%"
        height="100%"
        style={styles.heroGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={glowId} cx="22%" cy="35%" r="68%">
            <Stop
              offset="0%"
              stopColor={isNegative ? '#FF4D4D' : '#00E57A'}
              stopOpacity="0.09"
            />
            <Stop
              offset="100%"
              stopColor={isNegative ? '#FF4D4D' : '#00E57A'}
              stopOpacity="0"
            />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${glowId})`} />
      </Svg>

      <GlassCard contentStyle={styles.heroCard}>
        <Text style={styles.heroLabel}>{eyebrow}</Text>
        <AmountText
          amount={balance}
          showSign={balance !== 0}
          style={[styles.heroAmount, { color: balanceColor }]}
        />
        <View style={styles.heroMetaWrap}>{meta}</View>
      </GlassCard>
    </View>
  );
}

interface DetailHistoryLinkRowProps {
  count: number;
  onPress: () => void;
}

/** Shared transaction history navigation row for friend and group detail screens. */
export function DetailHistoryLinkRow({
  count,
  onPress,
}: DetailHistoryLinkRowProps) {
  return (
    <View>
      <Divider />
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          onPress();
        }}
        accessibilityRole="button"
        accessibilityLabel="Transaction history"
        style={({ pressed }) => [
          styles.historyRow,
          pressed && styles.pressed,
        ]}
      >
        <View style={styles.historyLeft}>
          <Text style={styles.historyTitle}>Transaction history</Text>
          <Text style={styles.historySub}>
            {count} {count === 1 ? 'split & repayment' : 'splits & repayments'}
          </Text>
        </View>
        <ChevronRight
          size={18}
          color={PlutoTheme.colors.textSecondary}
          strokeWidth={1.75}
        />
      </Pressable>
      <Divider />
    </View>
  );
}

interface DetailBottomActionsProps {
  onAddSplit: () => void;
  showSettle: boolean;
  settleLabel: string;
  onSettle: () => void;
}

/** Fixed side-by-side bottom action bar shared by friend and group detail screens. */
export function DetailBottomActions({
  onAddSplit,
  showSettle,
  settleLabel,
  onSettle,
}: DetailBottomActionsProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bottomBar,
        { paddingBottom: Math.max(insets.bottom, 16) },
      ]}
    >
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          onAddSplit();
        }}
        accessibilityRole="button"
        accessibilityLabel="Add split"
        style={({ pressed }) => [
          styles.primaryBtn,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.primaryBtnText}>Add split</Text>
      </Pressable>

      {showSettle ? (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onSettle();
          }}
          accessibilityRole="button"
          accessibilityLabel={settleLabel}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.secondaryBtnText}>{settleLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface GlassBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onRequestClose?: () => void;
  children: React.ReactNode;
  overlay?: React.ReactNode;
}

/** Shared frosted-glass bottom sheet container for detail and history screens. */
export function GlassBottomSheet({
  visible,
  onClose,
  onRequestClose,
  children,
  overlay,
}: GlassBottomSheetProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onRequestClose ?? onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.scrim}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.glassSheet,
                { paddingBottom: Math.max(insets.bottom, 24) },
              ]}
            >
              <BlurView
                intensity={PlutoTheme.glass.blurIntensity}
                tint={PlutoTheme.glass.tint}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.sheetHandle} />
              {children}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
      {overlay}
    </Modal>
  );
}

export interface DetailSheetOption {
  label: string;
  icon: React.ReactNode;
  destructive?: boolean;
  onPress: () => void;
}

interface DetailOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  options: DetailSheetOption[];
}

/** Shared overflow action sheet for friend and group detail screens. */
export function DetailOptionsSheet({
  visible,
  onClose,
  options,
}: DetailOptionsSheetProps) {
  return (
    <GlassBottomSheet visible={visible} onClose={onClose}>
      {options.map((opt, idx) => (
        <View key={opt.label}>
          {idx > 0 ? <Divider /> : null}
          <Pressable
            onPress={opt.onPress}
            style={({ pressed }) => [
              styles.moreOption,
              pressed && styles.pressed,
            ]}
          >
            {opt.icon}
            <Text
              style={[
                styles.moreOptionText,
                opt.destructive && styles.moreOptionDestructive,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        </View>
      ))}
    </GlassBottomSheet>
  );
}

interface HistoryTopHeaderProps {
  subtitle: string;
  backLabel?: string;
}

/** Shared top header for friend and group transaction history screens. */
export function HistoryTopHeader({
  subtitle,
  backLabel = 'Back',
}: HistoryTopHeaderProps) {
  return (
    <View>
      <View style={styles.historyHeader}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <ArrowLeft
            size={20}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>

        <View style={styles.historyHeaderTitles}>
          <Text style={styles.historyHeaderTitle}>Transaction history</Text>
          <Text style={styles.historyHeaderSub} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>
      <Divider />
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 12,
    paddingBottom: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    marginLeft: -8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnRight: {
    marginLeft: 0,
    marginRight: -8,
  },
  heroWrap: {
    position: 'relative',
  },
  heroGlow: {
    position: 'absolute',
    top: -18,
    left: -18,
    right: -18,
    bottom: -18,
  },
  heroCard: {
    gap: 4,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
  },
  heroMetaWrap: {
    marginTop: 4,
  },
  historyRow: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  historyLeft: {
    flex: 1,
    gap: 3,
  },
  historyTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  historySub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 12,
    backgroundColor: 'rgba(8, 8, 8, 0.92)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PlutoTheme.colors.hairline,
  },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  scrim: {
    flex: 1,
    backgroundColor: PlutoTheme.colors.scrim,
    justifyContent: 'flex-end',
  },
  glassSheet: {
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.glassDrawer,
    borderTopLeftRadius: PlutoTheme.radii.glass,
    borderTopRightRadius: PlutoTheme.radii.glass,
    borderTopWidth: PlutoTheme.glass.borderWidth,
    borderTopColor: PlutoTheme.colors.glassBorder,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 12,
  },
  moreOption: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  moreOptionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  moreOptionDestructive: {
    color: PlutoTheme.colors.red,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 12,
    paddingBottom: 12,
  },
  historyHeaderTitles: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  historyHeaderTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 19,
    lineHeight: 24,
    color: PlutoTheme.colors.textPrimary,
  },
  historyHeaderSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
