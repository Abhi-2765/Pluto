import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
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
  CheckCircle2,
  ChevronRight,
  MoreHorizontal,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { GlossDarkBox } from '@/components/ui/GlossyPrimitives';
import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

interface DetailTopBarProps {
  title?: string;
  backLabel?: string;
  moreLabel?: string;
  onMorePress?: () => void;
}

/** Shared top navigation bar for friend and group detail screens. */
export function DetailTopBar({
  title,
  backLabel = 'Back to Ledger',
  moreLabel = 'More options',
  onMorePress,
}: DetailTopBarProps) {
  const [boxWidth, setBoxWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const isOverflowing = boxWidth > 0 && textWidth > boxWidth;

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
          size={19}
          color="#F2F2F2"
          strokeWidth={2}
        />
      </Pressable>

      {title ? (
        <View
          style={styles.topBarTitleWrap}
          onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
        >
          <ScrollView
            horizontal
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={
              isOverflowing
                ? styles.topBarScrollOverflow
                : styles.topBarScrollCentered
            }
          >
            <Text
              style={styles.topBarTitle}
              numberOfLines={1}
              onLayout={(e) => setTextWidth(e.nativeEvent.layout.width)}
            >
              {title}
            </Text>
          </ScrollView>
          {isOverflowing ? (
            <Svg
              width={28}
              height="100%"
              style={styles.topBarFade}
              pointerEvents="none"
            >
              <Defs>
                <LinearGradient id="titleFade" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0%" stopColor="#0A0A0B" stopOpacity="0" />
                  <Stop offset="100%" stopColor="#0A0A0B" stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#titleFade)" />
            </Svg>
          ) : null}
        </View>
      ) : null}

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
            pressed && styles.pressed,
          ]}
        >
          <MoreHorizontal
            size={19}
            color="#F2F2F2"
            strokeWidth={2}
          />
        </Pressable>
      ) : (
        <View style={styles.topBarSpacer} />
      )}
    </View>
  );
}

interface DetailHeroRowProps {
  icon: React.ReactNode;
  balance: number;
  name?: string;
  subtitle?: string;
}

/** Form-aligned hero row with GlossDarkBox icon on the left and tabular balance on the right. */
export function DetailHeroRow({
  icon,
  balance,
  name,
  subtitle,
}: DetailHeroRowProps) {
  const isPositive = balance > 0;
  const isNegative = balance < 0;
  const balanceColor = isPositive
    ? PlutoTheme.colors.green
    : isNegative
      ? PlutoTheme.colors.red
      : PlutoTheme.colors.textSecondary;

  return (
    <View style={styles.heroRow}>
      <GlossDarkBox borderRadius={20} style={styles.heroIconBox}>
        {icon}
      </GlossDarkBox>

      <View style={styles.heroRight}>
        <AmountText
          amount={balance}
          showSign={balance !== 0}
          style={[styles.heroAmount, { color: balanceColor }]}
        />
        {name ? (
          <Text style={styles.heroName} numberOfLines={1}>
            {name}
          </Text>
        ) : null}
        {subtitle ? (
          <Text style={styles.heroSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

interface DetailSettleButtonProps {
  label: string;
  amount: number;
  isPositive: boolean;
  onPress: () => void;
}

/** Glossy capsule button to settle up or mark a balance as received. */
export function DetailSettleButton({
  label,
  amount,
  isPositive,
  onPress,
}: DetailSettleButtonProps) {
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.settleWrap, pressed && styles.pressed]}
    >
      <GlossDarkBox borderRadius={16} style={styles.settleBox}>
        <View style={styles.settleLeft}>
          <CheckCircle2
            size={18}
            color={isPositive ? PlutoTheme.colors.green : '#C084FC'}
            strokeWidth={1.9}
          />
          <Text style={styles.settleLabel}>{label}</Text>
        </View>
        <View style={styles.settleRight}>
          <AmountText amount={amount} style={styles.settleAmount} />
          <ChevronRight size={17} color="#6B6B70" strokeWidth={1.8} />
        </View>
      </GlossDarkBox>
    </Pressable>
  );
}

interface DetailFormRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  onPress?: () => void;
}

/** Hairline form-style row shared by group and friend detail screens. */
export function DetailFormRow({
  icon,
  label,
  value,
  onPress,
}: DetailFormRowProps) {
  const content = (
    <View style={styles.formRow}>
      <View style={styles.formRowLeft}>
        {icon}
        <Text style={styles.formRowLabel}>{label}</Text>
      </View>
      <View style={styles.formRowRight}>
        <Text style={styles.formRowValue} numberOfLines={1}>
          {value}
        </Text>
        {onPress ? (
          <ChevronRight size={17} color="#6B6B70" strokeWidth={1.8} />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {content}
    </Pressable>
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
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  topBarTitleWrap: {
    flex: 1,
    marginHorizontal: 12,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  topBarScrollCentered: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBarScrollOverflow: {
    alignItems: 'center',
  },
  topBarTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 18,
    color: '#F2F2F2',
  },
  topBarFade: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
  },
  topBarSpacer: {
    width: 38,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#161618',
    borderWidth: 1,
    borderColor: '#26262A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 20,
  },
  heroIconBox: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRight: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 2,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 44,
    lineHeight: 50,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  heroName: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: '#F2F2F2',
    textAlign: 'right',
  },
  heroSubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: '#8E8E93',
    textAlign: 'right',
  },
  settleWrap: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  settleBox: {
    height: 50,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  settleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  settleLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    color: '#F2F2F2',
  },
  settleRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  settleAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    color: '#F2F2F2',
  },
  formRow: {
    minHeight: 56,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  formRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  formRowLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#8A8A8F',
  },
  formRowRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  formRowValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
    textAlign: 'right',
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
