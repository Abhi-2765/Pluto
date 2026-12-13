import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Plus } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import {
  type InvestmentInput,
  InvestModal,
} from '@/components/invest/InvestModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { CATEGORY_META_MAP } from '@/theme/visuals';
import { useInvestments } from '@/hooks/useInvestments';
import { PlutoTheme } from '@/theme/tokens';
import type { InvestmentCategory } from '@/types/finance';

export function CategoryHoldingsScreen() {
  const { category: rawCategory } = useLocalSearchParams<{
    category: string;
  }>();
  const decodedCategory = rawCategory
    ? decodeURIComponent(rawCategory)
    : 'Mutual Funds';
  const meta =
    CATEGORY_META_MAP[decodedCategory as InvestmentCategory] ??
    CATEGORY_META_MAP['Mutual Funds'];
  const categoryName = meta.category;
  const { Icon } = meta;

  const { investments, createHolding, updateHolding, deleteHolding } =
    useInvestments();
  const [modalOpen, setModalOpen] = useState(false);

  const { categoryHoldings, categoryTotal, portfolioPct } = useMemo(() => {
    const portfolioTotal = investments.reduce((sum, i) => sum + i.invested, 0);
    const filtered = investments
      .filter((i) => i.category === categoryName)
      .sort((a, b) => b.invested - a.invested);
    const catSum = filtered.reduce((sum, i) => sum + i.invested, 0);
    const pct =
      portfolioTotal > 0 ? Math.round((catSum / portfolioTotal) * 100) : 0;

    return {
      categoryHoldings: filtered,
      categoryTotal: catSum,
      portfolioPct: pct,
    };
  }, [investments, categoryName]);

  return (
    <ScreenContainer>
      <TopBar title={categoryName.toUpperCase()} showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Frosted Glass Card for Invested Amount */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="catInvestGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor={meta.color} stopOpacity="0.11" />
                <Stop offset="100%" stopColor={meta.color} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#catInvestGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <View style={styles.heroTop}>
              <View style={styles.catBadgeRow}>
                <Icon size={16} color={meta.color} strokeWidth={1.75} />
                <Text style={styles.heroLabel}>
                  INVESTED IN {categoryName.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.pctText}>{portfolioPct}% of total</Text>
            </View>

            <AmountText amount={categoryTotal} style={styles.heroAmount} />

            <Divider style={styles.heroDivider} />

            <Text style={styles.heroMeta}>
              {categoryHoldings.length}{' '}
              {categoryHoldings.length === 1 ? 'holding' : 'holdings'}
            </Text>
          </GlassCard>
        </View>

        {/* Holdings List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>HOLDINGS</Text>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Add ${categoryName} holding`}
              style={({ pressed }) => [
                styles.addBtn,
                pressed && styles.pressed,
              ]}
            >
              <Plus
                size={14}
                color={PlutoTheme.colors.green}
                strokeWidth={2}
              />
              <Text style={styles.addText}>Add</Text>
            </Pressable>
          </View>

          {categoryHoldings.length === 0 ? (
            <View style={styles.emptyBox}>
              <Icon
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={styles.emptyTitle}>No {categoryName} yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap Add above to log your first {categoryName} holding.
              </Text>
            </View>
          ) : (
            <View>
              {categoryHoldings.map((item) => (
                <View key={item.id}>
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      router.push(`/holding/${item.id}`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${item.name}`}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.rowLeft}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.rowSub} numberOfLines={1}>
                        {item.isSip && item.sipFrequency
                          ? `SIP ${item.sipFrequency} · ${
                              item.sipStatus === 'Skipped'
                                ? 'Next skipped'
                                : item.nextSipLabel ?? 'Active'
                            }`
                          : `${item.transactions.length} ${
                              item.transactions.length === 1
                                ? 'transaction'
                                : 'transactions'
                            }`}
                      </Text>
                    </View>

                    <View style={styles.rowRight}>
                      <AmountText
                        amount={item.invested}
                        style={styles.rowAmount}
                      />
                      <ChevronRight
                        size={16}
                        color={PlutoTheme.colors.textSecondary}
                        strokeWidth={1.75}
                      />
                    </View>
                  </Pressable>
                  <Divider />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <InvestModal
        visible={modalOpen}
        holding={null}
        initialCategory={categoryName}
        onClose={() => setModalOpen(false)}
        onCreate={(input: InvestmentInput, accountId?: string) =>
          createHolding(input, accountId)
        }
        onUpdate={updateHolding}
        onDelete={deleteHolding}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 60,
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
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  catBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 1,
  },
  pctText: {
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
  heroMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  section: {
    gap: PlutoTheme.spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  addBtn: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: 'rgba(0, 229, 122, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 122, 0.30)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
    color: PlutoTheme.colors.green,
  },
  row: {
    minHeight: 66,
    paddingVertical: 14,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  rowAmount: {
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
  pressed: {
    opacity: 0.72,
  },
});
