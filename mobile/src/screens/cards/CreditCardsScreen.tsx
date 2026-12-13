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
import { CreditCard } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CreditCardGlass } from '@/components/cards/CreditCardGlass';
import { CreditCardModal } from '@/components/cards/CreditCardModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  formatRuledDigits,
  HeroAmountInput,
  parseRuledAmount,
  RuledDropdownRow,
  RuledErrorText,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { getLimitLeftColor } from '@/theme/visuals';
import { useAccounts } from '@/hooks/useAccounts';
import { useCreditCards } from '@/hooks/useCreditCards';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { CreditCardItem } from '@/types/finance';

export function CreditCardsScreen() {
  const { cards, createCard, updateCard, deleteCard, payCardBill } =
    useCreditCards();
  const { accounts } = useAccounts();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<CreditCardItem | null>(null);
  const [paySheetOpen, setPaySheetOpen] = useState(false);
  const [payCardId, setPayCardId] = useState('');
  const [payAccountName, setPayAccountName] = useState('');
  const [payAmountText, setPayAmountText] = useState('');
  const [payError, setPayError] = useState('');

  const { registerHandler } = useQuickAdd();

  const openCreateModal = useCallback(() => {
    setEditingCard(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((card: CreditCardItem) => {
    void Haptics.selectionAsync();
    setEditingCard(card);
    setModalOpen(true);
  }, []);

  const openPaySheet = useCallback(() => {
    const defaultCard =
      cards.find((c) => c.outstanding > 0) ?? cards[0] ?? null;
    if (!defaultCard) return;
    const defaultAcc = accounts.find((a) => a.isPrimary) ?? accounts[0];
    setPayCardId(defaultCard.id);
    setPayAccountName(defaultAcc?.name ?? '');
    setPayAmountText(
      defaultCard.outstanding > 0
        ? formatRuledDigits(String(defaultCard.outstanding))
        : ''
    );
    setPayError('');
    void Haptics.selectionAsync();
    setPaySheetOpen(true);
  }, [cards, accounts]);

  const handleQuickAction = useCallback(
    (optionId?: string) => {
      if (optionId === 'pay-bill') {
        if (cards.length === 0) {
          Alert.alert(
            'No credit cards yet',
            'Add a credit card first before paying a bill.'
          );
          return;
        }
        router.push('/add?type=credit-card&mode=pay-bill' as Href);
        return;
      }
      router.push('/add?type=credit-card&mode=add-card' as Href);
    },
    [cards.length]
  );

  useEffect(() => {
    return registerHandler('credit-card', handleQuickAction);
  }, [registerHandler, handleQuickAction]);

  const { totalOutstanding, totalLimit, totalLimitLeftPct, summaryColor } =
    useMemo(() => {
      const outstanding = cards.reduce((sum, c) => sum + c.outstanding, 0);
      const limit = cards.reduce((sum, c) => sum + c.limit, 0);
      const left = Math.max(0, limit - outstanding);
      const leftPct =
        limit > 0 ? Math.max(0, Math.min(100, (left / limit) * 100)) : 100;
      return {
        totalOutstanding: outstanding,
        totalLimit: limit,
        totalLimitLeftPct: leftPct,
        summaryColor: getLimitLeftColor(leftPct),
      };
    }, [cards]);

  const selectedPayCard = useMemo(
    () => cards.find((c) => c.id === payCardId) ?? cards[0],
    [cards, payCardId]
  );

  const handlePaySubmit = () => {
    const parsedAmount = parseRuledAmount(payAmountText);
    if (!selectedPayCard || parsedAmount <= 0) {
      setPayError('Enter a valid payment amount');
      return;
    }
    const matchedAcc = accounts.find((a) => a.name === payAccountName);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    payCardBill({
      cardId: selectedPayCard.id,
      amount: parsedAmount,
      accountId: matchedAcc?.id,
    });
    setPaySheetOpen(false);
  };

  return (
    <ScreenContainer showFloatingAdd>
      <TopBar title="CREDIT CARDS" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Summary Glass Card */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="cardsHeroGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor={summaryColor} stopOpacity="0.10" />
                <Stop offset="100%" stopColor={summaryColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#cardsHeroGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <Text style={styles.heroLabel}>TOTAL OUTSTANDING</Text>
            <AmountText amount={totalOutstanding} style={styles.heroAmount} />

            <Divider style={styles.heroDivider} />

            <View style={styles.heroFooter}>
              <View style={styles.limitWrap}>
                <Text style={styles.limitLabel}>TOTAL LIMIT </Text>
                <AmountText amount={totalLimit} style={styles.limitValue} />
              </View>
              <Text style={[styles.limitLeftPct, { color: summaryColor }]}>
                {Math.round(totalLimitLeftPct)}% left
              </Text>
            </View>
          </GlassCard>
        </View>

        {/* Glass Credit Cards Stack */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>YOUR CARDS</Text>
            <View style={styles.sectionActions}>
              {totalOutstanding > 0 && cards.length > 0 ? (
                <Pressable
                  onPress={openPaySheet}
                  accessibilityRole="button"
                  accessibilityLabel="Pay card bill"
                  style={({ pressed }) => [
                    styles.payPill,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.payPillText}>Pay bill</Text>
                </Pressable>
              ) : null}
              {cards.length > 0 ? (
                <Text style={styles.sectionHint}>TAP TO EDIT</Text>
              ) : null}
            </View>
          </View>

          {cards.length === 0 ? (
            <View style={styles.emptyBox}>
              <CreditCard
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <Text style={styles.emptyTitle}>No credit cards yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the button below to add your first card.
              </Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {cards.map((card) => (
                <CreditCardGlass
                  key={card.id}
                  card={card}
                  onPress={openEditModal}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <CreditCardModal
        visible={modalOpen}
        card={editingCard}
        onClose={() => setModalOpen(false)}
        onCreate={createCard}
        onUpdate={updateCard}
        onDelete={deleteCard}
      />

      <RuledSheet
        visible={paySheetOpen}
        title="Pay card bill"
        onClose={() => setPaySheetOpen(false)}
      >
        <HeroAmountInput
          value={payAmountText}
          onChangeText={(text) => {
            setPayAmountText(text);
            if (payError) setPayError('');
          }}
          hint={
            selectedPayCard
              ? `Outstanding: ${formatINR(selectedPayCard.outstanding)}`
              : undefined
          }
        />

        {cards.length > 0 ? (
          <RuledDropdownRow
            label="Card"
            menuTitle="SELECT CARD"
            options={cards.map((c) => c.name)}
            value={selectedPayCard?.name ?? ''}
            onChange={(name) => {
              const found = cards.find((c) => c.name === name);
              if (found) {
                setPayCardId(found.id);
                setPayAmountText(
                  found.outstanding > 0
                    ? formatRuledDigits(String(found.outstanding))
                    : ''
                );
              }
            }}
          />
        ) : null}

        {accounts.length > 0 ? (
          <RuledDropdownRow
            label="Pay from"
            menuTitle="SELECT ACCOUNT"
            options={accounts.map((a) => a.name)}
            value={payAccountName}
            onChange={setPayAccountName}
          />
        ) : null}

        <RuledErrorText message={payError} />

        <SheetSaveButton label="Pay bill" onPress={handlePaySubmit} />
      </RuledSheet>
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
  limitWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexShrink: 1,
  },
  limitLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  limitValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  limitLeftPct: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
  },
  section: {
    gap: PlutoTheme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  payPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: PlutoTheme.radii.full,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
  },
  payPillText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
    color: PlutoTheme.colors.green,
  },
  pressed: {
    opacity: 0.72,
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
  cardList: {
    gap: 16,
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
