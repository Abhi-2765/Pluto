import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowLeft, Trash2, X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompactGlossyFooter } from '@/components/ui/GlossyPrimitives';
import {
  TransactionForm,
  type TxKind,
} from '@/components/add/TransactionForm';
import { getCategoryAccentColor } from '@/components/finance/CategoryIcon';
import { TransactionDetailBody } from '@/components/transactions/TransactionDetailBody';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAccounts } from '@/hooks/useAccounts';
import { PlutoTheme } from '@/theme/tokens';
import type { ActivityTransaction, TransactionTone } from '@/types/finance';
import { SYSTEM_TX_META } from '@/theme/visuals';
import { parseDateKey } from '@/utils/ledger';

const TONE_COLOR: Record<TransactionTone, string> = {
  expense: '#EF4444',
  income: '#22C55E',
  transfer: PlutoTheme.colors.blue,
  investment: PlutoTheme.colors.gold,
  neutral: PlutoTheme.colors.textSecondary,
};

function getManagedLocation(tx: ActivityTransaction): string | null {
  if (
    tx.sourceRef?.startsWith('gexp:') ||
    tx.sourceRef?.startsWith('split') ||
    tx.kind === 'lending'
  ) {
    return 'Splits';
  }
  if (tx.sourceRef?.startsWith('inv:') || tx.kind === 'investment') {
    return 'Investments';
  }
  if (tx.sourceRef?.startsWith('loan_emi:') || tx.badge === 'EMI') {
    return 'Loans';
  }
  if (
    tx.id.startsWith('ccpay-') ||
    tx.categoryId === 'trf-card-pay' ||
    tx.badge === 'Card Bill'
  ) {
    return 'Credit Cards';
  }
  return null;
}

function resolveEditKind(tx: ActivityTransaction): TxKind {
  if (tx.kind === 'income' || tx.tone === 'income') return 'Income';
  if (tx.kind === 'transfer' || tx.tone === 'transfer') return 'Transfer';
  return 'Expense';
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

  const tx = useMemo<ActivityTransaction | undefined>(() => {
    if (!decodedId) return undefined;
    for (const month of monthTransactions) {
      for (const grp of month.groups) {
        const hit = grp.items.find((item) => item.id === decodedId);
        if (hit) return hit;
      }
    }
    for (const day of Object.values(dayActivities)) {
      const hit = day.items.find((item) => item.id === decodedId);
      if (hit) return hit;
    }
    return undefined;
  }, [decodedId, monthTransactions, dayActivities]);

  const managedLocation = tx ? getManagedLocation(tx) : null;

  const handleDelete = () => {
    if (!tx || managedLocation) return;
    Alert.alert(
      'Delete transaction',
      `Remove "${tx.title}"? This will update your account balance.`,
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
            removeSyncedTransaction(tx.sourceRef ?? tx.id, adjustments);
            router.back();
          },
        },
      ]
    );
  };

  if (!tx) {
    return (
      <SafeAreaView edges={['top']} style={styles.root}>
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          >
            <ArrowLeft size={19} color="#F2F2F2" strokeWidth={2} />
          </Pressable>
          <Text style={styles.headerTitle}>Transaction</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.emptyWrap}>
          <EmptyState
            iconName="receipt"
            title="Transaction not found"
            subtitle="It may have been deleted."
            actionLabel="Go back"
            onAction={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const editKind = resolveEditKind(tx);
  const accentColor =
    tx.categoryColor ??
    getCategoryAccentColor(editKind) ??
    TONE_COLOR[tx.tone];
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

  const isTransfer = editKind === 'Transfer' && tx.title.includes(' → ');
  const [transferFrom, transferTo] = isTransfer
    ? tx.title.split(' → ').map((s) => s.trim())
    : ['', ''];

  const metaParts = tx.meta
    .split(' · ')
    .map((s) => s.trim())
    .filter(Boolean);
  const accountLabel = matchedAccount?.name ?? metaParts[1];
  const methodLabel =
    tx.badge ??
    (metaParts[0] &&
    metaParts[0].toLowerCase() !== tx.categoryName?.toLowerCase()
      ? metaParts[0]
      : undefined);

  const ctaColor =
    editKind === 'Income'
      ? '#22C55E'
      : editKind === 'Transfer'
        ? PlutoTheme.colors.blue
        : '#EF4444';
  const ctaTextColor = editKind === 'Income' ? '#0A0A0B' : '#FFFFFF';

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      {/* Header matching AddScreen */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
        >
          <ArrowLeft size={19} color="#F2F2F2" strokeWidth={2} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {editKind}
        </Text>
        {!managedLocation ? (
          <Pressable
            onPress={handleDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete transaction"
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          >
            <Trash2 size={18} color={PlutoTheme.colors.red} strokeWidth={1.9} />
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <TransactionDetailBody
          tx={tx}
          matchedCategory={matchedCategory}
          accentColor={accentColor}
          amountColor={TONE_COLOR[tx.tone]}
          isTransfer={isTransfer}
          transferFrom={transferFrom}
          transferTo={transferTo}
          dateDisplay={dateDisplay}
          accountLabel={accountLabel}
          methodLabel={methodLabel}
          managedLocation={managedLocation}
        />
      </ScrollView>

      {!managedLocation ? (
        <CompactGlossyFooter
          label="Edit transaction"
          onPress={() => {
            void Haptics.selectionAsync();
            setEditModalOpen(true);
          }}
          accentColor={ctaColor}
          textColor={ctaTextColor}
        />
      ) : null}

      {/* Edit Modal using the exact TransactionForm template */}
      <Modal
        visible={editModalOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setEditModalOpen(false)}
      >
        <SafeAreaView edges={['top']} style={styles.root}>
          <View style={styles.editHeader}>
            <Text style={styles.editHeaderTitle}>
              {`Edit ${editKind.toLowerCase()}`}
            </Text>
            <Pressable
              onPress={() => setEditModalOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close edit"
              style={({ pressed }) => [
                styles.circleBtn,
                pressed && styles.pressed,
              ]}
            >
              <X size={20} color="#F2F2F2" strokeWidth={2} />
            </Pressable>
          </View>
          <TransactionForm
            initialMode={editKind}
            editingTx={tx}
            onSuccess={() => {
              void Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              setEditModalOpen(false);
            }}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 18,
    color: '#F2F2F2',
  },
  headerSpacer: {
    width: 38,
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#161618',
    borderWidth: 1,
    borderColor: '#26262A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 28,
  },
  editHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  editHeaderTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: '#F2F2F2',
  },
  pressed: {
    opacity: 0.72,
  },
});
