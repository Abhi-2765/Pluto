import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { ChevronRight, Pencil, Trash2, UserRound } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompactGlossyFooter } from '@/components/add/GlossyAddPrimitives';
import {
  DetailHeroRow,
  DetailOptionsSheet,
  DetailSettleButton,
  DetailTopBar,
} from '@/components/lending/DetailChrome';
import {
  type SplitActionMode,
  SplitModal,
} from '@/components/lending/SplitModal';
import { AmountText } from '@/components/ui/AmountText';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { useLending } from '@/hooks/useLending';
import { PlutoTheme } from '@/theme/tokens';
import type { SplitEntry } from '@/types/finance';

const SPLIT_ACCENT = '#C084FC';
const SPLIT_CTA_TEXT = PlutoTheme.colors.textOnGreen;

export function FriendDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { friends, groups, renameFriend, deleteFriend, submitSplit } =
    useLending();

  const friend = useMemo(
    () => friends.find((f) => f.id === id) ?? null,
    [friends, id]
  );

  const [moreOpen, setMoreOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const [splitModalOpen, setSplitModalOpen] = useState(false);
  const [splitMode, setSplitMode] =
    useState<SplitActionMode>('Lent (They owe)');
  const [splitInitialAmount, setSplitInitialAmount] = useState<
    number | undefined
  >(undefined);

  const sharedGroups = useMemo(() => {
    if (!friend) return [];
    const firstName = friend.name.split(' ')[0];
    return groups.filter(
      (g) =>
        g.memberIds.includes(friend.id) ||
        g.memberBalances.some(
          (m) => m.memberId === friend.id || m.name === friend.name
        ) ||
        g.expenses.some(
          (e) =>
            e.paidBy === friend.name ||
            e.paidBy === firstName ||
            e.shares.some(
              (s) =>
                !s.isYou &&
                (s.name === friend.name || s.name === firstName)
            )
        )
    );
  }, [friend, groups]);

  const recentEntries = useMemo(() => {
    if (!friend) return [];
    const items: Array<{ entry: SplitEntry; historyRoute: Href }> =
      friend.entries.map((entry) => ({
        entry,
        historyRoute: `/friend/${friend.id}/history`,
      }));

    const firstName = friend.name.split(' ')[0];
    const directGroupName = `You & ${friend.name}`.toLowerCase();
    for (const grp of sharedGroups) {
      const isDirectGroup =
        grp.memberCount <= 2 || grp.name.toLowerCase() === directGroupName;
      if (!isDirectGroup) continue;

      for (const exp of grp.expenses) {
        const isRepayment = exp.title.startsWith('Repayment');
        const paidByFriend =
          exp.paidBy === friend.name || exp.paidBy === firstName;

        if (exp.paidBy === 'You') {
          const friendShare =
            exp.shares.find(
              (s) =>
                !s.isYou &&
                (s.name === friend.name || s.name === firstName)
            )?.amount ?? 0;
          if (friendShare > 0) {
            items.push({
              entry: {
                id: `grp-${grp.id}-${exp.id}`,
                title: exp.title,
                dateLabel: exp.dateShort || exp.fullDate,
                amount: friendShare,
                direction: isRepayment ? 'settlement' : 'owed_to_you',
                note: grp.name,
              },
              historyRoute: `/group/${grp.id}/history`,
            });
          }
        } else if (paidByFriend) {
          const yourShare =
            exp.shares.find((s) => s.isYou || s.name === 'You')?.amount ?? 0;
          if (yourShare > 0) {
            items.push({
              entry: {
                id: `grp-${grp.id}-${exp.id}`,
                title: exp.title,
                dateLabel: exp.dateShort || exp.fullDate,
                amount: yourShare,
                direction: isRepayment ? 'settlement' : 'you_owe',
                note: grp.name,
              },
              historyRoute: `/group/${grp.id}/history`,
            });
          }
        }
      }
    }

    return items;
  }, [friend, sharedGroups]);

  const effectiveBalance = useMemo(() => {
    if (!friend) return 0;
    const groupSum = sharedGroups.reduce((sum, g) => {
      const m = g.memberBalances.find((x) => x.memberId === friend.id);
      return sum + (m?.balance ?? 0);
    }, 0);
    return Math.round(((friend.balance ?? 0) + groupSum) * 100) / 100;
  }, [friend, sharedGroups]);

  if (!friend) {
    return (
      <SafeAreaView edges={['top']} style={styles.root}>
        <DetailTopBar title="Person" backLabel="Back" />
        <View style={styles.emptyState}>
          <EmptyState
            iconName="user-round"
            color={PlutoTheme.colors.textSecondary}
            title="Friend not found"
            subtitle="It may have been deleted."
            actionLabel="Back to Ledger"
            onAction={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isOwedToYou = effectiveBalance > 0;
  const isSettled = effectiveBalance === 0;

  const openAddSplit = () => {
    void Haptics.selectionAsync();
    router.push(`/split?friendId=${friend.id}`);
  };

  const openSettle = () => {
    void Haptics.selectionAsync();
    setSplitMode('Settle up');
    setSplitInitialAmount(Math.abs(effectiveBalance));
    setSplitModalOpen(true);
  };

  const openEditSheet = () => {
    setMoreOpen(false);
    setEditName(friend.name);
    setEditError(null);
    setEditOpen(true);
  };

  const handleSaveRename = () => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Enter a friend name');
      return;
    }
    renameFriend(friend.id, trimmed);
    setEditOpen(false);
  };

  const handleConfirmDelete = () => {
    setDeleteOpen(false);
    deleteFriend(friend.id);
    router.back();
  };

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <DetailTopBar
        title={friend.name}
        backLabel="Back to Ledger"
        moreLabel="Friend options"
        onMorePress={() => setMoreOpen(true)}
      />

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <DetailHeroRow
          icon={<UserRound size={32} color={SPLIT_ACCENT} strokeWidth={1.8} />}
          balance={effectiveBalance}
          subtitle={[
            friend.phone,
            isOwedToYou
              ? 'Owes you'
              : effectiveBalance < 0
                ? 'You owe'
                : 'Settled',
          ]
            .filter(Boolean)
            .join(' · ')}
        />

        {!isSettled ? (
          <DetailSettleButton
            label={isOwedToYou ? 'Mark as received' : 'Settle balance'}
            amount={Math.abs(effectiveBalance)}
            isPositive={isOwedToYou}
            onPress={openSettle}
          />
        ) : null}

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>RECENT ACTIVITY</Text>
          {recentEntries.length === 0 ? (
            <View style={styles.emptyPad}>
              <EmptyState
                iconName="receipt"
                title="No splits yet"
                subtitle="Splits and settlements with this person will appear here."
              />
            </View>
          ) : (
            <View style={styles.rowsWrap}>
              {recentEntries.map(({ entry, historyRoute }) => (
                <RecentEntryRow
                  key={entry.id}
                  entry={entry}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    router.push(historyRoute);
                  }}
                />
              ))}
            </View>
          )}
        </View>

        {sharedGroups.length > 0 ? (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionLabel}>SHARED GROUPS</Text>
            <View style={styles.rowsWrap}>
              {sharedGroups.map((group) => {
                const friendShare =
                  group.memberBalances.find((m) => m.memberId === friend.id)
                    ?.balance ?? 0;
                const pos = friendShare > 0;
                const neg = friendShare < 0;
                return (
                  <Pressable
                    key={group.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      router.push(`/group/${group.id}`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${group.name}`}
                    style={({ pressed }) => [
                      styles.sharedGroupRow,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.sharedGroupLeft}>
                      <Text style={styles.sharedGroupName} numberOfLines={1}>
                        {group.name}
                      </Text>
                      <Text style={styles.sharedGroupMeta}>
                        {group.memberCount} members
                      </Text>
                    </View>
                    <View style={styles.sharedGroupRight}>
                      <AmountText
                        amount={friendShare}
                        showSign={friendShare !== 0}
                        style={[
                          styles.sharedGroupAmount,
                          {
                            color: pos
                              ? PlutoTheme.colors.green
                              : neg
                                ? PlutoTheme.colors.red
                                : PlutoTheme.colors.textSecondary,
                          },
                        ]}
                      />
                      <ChevronRight
                        size={17}
                        color="#6B6B70"
                        strokeWidth={1.8}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <CompactGlossyFooter
        label="Add split"
        onPress={openAddSplit}
        accentColor={SPLIT_ACCENT}
        textColor={SPLIT_CTA_TEXT}
      />

      <DetailOptionsSheet
        visible={moreOpen}
        onClose={() => setMoreOpen(false)}
        options={[
          {
            label: 'Edit friend',
            icon: (
              <Pencil
                size={20}
                color={PlutoTheme.colors.textPrimary}
                strokeWidth={1.75}
              />
            ),
            onPress: openEditSheet,
          },
          {
            label: 'Delete friend',
            icon: (
              <Trash2
                size={20}
                color={PlutoTheme.colors.red}
                strokeWidth={1.75}
              />
            ),
            destructive: true,
            onPress: () => {
              setMoreOpen(false);
              setDeleteOpen(true);
            },
          },
        ]}
      />

      <RuledSheet
        visible={editOpen}
        title="Edit friend"
        onClose={() => setEditOpen(false)}
      >
        <RuledInputRow
          label="Friend name"
          value={editName}
          onChangeText={(text) => {
            setEditName(text);
            setEditError(null);
          }}
          placeholder="e.g. Rohan Sharma"
        />
        {editError ? <RuledErrorText message={editError} /> : null}
        <SheetSaveButton label="Save name" onPress={handleSaveRename} />
      </RuledSheet>

      <ConfirmModal
        visible={deleteOpen}
        title={`Delete ${friend.name}?`}
        message="This removes this friend and all their split history from your ledger."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />

      <SplitModal
        visible={splitModalOpen}
        friends={friends}
        groups={groups}
        initialTargetKind="Friend"
        initialTargetId={friend.id}
        initialMode={splitMode}
        initialAmount={splitInitialAmount}
        onClose={() => setSplitModalOpen(false)}
        onSubmit={(payload) => {
          submitSplit(payload);
        }}
      />
    </SafeAreaView>
  );
}

function RecentEntryRow({
  entry,
  onPress,
}: {
  entry: SplitEntry;
  onPress: () => void;
}) {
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
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.entryRow, pressed && styles.pressed]}
    >
      <View style={styles.entryLeft}>
        <Text style={styles.entryTitle} numberOfLines={1}>
          {entry.title}
        </Text>
        <Text style={styles.entryMeta} numberOfLines={1}>
          {entry.dateLabel}
          {entry.note ? ` · ${entry.note}` : ''}
        </Text>
      </View>

      <AmountText
        amount={signedAmount}
        showSign={!isSettlement}
        style={[styles.entryAmount, { color: amountColor }]}
      />
    </Pressable>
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
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 28,
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
  },
  sectionBlock: {
    marginTop: 24,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 11,
    letterSpacing: 1.3,
    color: '#6B6B70',
    textTransform: 'uppercase',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  emptyPad: {
    paddingHorizontal: 20,
  },
  entryRow: {
    minHeight: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  entryLeft: {
    flex: 1,
    gap: 2,
  },
  entryTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  entryMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
  },
  entryAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  sharedGroupRow: {
    minHeight: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  sharedGroupLeft: {
    flex: 1,
    gap: 2,
  },
  sharedGroupName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  sharedGroupMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
  },
  sharedGroupRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sharedGroupAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.72,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
});
