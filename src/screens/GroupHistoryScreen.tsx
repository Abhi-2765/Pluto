import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Image as ImageIcon, Paperclip, Trash2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import {
  DetailTopBar,
  GlassBottomSheet,
  HistoryTopHeader,
} from '@/components/lending/DetailChrome';
import { AmountText } from '@/components/ui/AmountText';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { useLending } from '@/hooks/useLending';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { GroupExpense } from '@/types/finance';

export function GroupHistoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { groups, deleteGroupExpense } = useLending();

  const group = useMemo(
    () => groups.find((g) => g.id === id),
    [groups, id]
  );

  const [selectedExpense, setSelectedExpense] = useState<GroupExpense | null>(
    null
  );
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const groupedMonths = useMemo(() => {
    if (!group) return [];
    const map = new Map<string, GroupExpense[]>();
    for (const exp of group.expenses) {
      const list = map.get(exp.monthLabel) ?? [];
      list.push(exp);
      map.set(exp.monthLabel, list);
    }
    return Array.from(map.entries()).map(([monthLabel, items]) => ({
      monthLabel,
      items,
    }));
  }, [group]);

  if (!group) {
    return (
      <ScreenContainer>
        <DetailTopBar backLabel="Back" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <HistoryTopHeader
        subtitle={group.name}
        backLabel={`Back to ${group.name}`}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 32) },
        ]}
      >
        {groupedMonths.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No group splits logged yet.</Text>
          </View>
        ) : (
          groupedMonths.map((section) => (
            <View key={section.monthLabel} style={styles.monthSection}>
              <Text style={styles.monthLabel}>{section.monthLabel}</Text>
              {section.items.map((exp) => {
                const isPositive = exp.yourImpact > 0;
                const isNegative = exp.yourImpact < 0;
                const isMuted =
                  !exp.involved || exp.title.startsWith('Repayment');
                const amountColor = !exp.involved
                  ? PlutoTheme.colors.textSecondary
                  : isMuted
                    ? PlutoTheme.colors.textSecondary
                    : isPositive
                      ? PlutoTheme.colors.green
                      : PlutoTheme.colors.red;

                return (
                  <View key={exp.id}>
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setSelectedExpense(exp);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${exp.title}`}
                      style={({ pressed }) => [
                        styles.row,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.rowLeft}>
                        <View style={styles.titleRow}>
                          <Text
                            style={[
                              styles.rowTitle,
                              isMuted && styles.rowTitleMuted,
                            ]}
                            numberOfLines={1}
                          >
                            {exp.title}
                          </Text>
                          {exp.attachment ? (
                            <Paperclip
                              size={14}
                              color={PlutoTheme.colors.textSecondary}
                              strokeWidth={1.75}
                            />
                          ) : null}
                        </View>
                        <Text style={styles.rowMeta} numberOfLines={1}>
                          {exp.paidBy} paid · {exp.dateShort}
                        </Text>
                      </View>

                      {!exp.involved ? (
                        <Text style={styles.notInvolved}>Not involved</Text>
                      ) : (
                        <AmountText
                          amount={exp.yourImpact}
                          showSign={isPositive}
                          style={[styles.rowAmount, { color: amountColor }]}
                        />
                      )}
                    </Pressable>
                    <Divider />
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      <GlassBottomSheet
        visible={selectedExpense !== null}
        onClose={() => setSelectedExpense(null)}
        onRequestClose={() => {
          if (confirmDeleteOpen) setConfirmDeleteOpen(false);
          else setSelectedExpense(null);
        }}
        overlay={
          <ConfirmModal
            visible={confirmDeleteOpen}
            title="Delete split?"
            message={`Remove "${
              selectedExpense?.title ?? 'this split'
            }" from ${group.name}?`}
            confirmLabel="Delete"
            cancelLabel="Cancel"
            destructive
            onConfirm={() => {
              if (!selectedExpense) return;
              const expId = selectedExpense.id;
              setConfirmDeleteOpen(false);
              setSelectedExpense(null);
              deleteGroupExpense(group.id, expId);
            }}
            onCancel={() => setConfirmDeleteOpen(false)}
          />
        }
      >
        {selectedExpense ? (
          <>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderLeft}>
                <Text style={styles.sheetTitle}>{selectedExpense.title}</Text>
                <Text style={styles.sheetMeta}>
                  {`${selectedExpense.fullDate} · ${selectedExpense.paidBy} paid ${formatINR(
                    selectedExpense.totalPaid
                  )}`}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedExpense(null)}
                accessibilityLabel="Close"
                style={styles.closeBtn}
              >
                <X
                  size={20}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
              </Pressable>
            </View>
            <Divider />

            <View style={styles.sharesSection}>
              <Text style={styles.sharesLabel}>SHARES</Text>
              {selectedExpense.shares.map((share, idx) => (
                <View key={`${share.name}-${idx}`}>
                  <View style={styles.shareRow}>
                    <Text style={styles.shareName}>{share.name}</Text>
                    <AmountText
                      amount={share.amount}
                      style={[
                        styles.shareAmount,
                        {
                          color: share.isYou
                            ? PlutoTheme.colors.textSecondary
                            : PlutoTheme.colors.green,
                        },
                      ]}
                    />
                  </View>
                  <Divider />
                </View>
              ))}
            </View>

            {selectedExpense.attachment ? (
              <View style={styles.attachRow}>
                <View style={styles.attachThumb}>
                  <ImageIcon
                    size={22}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.5}
                  />
                </View>
                <Text style={styles.attachName}>
                  {selectedExpense.attachment}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setConfirmDeleteOpen(true);
              }}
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
              <Text style={styles.deleteBtnText}>Delete split</Text>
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
    paddingTop: PlutoTheme.spacing.md,
    gap: PlutoTheme.spacing.md,
  },
  monthSection: {
    gap: 2,
  },
  monthLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    paddingTop: 8,
    paddingBottom: 4,
  },
  row: {
    minHeight: 68,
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  rowTitleMuted: {
    color: PlutoTheme.colors.textSecondary,
  },
  rowMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  rowAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    flexShrink: 0,
  },
  notInvolved: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 0,
  },
  emptyBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 14,
  },
  sheetHeaderLeft: {
    flex: 1,
    gap: 4,
  },
  sheetTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 20,
    color: PlutoTheme.colors.textPrimary,
  },
  sheetMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  sharesSection: {
    paddingTop: 14,
  },
  sharesLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    marginBottom: 6,
  },
  shareRow: {
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  shareName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  shareAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
  },
  attachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  attachThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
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
  pressed: {
    opacity: 0.72,
  },
});
