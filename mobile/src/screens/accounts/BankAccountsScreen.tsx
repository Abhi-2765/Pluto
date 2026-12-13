import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { type Href, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Landmark } from 'lucide-react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { AccountModal } from '@/components/accounts/AccountModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { useAccounts } from '@/hooks/useAccounts';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';
import type { BankAccount } from '@/types/finance';

const ROW_HEIGHT = 72;
const ROW_STRIDE = ROW_HEIGHT + 1; // 72px row + 1px Divider

interface DraggableAccountRowProps {
  account: BankAccount;
  index: number;
  totalCount: number;
  activeIndexSv: SharedValue<number>;
  hoverIndexSv: SharedValue<number>;
  translationYSv: SharedValue<number>;
  onPress: (accountId: string) => void;
  onDragStart: () => void;
  onHapticTick: () => void;
  onDragEnd: (fromIndex: number, toIndex: number) => void;
}

function DraggableAccountRow({
  account,
  index,
  totalCount,
  activeIndexSv,
  hoverIndexSv,
  translationYSv,
  onPress,
  onDragStart,
  onHapticTick,
  onDragEnd,
}: DraggableAccountRowProps) {
  const canReorder = totalCount > 1;

  const panGesture = Gesture.Pan()
    .enabled(canReorder)
    .activateAfterLongPress(250)
    .onStart(() => {
      activeIndexSv.value = index;
      hoverIndexSv.value = index;
      translationYSv.value = 0;
      runOnJS(onDragStart)();
    })
    .onUpdate((e) => {
      translationYSv.value = e.translationY;
      const rawHover = Math.round(index + e.translationY / ROW_STRIDE);
      const clampedHover = Math.max(0, Math.min(totalCount - 1, rawHover));
      if (clampedHover !== hoverIndexSv.value) {
        hoverIndexSv.value = clampedHover;
        runOnJS(onHapticTick)();
      }
    })
    .onFinalize(() => {
      const from = activeIndexSv.value;
      const to = hoverIndexSv.value;
      if (from === -1) return;
      activeIndexSv.value = -1;
      hoverIndexSv.value = -1;
      translationYSv.value = 0;
      runOnJS(onDragEnd)(from, to);
    });

  const tapGesture = Gesture.Tap().onEnd((_e, success) => {
    if (success && activeIndexSv.value === -1) {
      runOnJS(onPress)(account.id);
    }
  });

  const composedGesture = Gesture.Exclusive(panGesture, tapGesture);

  const animatedStyle = useAnimatedStyle(() => {
    const activeIdx = activeIndexSv.value;
    const hoverIdx = hoverIndexSv.value;

    if (activeIdx === index) {
      return {
        zIndex: 100,
        backgroundColor: PlutoTheme.colors.surfaceRaised,
        transform: [
          { translateY: translationYSv.value },
          { scale: withSpring(1.02, { damping: 22, stiffness: 320 }) },
        ],
      };
    }

    if (activeIdx === -1) {
      return {
        zIndex: 1,
        backgroundColor: 'transparent',
        transform: [{ translateY: 0 }, { scale: 1 }],
      };
    }

    let shift = 0;
    if (activeIdx < hoverIdx && index > activeIdx && index <= hoverIdx) {
      shift = -ROW_STRIDE;
    } else if (activeIdx > hoverIdx && index >= hoverIdx && index < activeIdx) {
      shift = ROW_STRIDE;
    }

    return {
      zIndex: 1,
      backgroundColor: 'transparent',
      transform: [
        { translateY: withSpring(shift, { damping: 22, stiffness: 280 }) },
        { scale: 1 },
      ],
    };
  });

  return (
    <Animated.View style={animatedStyle}>
      <GestureDetector gesture={composedGesture}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={`View ${account.name} details`}
          style={styles.accountRow}
        >
          <View style={styles.rowLeft}>
            <Text style={styles.accountName} numberOfLines={1}>
              {account.name}
            </Text>
            <View style={styles.metaRow}>
              <Text style={styles.accountKind} numberOfLines={1}>
                {account.kind}
              </Text>
              {account.isPrimary ? (
                <Text style={styles.primaryTag}>· Primary</Text>
              ) : null}
            </View>
          </View>

          <View style={styles.rowRight}>
            <AmountText
              amount={account.balance}
              style={styles.accountBalance}
            />
            <ChevronRight
              size={16}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          </View>
        </View>
      </GestureDetector>
      <Divider />
    </Animated.View>
  );
}

