import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Calendar } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { type LoanInput, LoanModal } from '@/components/loans/LoanModal';
import { PayInstallmentModal } from '@/components/loans/PayInstallmentModal';
import { AmountText } from '@/components/ui/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  computeDebtFreeLabel,
  computeMonthlyEquivalentEmi,
  getFrequencyUnit,
  MOCK_LOANS,
} from '@/data/mockLoans';
import { useAccounts } from '@/hooks/useAccounts';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { LoanItem } from '@/types/finance';

export function LoansScreen() {
  const { recordExpenseTransaction } = useAccounts();
  const { registerHandler } = useQuickAdd();

  const [loans, setLoans] = useState<LoanItem[]>(MOCK_LOANS);
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<LoanItem | null>(null);

  const openCreateLoan = useCallback(() => {
    setEditingLoan(null);
    setLoanModalOpen(true);
  }, []);

  const openEditLoan = useCallback((loan: LoanItem) => {
    void Haptics.selectionAsync();
    setEditingLoan(loan);
    setLoanModalOpen(true);
  }, []);

  useEffect(() => {
    return registerHandler('loan', (optionId) => {
      if (optionId === 'pay-installment') {
        setPayModalOpen(true);
      } else {
        openCreateLoan();
      }
    });
  }, [registerHandler, openCreateLoan]);

  const { totalRemaining, monthlyEmi, debtFreeLabel } = useMemo(() => {
    const remaining = loans.reduce((sum, l) => sum + l.outstanding, 0);
    return {
      totalRemaining: remaining,
      monthlyEmi: computeMonthlyEquivalentEmi(loans),
      debtFreeLabel: computeDebtFreeLabel(loans),
    };
  }, [loans]);

  const handleCreateLoan = (input: LoanInput) => {
    setLoans((prev) => [{ id: `loan-${Date.now()}`, ...input }, ...prev]);
  };

  const handleUpdateLoan = (id: string, input: LoanInput) => {
    setLoans((prev) =>
      prev.map((item) => (item.id === id ? { id, ...input } : item))
    );
  };

  const handleDeleteLoan = (id: string) => {
    setLoans((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePayInstallment = ({
    loanId,
    amount,
    accountId,
  }: {
    loanId: string;
    amount: number;
    accountId?: string;
  }) => {
    const target = loans.find((l) => l.id === loanId);
    if (!target) return;

    setLoans((prev) =>
      prev.map((loan) => {
        if (loan.id !== loanId) return loan;
        const nextOutstanding = Math.max(0, loan.outstanding - amount);
        const nextPaid = Math.min(
          loan.totalInstallments,
          loan.paidInstallments + 1
        );
        return {
          ...loan,
          outstanding: nextOutstanding,
          paidInstallments: nextPaid,
          isCurrentPeriodPaid: true,
        };
      })
    );

    recordExpenseTransaction({
      title: target.name,
      amount,
      accountId,
      badge: 'EMI',
    });
  };

  return (
    <ScreenContainer showFloatingAdd>
      <TopBar title="LOANS & EMIS" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Glass Card */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="loansHeroGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#F5A623" stopOpacity="0.09" />
                <Stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#loansHeroGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <Text style={styles.heroLabel}>TOTAL REMAINING</Text>
            <AmountText amount={totalRemaining} style={styles.heroAmount} />

            <Divider style={styles.heroDivider} />

            <View style={styles.heroFooter}>
              <View style={styles.emiWrap}>
                <Text style={styles.footerMuted}>MONTHLY EMI </Text>
                <AmountText amount={monthlyEmi} style={styles.footerMuted} />
              </View>
              <Text style={styles.debtFreeText}>{debtFreeLabel}</Text>
            </View>
          </GlassCard>
        </View>

        {/* Active Loans & EMIs */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>ACTIVE LOANS &amp; EMIS</Text>
            {loans.length > 0 ? (
              <Text style={styles.sectionHint}>TAP TO EDIT</Text>
            ) : null}
          </View>

          {loans.length === 0 ? (
            <View style={styles.emptyBox}>
              <Calendar
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={styles.emptyTitle}>No active loans</Text>
              <Text style={styles.emptySubtitle}>
                Tap the button below to add a loan or EMI.
              </Text>
            </View>
          ) : (
            <View>
              {loans.map((loan) => {
                const progress =
                  loan.totalInstallments > 0
                    ? loan.paidInstallments / loan.totalInstallments
                    : 0;
                const unit = getFrequencyUnit(loan.repaymentFrequency);
                const rateText =
                  loan.interestRate > 0
                    ? `${loan.interestRate}% ${loan.interestPeriod.toLowerCase()}`
                    : 'No-cost';

                return (
                  <View key={loan.id}>
                    <Pressable
                      onPress={() => openEditLoan(loan)}
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${loan.name}`}
                      style={({ pressed }) => [
                        styles.loanRow,
                        pressed && styles.rowPressed,
                      ]}
                    >
                      <View style={styles.rowTop}>
                        <View style={styles.rowLeft}>
                          <View style={styles.titleLine}>
                            <Text style={styles.loanName} numberOfLines={1}>
                              {loan.name}
                            </Text>
                            <Text
                              style={[
                                styles.statusText,
                                {
                                  color: loan.isCurrentPeriodPaid
                                    ? PlutoTheme.colors.green
                                    : PlutoTheme.colors.amber,
                                },
                              ]}
                            >
                              {loan.isCurrentPeriodPaid
                                ? '· Paid'
                                : `· Due ${loan.dueDay} Dec`}
                            </Text>
                          </View>

                          <Text style={styles.loanMeta} numberOfLines={1}>
                            {`${formatINR(loan.emiAmount)}/${unit} · ${rateText} · ${loan.paidInstallments}/${loan.totalInstallments} paid`}
                          </Text>
                        </View>

                        <View style={styles.rowRight}>
                          <AmountText
                            amount={loan.outstanding}
                            style={styles.remainingAmount}
                          />
                          <Text style={styles.leftSuffix}> left</Text>
                        </View>
                      </View>

                      <ProgressBar
                        progress={progress}
                        color={PlutoTheme.colors.green}
                        height={3}
                      />
                    </Pressable>
                    <Divider />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <LoanModal
        visible={loanModalOpen}
        loan={editingLoan}
        onClose={() => setLoanModalOpen(false)}
        onCreate={handleCreateLoan}
        onUpdate={handleUpdateLoan}
        onDelete={handleDeleteLoan}
      />

      <PayInstallmentModal
        visible={payModalOpen}
        loans={loans}
        onClose={() => setPayModalOpen(false)}
        onPay={handlePayInstallment}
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
  heroDivider: {
    marginTop: PlutoTheme.spacing.md,
    marginBottom: PlutoTheme.spacing.sm,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  emiWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexShrink: 1,
  },
  footerMuted: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  debtFreeText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'right',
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
  sectionHint: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  loanRow: {
    paddingVertical: PlutoTheme.spacing.md,
    gap: 12,
  },
  rowPressed: {
    opacity: 0.72,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  loanName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  statusText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 0,
  },
  loanMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexShrink: 0,
  },
  remainingAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  leftSuffix: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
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
