import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import {
  AddTransactionModal,
  resolveTxModalType,
} from '@/components/transactions/AddTransactionModal';
import { AmountText } from '@/components/ui/AmountText';
import {
  CategoryBadge,
  getCategoryAccentColor,
} from '@/components/ui/CategoryIcon';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { SYSTEM_TX_META } from '@/data/mockCategories';
import { useAccounts } from '@/hooks/useAccounts';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction, TransactionTone } from '@/types/finance';
import { parseDateKey } from '@/utils/ledger';

const TONE_COLOR: Record<TransactionTone, string> = {
  expense: PlutoTheme.colors.red,
  income: PlutoTheme.colors.green,
  transfer: PlutoTheme.colors.blue,
  investment: PlutoTheme.colors.gold,
  neutral: PlutoTheme.colors.textSecondary,
};

const TONE_DEFAULT_EMOJI: Record<TransactionTone, string> = {
  expense: SYSTEM_TX_META.expense.emoji,
  income: SYSTEM_TX_META.income.emoji,
  transfer: SYSTEM_TX_META.transfer.emoji,
  investment: '📈',
  neutral: '•',
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
      <Divider />
    </>
  );
}

export function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    accounts,
    categories,
    monthTransactions,
    dayActivities,
    removeSyncedTransaction,
  } = useAccounts();
  const [editModalOpen, setEditModalOpen] = useState(false);

  const decodedId = useMemo(() => {
    if (!id) return '';
    try {
      return decodeURIComponent(id);
    } catch {
      return id;
    }
  }, [id]);

  const tx = useMemo<ActivityTransaction | null>(() => {
    if (!decodedId) return null;
    for (const month of monthTransactions) {
      for (const group of month.groups) {
        const found = group.items.find(
          (item) => item.id === decodedId || item.id === id
        );
        if (found) return found;
      }
    }
    for (const day of Object.values(dayActivities)) {
      const found =
        day.items.find((item) => item.id === decodedId || item.id === id) ??
        day.more.find((item) => item.id === decodedId || item.id === id);
      if (found) return found;
    }
    return null;
  }, [decodedId, id, monthTransactions, dayActivities]);

  const handleOpenEdit = () => {
    void Haptics.selectionAsync();
    setEditModalOpen(true);
  };

  const handleDelete = () => {
    if (!tx) return;
    void Haptics.selectionAsync();
    Alert.alert(
      'Delete transaction',
      `Remove "${tx.title}"? This will update your ledger and account balance.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            void Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success
            );
            const adjustments: { accountId: string; delta: number }[] = [];
            if (tx.kind !== 'lending') {
              if (tx.kind === 'transfer') {
                if (tx.accountId) {
                  adjustments.push({
                    accountId: tx.accountId,
                    delta: Math.abs(tx.amount),
                  });
                }
                if (tx.title.includes(' → ')) {
                  const rhs = tx.title.split(' → ')[1]?.trim().toLowerCase();
                  const toAcc = accounts.find(
                    (a) => a.name.toLowerCase() === rhs
                  );
                  if (toAcc) {
                    adjustments.push({
                      accountId: toAcc.id,
                      delta: -Math.abs(tx.amount),
                    });
                  }
                }
              } else if (tx.accountId) {
                adjustments.push({
                  accountId: tx.accountId,
                  delta: -tx.amount,
                });
              }
            }
            removeSyncedTransaction(tx.sourceRef ?? tx.id, adjustments);
            router.back();
          },
        },
      ]
    );
  };

  const topBar = (
    <View style={styles.topBar}>
      <View style={styles.topBarLeft}>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          accessibilityRole="button"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <ArrowLeft
            size={20}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>
        <Text style={styles.topBarTitle}>TRANSACTION</Text>
      </View>

      {tx ? (
        <View style={styles.topBarActions}>
          <Pressable
            onPress={handleOpenEdit}
            accessibilityLabel="Edit transaction"
            accessibilityRole="button"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Pencil
              size={20}
              color={PlutoTheme.colors.textPrimary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Pressable
            onPress={handleDelete}
            accessibilityLabel="Delete transaction"
            accessibilityRole="button"
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
          >
            <Trash2
              size={20}
              color={PlutoTheme.colors.red}
              strokeWidth={1.75}
            />
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  if (!tx) {
    return (
      <ScreenContainer>
        {topBar}
        <View style={styles.emptyWrap}>
          <EmptyState
            emoji="🧾"
            color={PlutoTheme.colors.textSecondary}
            title="Transaction not found"
            subtitle="It may have been deleted."
          />
        </View>
      </ScreenContainer>
    );
  }

  const modalType = resolveTxModalType(tx);
  const accentColor =
    tx.categoryColor ??
    getCategoryAccentColor(modalType) ??
    TONE_COLOR[tx.tone];
  const resolvedEmoji = tx.emoji ?? TONE_DEFAULT_EMOJI[tx.tone];
  const matchedCategory = categories.find(
    (c) =>
      (tx.categoryId && c.id === tx.categoryId) ||
      (tx.categoryName &&
        c.name.toLowerCase() === tx.categoryName.toLowerCase())
  );
  const dateDisplay = formatCalendarDate(parseDateKey(tx.dateKey));

  const matchedAccount = tx.accountId
    ? accounts.find((a) => a.id === tx.accountId)
    : undefined;

  const isTransfer = modalType === 'Transfer' && tx.title.includes(' → ');
  const [transferFrom, transferTo] = isTransfer
    ? tx.title.split(' → ').map((s) => s.trim())
    : ['', ''];

  const metaParts = tx.meta
    .split(' · ')
    .map((s) => s.trim())
    .filter(Boolean);
  const accountLabel = matchedAccount?.name ?? (metaParts[1] || undefined);
  const paymentOrDetail = metaParts[0] || undefined;

  return (
    <ScreenContainer>
      {topBar}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Card */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="txDetailGlow" cx="24%" cy="32%" r="72%">
                <Stop offset="0%" stopColor={accentColor} stopOpacity="0.12" />
                <Stop offset="100%" stopColor={accentColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#txDetailGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroTypeRow}>
                <CategoryBadge
                  icon={matchedCategory?.icon}
                  emoji={resolvedEmoji}
                  color={
                    tx.tone === 'investment' || tx.kind === 'investment'
                      ? PlutoTheme.colors.gold
                      : accentColor
                  }
                  size={36}
                  emojiSize={18}
                />
                <Text style={[styles.heroType, { color: accentColor }]}>
                  {modalType.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.heroDate}>{dateDisplay}</Text>
            </View>

            <AmountText
              amount={tx.amount}
              showSign={tx.showSign}
              style={[styles.heroAmount, { color: TONE_COLOR[tx.tone] }]}
            />

            <Text style={styles.heroTitle} numberOfLines={2}>
              {isTransfer ? `${transferFrom} → ${transferTo}` : tx.title}
            </Text>
          </GlassCard>
        </View>

        {/* Ruled Details */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>DETAILS</Text>
          <Divider />

          <DetailRow label="TYPE" value={modalType} />
          <DetailRow label="DATE" value={dateDisplay} />

          {tx.categoryName ? (
            <DetailRow label="CATEGORY" value={tx.categoryName} />
          ) : null}

          {isTransfer ? (
            <>
              <DetailRow label="FROM" value={transferFrom} />
              <DetailRow label="TO" value={transferTo} />
            </>
          ) : accountLabel ? (
            <DetailRow label="ACCOUNT" value={accountLabel} />
          ) : null}

          {paymentOrDetail &&
          paymentOrDetail.toLowerCase() !== tx.categoryName?.toLowerCase() ? (
            <DetailRow label="METHOD" value={paymentOrDetail} />
          ) : null}

          {tx.badge ? <DetailRow label="TAG" value={tx.badge} /> : null}

          {tx.personalShare !== undefined ? (
            <DetailRow
              label="YOUR SHARE"
              value={formatINR(tx.personalShare)}
            />
          ) : null}
        </View>

        {/* Dedicated Notes Section */}
        {tx.note ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>NOTES</Text>
            <Divider />
            <View style={styles.noteBox}>
              <Text style={styles.noteText}>{tx.note}</Text>
            </View>
            <Divider />
          </View>
        ) : null}

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable
            onPress={handleOpenEdit}
            accessibilityRole="button"
            accessibilityLabel="Edit transaction"
            style={({ pressed }) => [
              styles.editBtn,
              pressed && styles.pressed,
            ]}
          >
            <Pencil
              size={17}
              color={PlutoTheme.colors.textOnGreen}
              strokeWidth={2}
            />
            <Text style={styles.editBtnText}>Edit transaction</Text>
          </Pressable>

          <Pressable
            onPress={handleDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete transaction"
            style={({ pressed }) => [
              styles.deleteBtn,
              pressed && styles.pressed,
            ]}
          >
            <Trash2
              size={17}
              color={PlutoTheme.colors.red}
              strokeWidth={1.75}
            />
            <Text style={styles.deleteBtnText}>Delete transaction</Text>
          </Pressable>
        </View>
      </ScrollView>

      <AddTransactionModal
        visible={editModalOpen}
        editingTx={tx}
        onClose={() => setEditModalOpen(false)}
        onDeleted={() => router.back()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 56,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: PlutoTheme.spacing.minTouchTarget,
    height: PlutoTheme.spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    letterSpacing: 1.4,
    color: PlutoTheme.colors.textPrimary,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.lg,
    paddingBottom: 64,
    gap: 28,
  },
  heroWrap: {
    position: 'relative',
    borderRadius: PlutoTheme.radii.glass,
    overflow: 'hidden',
  },
  heroCard: {
    gap: 10,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroType: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
  },
  heroDate: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.caption.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    marginTop: 4,
  },
  heroTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.25,
    color: PlutoTheme.colors.textPrimary,
  },
  section: {
    gap: 0,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    marginBottom: 10,
  },
  detailRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
  },
  detailLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 0,
  },
  detailValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
    textAlign: 'right',
    flex: 1,
  },
  noteBox: {
    paddingVertical: 14,
  },
  noteText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: 22,
    color: PlutoTheme.colors.textPrimary,
  },
  actions: {
    gap: 12,
    marginTop: 4,
  },
  editBtn: {
    minHeight: PlutoTheme.spacing.minTouchTarget,
    borderRadius: 12,
    backgroundColor: PlutoTheme.colors.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.textOnGreen,
  },
  deleteBtn: {
    minHeight: PlutoTheme.spacing.minTouchTarget,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 77, 0.35)',
    backgroundColor: 'rgba(255, 77, 77, 0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.red,
  },
  pressed: {
    opacity: 0.72,
  },
});