export function BankAccountsScreen() {
  const {
    accounts,
    totalBalance,
    createAccount,
    updateAccount,
    deleteAccount,
    reorderAccounts,
  } = useAccounts();
  const { registerHandler } = useQuickAdd();

  const [modalOpen, setModalOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const activeIndexSv = useSharedValue(-1);
  const hoverIndexSv = useSharedValue(-1);
  const translationYSv = useSharedValue(0);

  const openCreateModal = useCallback(() => {
    setModalOpen(true);
  }, []);

  useEffect(() => {
    return registerHandler('bank-account', () => {
      router.push('/add?type=account' as Href);
    });
  }, [registerHandler]);

  const handlePressAccount = useCallback((accountId: string) => {
    void Haptics.selectionAsync();
    router.push(`/account/${accountId}`);
  }, []);

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const handleHapticTick = useCallback(() => {
    void Haptics.selectionAsync();
  }, []);

  const handleDragEnd = useCallback(
    (fromIndex: number, toIndex: number) => {
      setIsDragging(false);
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex === toIndex ||
        fromIndex >= accounts.length ||
        toIndex >= accounts.length
      ) {
        return;
      }
      const nextIds = accounts.map((acc) => acc.id);
      const [moved] = nextIds.splice(fromIndex, 1);
      nextIds.splice(toIndex, 0, moved);
      reorderAccounts(nextIds);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    [accounts, reorderAccounts]
  );

  return (
    <ScreenContainer showFloatingAdd={!isDragging}>
      <TopBar title="BANK ACCOUNTS" showBack />

      <ScrollView
        scrollEnabled={!isDragging}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Total Liquid Balance Hero Chip */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="liquidGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.10" />
                <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#liquidGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <Text style={styles.heroLabel}>TOTAL LIQUID BALANCE</Text>
            <AmountText amount={totalBalance} style={styles.heroAmount} />
          </GlassCard>
        </View>

        {/* Individual Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>ACCOUNTS</Text>
            {accounts.length > 1 ? (
              <Text style={styles.sectionHint}>HOLD TO REORDER</Text>
            ) : null}
          </View>

          {accounts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Landmark
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={styles.emptyTitle}>No accounts yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the button below to add your first account.
              </Text>
            </View>
          ) : (
            <View>
              {accounts.map((account, index) => (
                <DraggableAccountRow
                  key={account.id}
                  account={account}
                  index={index}
                  totalCount={accounts.length}
                  activeIndexSv={activeIndexSv}
                  hoverIndexSv={hoverIndexSv}
                  translationYSv={translationYSv}
                  onPress={handlePressAccount}
                  onDragStart={handleDragStart}
                  onHapticTick={handleHapticTick}
                  onDragEnd={handleDragEnd}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <AccountModal
        visible={modalOpen}
        account={null}
        onClose={() => setModalOpen(false)}
        onCreate={createAccount}
        onUpdate={updateAccount}
        onDelete={deleteAccount}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: PlutoTheme.spacing.lg,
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
    gap: PlutoTheme.spacing.xs,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  section: {
    gap: PlutoTheme.spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 24,
    marginBottom: 4,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  sectionHint: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  accountRow: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  accountName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accountKind: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 1,
  },
  primaryTag: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.green,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  accountBalance: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  emptyBox: {
    paddingVertical: PlutoTheme.spacing.xl,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
    marginTop: 4,
  },
  emptySubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
});
