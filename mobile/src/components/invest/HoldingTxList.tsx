import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronRight, Plus } from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';
import type { HoldingTransaction } from '@/types/finance';

interface HoldingTxListProps {
  transactions: HoldingTransaction[];
  accountNameById: Map<string, string>;
  onAddTx: () => void;
  onEditTx: (tx: HoldingTransaction) => void;
}

export function HoldingTxList({
  transactions,
  accountNameById,
  onAddTx,
  onEditTx,
}: HoldingTxListProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>TRANSACTIONS</Text>
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onAddTx();
          }}
          accessibilityRole="button"
          accessibilityLabel="Add transaction"
          style={({ pressed }) => [styles.addTxBtn, pressed && styles.pressed]}
        >
          <Plus size={14} color={PlutoTheme.colors.green} strokeWidth={2} />
          <Text style={styles.addTxText}>Add</Text>
        </Pressable>
      </View>

      {transactions.length === 0 ? (
        <View style={styles.emptyTxBox}>
          <Text style={styles.emptyTxText}>No transactions logged yet.</Text>
        </View>
      ) : (
        <View>
          {transactions.map((tx) => {
            const isSell = tx.type === 'Sell';
            const isLogOnly = !tx.accountId;
            const linkedAccount = tx.accountId
              ? accountNameById.get(tx.accountId)
              : undefined;
            const metaParts = [tx.dateLabel];
            if (linkedAccount) {
              metaParts.push(
                isSell ? `→ ${linkedAccount}` : `← ${linkedAccount}`
              );
            }
            if (tx.note) metaParts.push(tx.note);

            return (
              <View key={tx.id}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onEditTx(tx);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${tx.type} transaction`}
                  style={({ pressed }) => [
                    styles.txRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.txLeft}>
                    <Text style={styles.txType}>{tx.type}</Text>
                    <Text style={styles.txMeta} numberOfLines={1}>
                      {metaParts.join(' · ')}
                    </Text>
                  </View>

                  <View style={styles.txRight}>
                    <AmountText
                      amount={
                        isLogOnly
                          ? Math.abs(tx.amount)
                          : isSell
                            ? -tx.amount
                            : tx.amount
                      }
                      showSign={!isLogOnly && !isSell}
                      style={[
                        styles.txAmount,
                        {
                          color: isLogOnly
                            ? PlutoTheme.colors.textPrimary
                            : isSell
                              ? PlutoTheme.colors.red
                              : PlutoTheme.colors.green,
                        },
                      ]}
                    />
                    <ChevronRight
                      size={15}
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
  );
}

const styles = StyleSheet.create({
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
  addTxBtn: {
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
  addTxText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
    color: PlutoTheme.colors.green,
  },
  txRow: {
    minHeight: 62,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  txLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  txType: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  txMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  txAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
  },
  emptyTxBox: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyTxText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  pressed: {
    opacity: 0.72,
  },
});
