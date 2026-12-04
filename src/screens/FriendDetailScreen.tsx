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
import { ChevronRight, Pencil, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import {
  DetailBalanceCard,
  DetailBottomActions,
  DetailHistoryLinkRow,
  DetailOptionsSheet,
  DetailTopBar,
} from '@/components/lending/DetailChrome';
import {
  type SplitActionMode,
  SplitModal,
} from '@/components/lending/SplitModal';
import { AmountText } from '@/components/ui/AmountText';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import {
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { makeInitials } from '@/data/mockLending';
import { useLending } from '@/hooks/useLending';
import { PlutoTheme } from '@/theme/tokens';
import type { SplitEntry } from '@/types/finance';

export function FriendDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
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

  const totalActivity = useMemo(() => {
    if (!friend) return 0;
    return friend.entries
      .filter((e) => e.direction !== 'settlement')
      .reduce((sum, e) => sum + e.amount, 0);
  }, [friend]);

  const sharedGroups = useMemo(() => {
    if (!friend) return [];
    return groups.filter(
      (g) =>
        g.memberIds.includes(friend.id) ||
        g.memberBalances.some(
          (m) => m.memberId === friend.id || m.name === friend.name
        )
    );
  }, [friend, groups]);

  const recentEntries = useMemo(
    () => (friend ? friend.entries.slice(0, 4) : []),
    [friend]
  );

  if (!friend) {
    return (
      <ScreenContainer>
        <DetailTopBar backLabel="Back" />
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>Friend not found</Text>
        </View>
      </ScreenContainer>
    );
  }

  const isOwedToYou = friend.balance > 0;
  const isSettled = friend.balance === 0;

  const openAddSplit = () => {
    void Haptics.selectionAsync();
    router.push(`/split?kind=individual&friendId=${friend.id}`);
  };

  const openSettle = () => {
    void Haptics.selectionAsync();
    setSplitMode('Settle up');
    setSplitInitialAmount(Math.abs(friend.balance));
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
    <ScreenContainer>
      <DetailTopBar
        backLabel="Back to Ledger"
        moreLabel="Friend options"
        onMorePress={() => setMoreOpen(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 112 + Math.max(insets.bottom, 12) },
        ]}
      >
        <View style={styles.headerBlock}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.friendTitle} numberOfLines={2}>
              {friend.name}
            </Text>
            <Text style={styles.lastActivity}>{friend.lastActivity}</Text>
          </View>

          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{makeInitials(friend.name)}</Text>
          </View>
        </View>

        <DetailBalanceCard
          eyebrow={`Your balance with ${friend.name}`}
          balance={friend.balance}
          glowId="friendGlow"
          meta={
            <View style={styles.heroMetaRow}>
              <Text style={styles.heroMetaText}>
                {friend.entries.length}{' '}
                {friend.entries.length === 1 ? 'entry' : 'entries'}
              </Text>
              <Text style={styles.heroMetaDot}>·</Text>
              <Text style={styles.heroMetaText}>Total activity </Text>
              <AmountText amount={totalActivity} style={styles.heroMetaAmount} />
            </View>
          }
        />

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>RECENT ACTIVITY</Text>
          {recentEntries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyCardText}>No splits logged yet</Text>
            </View>
          ) : (
            <View>
              {recentEntries.map((entry, idx) => (
                <View key={entry.id}>
                  <RecentEntryRow
                    entry={entry}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      router.push(`/friend/${friend.id}/history`);
                    }}
                  />
                  {idx < recentEntries.length - 1 ? <Divider /> : null}
                </View>
              ))}
            </View>
          )}
        </View>

        {sharedGroups.length > 0 ? (
          <View style={styles.sectionBlock}>
            <Text style={styles.sectionLabel}>SHARED GROUPS</Text>
            <View>
              {sharedGroups.map((group, idx) => {
                const friendShare =
                  group.memberBalances.find((m) => m.memberId === friend.id)
                    ?.balance ?? 0;
                const pos = friendShare > 0;
                const neg = friendShare < 0;
                return (
                  <View key={group.id}>
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        router.push(`/group/${group.id}`);
                      }}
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
                          size={16}
                          color={PlutoTheme.colors.textSecondary}
                          strokeWidth={1.75}
                        />
                      </View>
                    </Pressable>
                    {idx < sharedGroups.length - 1 ? <Divider /> : null}
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        <DetailHistoryLinkRow
          count={friend.entries.length}
          onPress={() => router.push(`/friend/${friend.id}/history`)}
        />
      </ScrollView>

      <DetailBottomActions
        onAddSplit={openAddSplit}
        showSettle={!isSettled}
        settleLabel={isOwedToYou ? 'Mark as received' : 'Settle balance'}
        onSettle={openSettle}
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
    </ScreenContainer>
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
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    gap: PlutoTheme.spacing.lg,
  },
  headerBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  friendTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.screenTitle.fontSize,
    lineHeight: PlutoTheme.typography.screenTitle.lineHeight,
    letterSpacing: PlutoTheme.typography.screenTitle.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  lastActivity: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
    letterSpacing: 0.4,
  },
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  heroMetaText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  heroMetaDot: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    marginHorizontal: 6,
  },
  heroMetaAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  sectionBlock: {
    gap: 4,
  },
  sectionLabel: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
    marginBottom: 4,
  },
  emptyCard: {
    paddingVertical: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PlutoTheme.colors.hairline,
  },
  emptyCardText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  entryRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  entryLeft: {
    flex: 1,
    gap: 2,
  },
  entryTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  entryMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  entryAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  sharedGroupRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  sharedGroupLeft: {
    flex: 1,
    gap: 2,
  },
  sharedGroupName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  sharedGroupMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
});
