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

import { AllocationBar } from '@/components/invest/AllocationBar';
import { HoldingTxModal } from '@/components/invest/HoldingTxModal';
import {
  type InvestmentInput,
  InvestModal,
} from '@/components/invest/InvestModal';
import { PortfolioHeroCard } from '@/components/invest/PortfolioHeroCard';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/finance/AmountText';
import { CategoryBadge } from '@/components/finance/CategoryIcon';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  INVESTMENT_CATEGORIES,
  INVESTMENT_CATEGORY_EMOJI,
} from '@/theme/visuals';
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
        <PortfolioHeroCard
          totalInvested={totalInvested}
          holdingsCount={investments.length}
          activeSipCount={activeSipCount}
          nextSipLabel={nextSipLabel}
        />

        <AllocationBar slices={activeCategories} />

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
              iconName="trending-up"
              title="No investments yet"
              subtitle="Mutual funds, stocks, gold, and SIPs will appear here."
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
    flexGrow: 1,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: PlutoTheme.spacing.lg,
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
