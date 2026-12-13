import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ChevronRight,
  Pencil,
  Play,
  Plus,
  Repeat,
  SkipForward,
  Trash2,
} from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { EditSipModal } from '@/components/invest/EditSipModal';
import { HoldingTxModal } from '@/components/invest/HoldingTxModal';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/ui/AmountText';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { CATEGORY_META_MAP } from '@/utils/investments';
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

  const meta = CATEGORY_META_MAP[holding.category];
  const { Icon } = meta;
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
        {/* Hero Card */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="holdingGlow" cx="28%" cy="35%" r="68%">
                <Stop offset="0%" stopColor={meta.color} stopOpacity="0.10" />
                <Stop offset="100%" stopColor={meta.color} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#holdingGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <View style={styles.heroCatRow}>
              <View style={styles.heroCatLeft}>
                <Icon size={16} color={meta.color} strokeWidth={1.75} />
                <Text style={styles.heroCatLabel}>
                  {holding.category.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.txnCount}>
                {holding.transactions.length}{' '}
                {holding.transactions.length === 1 ? 'txn' : 'txns'}
              </Text>
            </View>

            <Text style={styles.holdingTitle}>{holding.name}</Text>
            <AmountText amount={holding.invested} style={styles.heroAmount} />
          </GlassCard>
        </View>

        {/* SIP Management Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>RECURRING SIP</Text>

          {holding.isSip ? (
            <View style={styles.sipBox}>
              <View style={styles.sipTop}>
                <View style={styles.sipTopLeft}>
                  <AmountText
                    amount={holding.sipAmount ?? 0}
                    style={styles.sipAmount}
                  />
                  <Text style={styles.sipFreq}>
                    / {(holding.sipFrequency ?? 'Monthly').toLowerCase()}
                  </Text>
                </View>

                <Text style={[styles.sipStatus, { color: sipStatusColor }]}>
                  {sipStatusLabel}
                </Text>
              </View>

              <Divider />

              <View style={styles.sipActions}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSipModalOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Edit SIP"
                  style={({ pressed }) => [
                    styles.actionBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Pencil
                    size={14}
                    color={PlutoTheme.colors.textPrimary}
                    strokeWidth={1.75}
                  />
                  <Text style={styles.actionTextPrimary}>Edit SIP</Text>
                </Pressable>

                {sipStatus === 'Active' ? (
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSipStatus(holding.id, 'Skipped');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Skip next SIP"
                    style={({ pressed }) => [
                      styles.actionBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <SkipForward
                      size={14}
                      color={PlutoTheme.colors.amber}
                      strokeWidth={1.75}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        { color: PlutoTheme.colors.amber },
                      ]}
                    >
                      Skip next
                    </Text>
                  </Pressable>
                ) : null}

                {sipStatus === 'Skipped' ? (
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSipStatus(holding.id, 'Active');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Resume SIP"
                    style={({ pressed }) => [
                      styles.actionBtn,
                      styles.resumeBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Play
                      size={14}
                      color={PlutoTheme.colors.green}
                      strokeWidth={1.75}
                    />
                    <Text
                      style={[
                        styles.actionText,
                        { color: PlutoTheme.colors.green },
                      ]}
                    >
                      Resume
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setConfirmStopSipOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Stop SIP"
                  style={({ pressed }) => [
                    styles.actionBtn,
                    styles.stopBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Trash2
                    size={14}
                    color={PlutoTheme.colors.red}
                    strokeWidth={1.75}
                  />
                  <Text
                    style={[
                      styles.actionText,
                      { color: PlutoTheme.colors.red },
                    ]}
                  >
                    Stop SIP
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setSipModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Setup recurring SIP"
              style={({ pressed }) => [
                styles.setupSipBtn,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.setupSipLeft}>
                <Repeat
                  size={18}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
                <Text style={styles.setupSipText}>Setup recurring SIP</Text>
              </View>
              <Plus
                size={18}
                color={PlutoTheme.colors.green}
                strokeWidth={1.75}
              />
            </Pressable>
          )}
        </View>

        {/* Individual Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>TRANSACTIONS</Text>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add transaction"
              style={({ pressed }) => [
                styles.addTxBtn,
                pressed && styles.pressed,
              ]}
            >
              <Plus
                size={14}
                color={PlutoTheme.colors.green}
                strokeWidth={2}
              />
              <Text style={styles.addTxText}>Add</Text>
            </Pressable>
          </View>

          {holding.transactions.length === 0 ? (
            <View style={styles.emptyTxBox}>
              <Text style={styles.emptyTxText}>
                No transactions logged yet.
              </Text>
            </View>
          ) : (
            <View>
              {holding.transactions.map((tx) => {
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
                        setEditingTx(tx);
                        setTxModalOpen(true);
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
    gap: 6,
  },
  heroCatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroCatLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroCatLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  txnCount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  holdingTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.3,
    color: PlutoTheme.colors.textPrimary,
    marginTop: 2,
  },
  heroAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.hero.fontSize,
    lineHeight: PlutoTheme.typography.hero.lineHeight,
    letterSpacing: PlutoTheme.typography.hero.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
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
  sipBox: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    padding: PlutoTheme.spacing.md,
    gap: 12,
  },
  sipTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  sipTopLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  sipAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    color: PlutoTheme.colors.textPrimary,
  },
  sipFreq: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  sipStatus: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
  },
  sipActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resumeBtn: {
    borderColor: 'rgba(0, 229, 122, 0.35)',
    backgroundColor: 'rgba(0, 229, 122, 0.08)',
  },
  stopBtn: {
    borderColor: 'rgba(255, 77, 77, 0.25)',
    backgroundColor: 'rgba(255, 77, 77, 0.06)',
  },
  actionTextPrimary: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textPrimary,
  },
  actionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  setupSipBtn: {
    minHeight: 54,
    paddingHorizontal: 16,
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  setupSipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  setupSipText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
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
