import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Trash2 } from 'lucide-react-native';

import { EditSipModal } from '@/components/invest/EditSipModal';
import { HoldingHeroCard } from '@/components/invest/HoldingHeroCard';
import { HoldingSipSection } from '@/components/invest/HoldingSipSection';
import { HoldingTxList } from '@/components/invest/HoldingTxList';
import { HoldingTxModal } from '@/components/invest/HoldingTxModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useAccounts } from '@/hooks/useAccounts';
import { useInvestments } from '@/hooks/useInvestments';
import { PlutoTheme } from '@/theme/tokens';
import type { HoldingTransaction, SipStatus } from '@/types/finance';

const SIP_STATUS_COLOR: Record<SipStatus, string> = {
  Active: PlutoTheme.colors.green,
  Skipped: PlutoTheme.colors.amber,
};

export function HoldingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { accounts } = useAccounts();
  const {
    investments,
    setSipStatus,
    updateSip,
    deleteSip,
    deleteHolding,
    addHoldingTransaction,
    updateHoldingTransaction,
    deleteHoldingTransaction,
  } = useInvestments();

  const holding = useMemo(
    () => investments.find((item) => item.id === id),
    [investments, id]
  );

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<HoldingTransaction | null>(null);
  const [sipModalOpen, setSipModalOpen] = useState(false);
  const [confirmStopSipOpen, setConfirmStopSipOpen] = useState(false);
  const [confirmDeleteHoldingOpen, setConfirmDeleteHoldingOpen] =
    useState(false);

  if (!holding) {
    return (
      <ScreenContainer>
        <TopBar title="HOLDING" showBack />
        <View style={styles.notFoundBox}>
          <Text style={styles.notFoundText}>Holding not found</Text>
        </View>
      </ScreenContainer>
    );
  }

  const sipStatus: SipStatus = holding.sipStatus ?? 'Active';
  const sipStatusColor = SIP_STATUS_COLOR[sipStatus];
  const sipStatusLabel =
    sipStatus === 'Skipped'
      ? 'Next skipped'
      : holding.nextSipLabel ?? 'Active';

  const accountNameById = new Map(accounts.map((a) => [a.id, a.name]));

  return (
    <ScreenContainer>
      <TopBar title="HOLDING" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <HoldingHeroCard holding={holding} />

        <HoldingSipSection
          holding={holding}
          sipStatus={sipStatus}
          sipStatusColor={sipStatusColor}
          sipStatusLabel={sipStatusLabel}
          onOpenSipModal={() => setSipModalOpen(true)}
          onSetSipStatus={(status) => setSipStatus(holding.id, status)}
          onConfirmStopSip={() => setConfirmStopSipOpen(true)}
        />

        <HoldingTxList
          transactions={holding.transactions}
          accountNameById={accountNameById}
          onAddTx={() => {
            setEditingTx(null);
            setTxModalOpen(true);
          }}
          onEditTx={(tx) => {
            setEditingTx(tx);
            setTxModalOpen(true);
          }}
        />

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setConfirmDeleteHoldingOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Delete holding"
          style={({ pressed }) => [
            styles.deleteHoldingBtn,
            pressed && styles.pressed,
          ]}
        >
          <Trash2
            size={18}
            color={PlutoTheme.colors.red}
            strokeWidth={1.75}
          />
          <Text style={styles.deleteHoldingText}>Delete Holding</Text>
        </Pressable>
      </ScrollView>

      <HoldingTxModal
        visible={txModalOpen}
        transaction={editingTx}
        onClose={() => setTxModalOpen(false)}
        onCreate={(input) => addHoldingTransaction(holding.id, input)}
        onUpdate={(txId, input) =>
          updateHoldingTransaction(holding.id, txId, input)
        }
        onDelete={(txId) => deleteHoldingTransaction(holding.id, txId)}
      />

      <EditSipModal
        visible={sipModalOpen}
        holding={holding}
        onClose={() => setSipModalOpen(false)}
        onSave={updateSip}
      />

      <ConfirmModal
        visible={confirmStopSipOpen}
        title="Stop SIP?"
        message={`Remove the recurring SIP schedule for "${holding.name}"? Your past transactions stay untouched.`}
        confirmLabel="Stop SIP"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          setConfirmStopSipOpen(false);
          deleteSip(holding.id);
        }}
        onCancel={() => setConfirmStopSipOpen(false)}
      />

      <ConfirmModal
        visible={confirmDeleteHoldingOpen}
        title="Delete holding?"
        message={`Remove "${holding.name}" and all its individual transactions from Portfolio?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          setConfirmDeleteHoldingOpen(false);
          deleteHolding(holding.id);
          router.back();
        }}
        onCancel={() => setConfirmDeleteHoldingOpen(false)}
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
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: PlutoTheme.spacing.screenPadding,
  },
  notFoundText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  deleteHoldingBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 77, 77, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 77, 0.24)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  deleteHoldingText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.red,
  },
  pressed: {
    opacity: 0.72,
  },
});
