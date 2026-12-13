import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Receipt, Trash2, UserRound, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import {
  DetailTopBar,
  GlassBottomSheet,
  HistoryTopHeader,
} from '@/components/lending/DetailChrome';
import { AmountText } from '@/components/finance/AmountText';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAccounts } from '@/hooks/useAccounts';
import { useLending } from '@/hooks/useLending';
import { PlutoTheme } from '@/theme/tokens';
import type { SplitEntry } from '@/types/finance';

function getDirectionLabel(entry: SplitEntry): string {
  if (entry.direction === 'owed_to_you') return 'Lent · They owe you';
  if (entry.direction === 'you_owe') return 'Borrowed · You owe';
  return 'Settlement';
}

export function FriendHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { friends, deleteFriendEntry } = useLending();
  const { accounts } = useAccounts();

  const friend = useMemo(
    () => friends.find((f) => f.id === id) ?? null,
    [friends, id]
  );

  const [selectedEntry, setSelectedEntry] = useState<SplitEntry | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const accountName = useMemo(() => {
    if (!selectedEntry?.accountId) return null;
    return accounts.find((a) => a.id === selectedEntry.accountId)?.name ?? null;
  }, [accounts, selectedEntry]);

  if (!friend) {
    return (
      <ScreenContainer>
        <DetailTopBar backLabel="Back" />
        <View style={styles.emptyWrap}>
          <EmptyState
            iconName="user-round"
            color={PlutoTheme.colors.textSecondary}
            title="Friend not found"
            subtitle="It may have been deleted."
            actionLabel="Back to Ledger"
            onAction={() => router.back()}
          />
        </View>
      </ScreenContainer>
    );
  }

  const handleConfirmDelete = () => {
    if (!selectedEntry) return;
    const entryId = selectedEntry.id;
    setConfirmDeleteOpen(false);
    setSelectedEntry(null);
    deleteFriendEntry(friend.id, entryId);
  };

  return (
    <ScreenContainer>
      <HistoryTopHeader
        subtitle={friend.name}
        backLabel={`Back to ${friend.name}`}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 32 + insets.bottom },
        ]}
      >
        {friend.entries.length === 0 ? (
          <EmptyState
            iconName="receipt"
            title="No splits or settlements yet"
            subtitle="History with this person will appear here."
          />
        ) : (
          <View>
            {friend.entries.map((entry, idx) => {
              const isOwedToYou = entry.direction === 'owed_to_you';
              const isYouOwe = entry.direction === 'you_owe';
              const isSettlement = entry.direction === 'settlement';
              const signedAmount = isYouOwe ? -entry.amount : entry.amount;
              const amountColor = isOwedToYou
                ? PlutoTheme.colors.green
                : isYouOwe
                  ? PlutoTheme.colors.red
                  : PlutoTheme.colors.textSecondary;

              return (
                <View key={entry.id}>
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectedEntry(entry);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${entry.title}`}
                    style={({ pressed }) => [
                      styles.row,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.dateBox}>
                      <Text style={styles.dateText} numberOfLines={1}>
                        {entry.dateLabel}
                      </Text>
                    </View>

                    <View style={styles.rowCenter}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {entry.title}
                      </Text>
                      <Text style={styles.rowMeta} numberOfLines={1}>
                        {getDirectionLabel(entry)}
                      </Text>
                    </View>

                    <AmountText
                      amount={signedAmount}
                      showSign={!isSettlement}
                      style={[styles.rowAmount, { color: amountColor }]}
                    />
                  </Pressable>
                  {idx < friend.entries.length - 1 ? <Divider /> : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <GlassBottomSheet
        visible={selectedEntry !== null}
        onClose={() => setSelectedEntry(null)}
        onRequestClose={() => {
          if (confirmDeleteOpen) setConfirmDeleteOpen(false);
          else setSelectedEntry(null);
        }}
        overlay={
          <ConfirmModal
            visible={confirmDeleteOpen}
            title="Delete entry?"
            message="This removes the entry and updates your balance with this friend."
            confirmLabel="Delete"
            cancelLabel="Cancel"
            destructive
            onConfirm={handleConfirmDelete}
            onCancel={() => setConfirmDeleteOpen(false)}
          />
        }
      >
        {selectedEntry ? (
          <>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderLeft}>
                <Text style={styles.sheetTitle}>{selectedEntry.title}</Text>
                <Text style={styles.sheetDate}>
                  {selectedEntry.dateLabel} · {getDirectionLabel(selectedEntry)}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedEntry(null)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
                style={styles.closeBtn}
              >
                <X
                  size={20}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
              </Pressable>
            </View>

            <View style={styles.sheetAmountBox}>
              <AmountText
                amount={
                  selectedEntry.direction === 'you_owe'
                    ? -selectedEntry.amount
                    : selectedEntry.amount
                }
                showSign={selectedEntry.direction !== 'settlement'}
                style={[
                  styles.sheetAmount,
                  {
                    color:
                      selectedEntry.direction === 'owed_to_you'
                        ? PlutoTheme.colors.green
                        : selectedEntry.direction === 'you_owe'
                          ? PlutoTheme.colors.red
                          : PlutoTheme.colors.textSecondary,
                  },
                ]}
              />
            </View>

            {(accountName || selectedEntry.note) && (
              <View style={styles.detailList}>
                {accountName ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>ACCOUNT</Text>
                    <Text style={styles.detailValue}>{accountName}</Text>
                  </View>
                ) : null}
                {selectedEntry.note ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>NOTE</Text>
                    <Text style={styles.detailValue}>{selectedEntry.note}</Text>
                  </View>
                ) : null}
              </View>
            )}

            <Pressable
              onPress={() => setConfirmDeleteOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Delete entry"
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
              <Text style={styles.deleteBtnText}>Delete entry</Text>
            </Pressable>
          </>
        ) : null}
      </GlassBottomSheet>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  dateBox: {
    minWidth: 52,
  },
  dateText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  rowCenter: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  rowMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  rowAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.72,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  sheetHeaderLeft: {
    flex: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  sheetTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 20,
    color: PlutoTheme.colors.textPrimary,
  },
  sheetDate: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
    marginTop: 4,
  },
  sheetAmountBox: {
    paddingVertical: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  sheetAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
  },
  detailList: {
    paddingVertical: 14,
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  detailLabel: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  detailValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  deleteBtn: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  deleteBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.red,
  },
});
