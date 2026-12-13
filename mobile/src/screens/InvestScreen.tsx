import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { type Href, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronRight } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { HoldingTxModal } from '@/components/invest/HoldingTxModal';
import {
  type InvestmentInput,
  InvestModal,
} from '@/components/invest/InvestModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/ui/AmountText';
import { CategoryBadge } from '@/components/ui/CategoryIcon';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { INVESTMENT_CATEGORY_EMOJI } from '@/utils/categories';
import { INVESTMENT_CATEGORIES } from '@/utils/investments';
import { useInvestments } from '@/hooks/useInvestments';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';

export function InvestScreen() {
  const {
    investments,
    createHolding,
    updateHolding,
    deleteHolding,
    addHoldingTransaction,
  } = useInvestments();
  const { registerHandler } = useQuickAdd();

  const [investModalOpen, setInvestModalOpen] = useState(false);
  const [investModalIsSip, setInvestModalIsSip] = useState(false);
  const [sellModalOpen, setSellModalOpen] = useState(false);

  const openQuickAction = useCallback(
    (optionId?: string) => {
      if (optionId === 'Sell' && investments.length === 0) {
        Alert.alert(
          'No holdings yet',
          'Add an investment holding first before logging a sell.'
        );
        return;
      }
      const mode =
        optionId === 'SIP' || optionId === 'Sell' ? optionId : 'Buy';
      router.push(`/add?type=investment&mode=${mode}` as Href);
    },
    [investments.length]
  );

  useEffect(() => {
    return registerHandler('invest', openQuickAction);
  }, [registerHandler, openQuickAction]);

  const { totalInvested, activeSipCount, nextSipLabel, categoryStats } =
    useMemo(() => {
      const total = investments.reduce((sum, item) => sum + item.invested, 0);
      const activeSips = investments.filter(
        (item) => item.isSip && (item.sipStatus ?? 'Active') === 'Active'
      );
      const activeCnt = activeSips.length;
      const nextSip = activeSips.find((s) => s.nextSipLabel)?.nextSipLabel;

      const stats = INVESTMENT_CATEGORIES.map((meta) => {
        const items = investments.filter((i) => i.category === meta.category);
        const amount = items.reduce((sum, i) => sum + i.invested, 0);
        const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
        const ratio = total > 0 ? amount / total : 0;
        return {
          ...meta,
          count: items.length,
          amount,
          pct,
          ratio,
        };
      }).sort((a, b) => b.amount - a.amount || b.count - a.count);

      return {
        totalInvested: total,
        activeSipCount: activeCnt,
        nextSipLabel: nextSip,
        categoryStats: stats,
      };
    }, [investments]);

  const activeCategories = useMemo(
    () => categoryStats.filter((c) => c.amount > 0),
    [categoryStats]
  );

  return (
    <ScreenContainer>
      <TopBar title="INVEST" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Glass Card: Invested Amount Only */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="investGlow" cx="30%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.09" />
                <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#investGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <View style={styles.heroHeader}>
              <Text style={styles.heroLabel}>TOTAL INVESTED</Text>
              <Text style={styles.holdingsCount}>
                {investments.length}{' '}
                {investments.length === 1 ? 'holding' : 'holdings'}
              </Text>
            </View>

            <AmountText amount={totalInvested} style={styles.heroAmount} />

            <Divider style={styles.heroDivider} />

            <View style={styles.heroFooter}>
              <Text style={styles.footerMuted}>
                {activeSipCount} active {activeSipCount === 1 ? 'SIP' : 'SIPs'}
              </Text>
              <Text style={styles.footerAccent}>
                {activeSipCount > 0
                  ? nextSipLabel
                    ? `Next SIP · ${nextSipLabel}`
                    : `${activeSipCount} active`
                  : 'No active SIPs'}
              </Text>
            </View>
          </GlassCard>
        </View>

        {/* Allocation Bar + 2-Column Legend */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ALLOCATION</Text>

          <View style={styles.stackedBar}>
            {activeCategories.length === 0 ? (
              <View style={styles.emptyBar} />
            ) : (
              activeCategories.map((cat) => (
                <View
                  key={cat.category}
                  style={{
                    flex: cat.ratio,
                    height: '100%',
                    backgroundColor: cat.color,
                  }}
                />
              ))
            )}
          </View>

          {activeCategories.length > 0 ? (
            <View style={styles.legendGrid}>
              {activeCategories.map((cat) => (
                <View key={cat.category} style={styles.legendItem}>
                  <View style={styles.legendLeft}>
                    <View
                      style={[
                        styles.legendSquare,
                        { backgroundColor: cat.color },
                      ]}
                    />
                    <Text style={styles.legendName} numberOfLines={1}>
                      {cat.category}
                    </Text>
                  </View>
                  <Text style={styles.legendPct}>{cat.pct}%</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* Categories Only */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>CATEGORIES</Text>
            {activeCategories.length > 0 ? (
              <Text style={styles.sectionHint}>TAP TO OPEN</Text>
            ) : null}
          </View>

          {activeCategories.length === 0 ? (
            <EmptyState
              emoji="📈"
              color={PlutoTheme.colors.gold}
              title="No investments yet"
              subtitle="Add Mutual Funds, Stocks, Gold, or SIPs to track your portfolio."
            />
          ) : (
            <View>
            {activeCategories.map((cat) => {
              const emojiMeta = INVESTMENT_CATEGORY_EMOJI[cat.category];
              return (
                <View key={cat.category}>
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      router.push(
                        `/invest-category/${encodeURIComponent(cat.category)}`
                      );
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${cat.category}`}
                    style={({ pressed }) => [
                      styles.categoryRow,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <View style={styles.rowLeft}>
                      <CategoryBadge
                        icon={emojiMeta.icon}
                        emoji={emojiMeta.emoji}
                        color={PlutoTheme.colors.gold}
                        size={40}
                        emojiSize={18}
                      />
                      <View style={styles.rowTextWrap}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {cat.category}
                        </Text>
                        <Text style={styles.rowSub}>
                          {cat.count}{' '}
                          {cat.count === 1 ? 'holding' : 'holdings'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.categoryRight}>
                      <View style={styles.rowRight}>
                        <AmountText
                          amount={cat.amount}
                          style={styles.rowAmount}
                        />
                        <Text style={styles.rowPct}>{cat.pct}%</Text>
                      </View>
                      <ChevronRight
                        size={16}
                        color={PlutoTheme.colors.textSecondary}
                        strokeWidth={1.75}
                      />
                    </View>
                  </Pressable>
                  <Divider />
                </View>
              );
            })}
            </View>
          )}
        </View>
      </ScrollView>

      <InvestModal
        visible={investModalOpen}
        holding={null}
        initialIsSip={investModalIsSip}
        onClose={() => setInvestModalOpen(false)}
        onCreate={(input: InvestmentInput, accountId?: string) =>
          createHolding(input, accountId)
        }
        onUpdate={updateHolding}
        onDelete={deleteHolding}
      />

      <HoldingTxModal
        visible={sellModalOpen}
        transaction={null}
        initialType="Sell"
        holdings={investments}
        onClose={() => setSellModalOpen(false)}
        onCreate={(input, holdingId) => {
          if (holdingId) {
            addHoldingTransaction(holdingId, input);
          }
        }}
        onUpdate={() => {}}
        onDelete={() => {}}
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
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  holdingsCount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  heroDivider: {
    marginTop: PlutoTheme.spacing.md,
    marginBottom: PlutoTheme.spacing.sm,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerMuted: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  footerAccent: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.green,
  },
  section: {
    gap: PlutoTheme.spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  stackedBar: {
    height: 8,
    width: '100%',
    flexDirection: 'row',
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.surfaceHigh,
  },
  emptyBar: {
    flex: 1,
    backgroundColor: PlutoTheme.colors.surfaceHigh,
  },
  legendGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 20,
    rowGap: 8,
    marginTop: 6,
  },
  legendItem: {
    width: '46%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  legendSquare: {
    width: 6,
    height: 6,
    flexShrink: 0,
  },
  legendName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 1,
  },
  legendPct: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textPrimary,
  },
  categoryRow: {
    minHeight: 60,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  categoryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  rowPressed: {
    opacity: 0.72,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  rowTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
  },
  rowSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  rowRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: 2,
  },
  rowAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  rowPct: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
});
