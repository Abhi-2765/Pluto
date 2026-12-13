import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ChevronRight,
  Paperclip,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompactGlossyFooter } from '@/components/ui/GlossyPrimitives';
import { AddEntityModal } from '@/components/lending/AddEntityModal';
import { GroupMembersModal } from '@/components/lending/GroupMembersModal';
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
import { AmountText } from '@/components/finance/AmountText';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { useLending } from '@/hooks/useLending';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { GroupExpense, GroupMemberShare } from '@/types/finance';
import { pickContactFriend } from '@/utils/contacts';

const SPLIT_ACCENT = '#C084FC';
const SPLIT_CTA_TEXT = PlutoTheme.colors.textOnGreen;

export function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    friends,
    groups,
    addFriend,
    renameGroup,
    toggleGroupMember,
    deleteGroup,
    submitSplit,
  } = useLending();

  const group = useMemo(
    () => groups.find((g) => g.id === id),
    [groups, id]
  );

  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [membersSheetOpen, setMembersSheetOpen] = useState(false);
  const [memberSearch, setMemberSearch] = useState('');
  const deferredMemberSearch = useDeferredValue(memberSearch);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [newFriendOpen, setNewFriendOpen] = useState(false);

  const [splitOpen, setSplitOpen] = useState(false);
  const [splitMode, setSplitMode] =
    useState<SplitActionMode>('Lent (They owe)');
  const [splitAmount, setSplitAmount] = useState<number | undefined>(undefined);

  const filteredFriends = useMemo(() => {
    const q = deferredMemberSearch.trim().toLowerCase();
    return !q
      ? friends
      : friends.filter((f) => f.name.toLowerCase().includes(q));
  }, [friends, deferredMemberSearch]);

  const allMembers = useMemo(() => {
    if (!group) return [];
    const byId = new Map<string, GroupMemberShare>();
    for (const m of group.memberBalances) {
      byId.set(m.memberId, m);
    }
    for (const memberId of group.memberIds) {
      if (!byId.has(memberId)) {
        const friend = friends.find((f) => f.id === memberId);
        byId.set(memberId, {
          memberId,
          name: friend?.name ?? 'Member',
          balance: 0,
        });
      }
    }
    return Array.from(byId.values());
  }, [group, friends]);

  const groupedExpenses = useMemo(() => {
    if (!group) return [];
    const map = new Map<string, GroupExpense[]>();
    for (const exp of group.expenses) {
      const key = exp.fullDate || exp.dateShort || exp.monthLabel;
      const list = map.get(key) ?? [];
      list.push(exp);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([dateLabel, items]) => ({
      dateLabel,
      items,
    }));
  }, [group]);

  if (!group) {
    return (
      <SafeAreaView edges={['top']} style={styles.root}>
        <DetailTopBar title="Group" backLabel="Back" />
        <View style={styles.notFoundBox}>
          <EmptyState
            iconName="users-round"
            color={PlutoTheme.colors.textSecondary}
            title="Group not found"
            subtitle="It may have been deleted."
            actionLabel="Back to Ledger"
            onAction={() => router.back()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const isPositive = group.balance > 0;

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <DetailTopBar
        title={group.name}
        backLabel="Back to Ledger"
        moreLabel="Group options"
        onMorePress={() => setMoreSheetOpen(true)}
      />

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <DetailHeroRow
          icon={<Users size={32} color={SPLIT_ACCENT} strokeWidth={1.8} />}
          balance={group.balance}
          subtitle={
            isPositive
              ? 'You are owed'
              : group.balance < 0
                ? 'You owe'
                : 'Settled'
          }
        />

        {group.balance !== 0 ? (
          <DetailSettleButton
            label={isPositive ? 'Mark as received' : 'Settle balance'}
            amount={Math.abs(group.balance)}
            isPositive={isPositive}
            onPress={() => {
              setSplitMode('Settle up');
              setSplitAmount(Math.abs(group.balance));
              setSplitOpen(true);
            }}
          />
        ) : null}

        {/* Member Balances */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>BALANCES</Text>
          <View style={styles.rowsWrap}>
            <View style={styles.memberRow}>
              <View style={styles.memberMeta}>
                <Text style={styles.memberName} numberOfLines={1}>
                  You
                </Text>
                <Text style={styles.memberStatus}>
                  {group.balance > 0
                    ? 'You are owed'
                    : group.balance < 0
                      ? 'You owe'
                      : 'Settled'}
                </Text>
              </View>

              <View style={styles.memberRight}>
                {group.balance === 0 ? (
                  <Text style={styles.settledValue}>₹0</Text>
                ) : (
                  <AmountText
                    amount={group.balance}
                    showSign={group.balance > 0}
                    style={[
                      styles.memberBalance,
                      {
                        color:
                          group.balance > 0
                            ? PlutoTheme.colors.green
                            : PlutoTheme.colors.red,
                      },
                    ]}
                  />
                )}
              </View>
            </View>

            {allMembers.map((member) => {
              const mPos = member.balance > 0;
              const mNeg = member.balance < 0;
              const mColor = mPos
                ? PlutoTheme.colors.green
                : mNeg
                  ? PlutoTheme.colors.red
                  : PlutoTheme.colors.textSecondary;

              return (
                <Pressable
                  key={member.memberId}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    router.push(`/friend/${member.memberId}`);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${member.name}`}
                  style={({ pressed }) => [
                    styles.memberRow,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={styles.memberMeta}>
                    <Text style={styles.memberName} numberOfLines={1}>
                      {member.name}
                    </Text>
                    <Text style={styles.memberStatus}>
                      {mPos ? 'Owes you' : mNeg ? 'You owe' : 'Settled'}
                    </Text>
                  </View>

                  <View style={styles.memberRight}>
                    {member.balance === 0 ? (
                      <Text style={styles.settledValue}>₹0</Text>
                    ) : (
                      <AmountText
                        amount={member.balance}
                        showSign={mPos}
                        style={[styles.memberBalance, { color: mColor }]}
                      />
                    )}
                    <ChevronRight size={17} color="#6B6B70" strokeWidth={1.8} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* History by Date */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>HISTORY</Text>
          {groupedExpenses.length === 0 ? (
            <View style={styles.emptyPad}>
              <EmptyState
                iconName="receipt"
                title="No splits yet"
                subtitle="Splits logged in this group will appear here."
              />
            </View>
          ) : (
            groupedExpenses.map((dateGroup) => (
              <View key={dateGroup.dateLabel} style={styles.dateGroup}>
                <Text style={styles.dateLabel}>{dateGroup.dateLabel}</Text>
                <View style={styles.rowsWrap}>
                  {dateGroup.items.map((exp) => {
                    const expPos = exp.yourImpact > 0;
                    const isMuted =
                      !exp.involved || exp.title.startsWith('Repayment');
                    const amountColor = !exp.involved
                      ? PlutoTheme.colors.textSecondary
                      : isMuted
                        ? PlutoTheme.colors.textSecondary
                        : expPos
                          ? PlutoTheme.colors.green
                          : PlutoTheme.colors.red;

                    return (
                      <Pressable
                        key={exp.id}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          router.push(`/group/${group.id}/history`);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${exp.title}`}
                        style={({ pressed }) => [
                          styles.memberRow,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View style={styles.memberMeta}>
                          <View style={styles.historyTitleRow}>
                            <Text
                              style={[
                                styles.memberName,
                                isMuted && styles.historyTitleMuted,
                              ]}
                              numberOfLines={1}
                            >
                              {exp.title}
                            </Text>
                            {exp.attachment ? (
                              <Paperclip
                                size={13}
                                color={PlutoTheme.colors.textSecondary}
                                strokeWidth={1.75}
                              />
                            ) : null}
                          </View>
                          <Text style={styles.memberStatus} numberOfLines={1}>
                            {exp.paidBy} paid · {formatINR(exp.totalPaid)}
                          </Text>
                        </View>

                        <View style={styles.memberRight}>
                          {!exp.involved ? (
                            <Text style={styles.settledValue}>Not involved</Text>
                          ) : (
                            <AmountText
                              amount={exp.yourImpact}
                              showSign={expPos}
                              style={[styles.memberBalance, { color: amountColor }]}
                            />
                          )}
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
            ))
          )}
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label="Add split"
        onPress={() => router.push(`/split?kind=group&groupId=${group.id}`)}
        accentColor={SPLIT_ACCENT}
        textColor={SPLIT_CTA_TEXT}
      />

      <DetailOptionsSheet
        visible={moreSheetOpen}
        onClose={() => setMoreSheetOpen(false)}
        options={[
          {
            label: 'Edit group',
            icon: (
              <Pencil
                size={20}
                color={PlutoTheme.colors.textPrimary}
                strokeWidth={1.75}
              />
            ),
            onPress: () => {
              setMoreSheetOpen(false);
              setEditName(group.name);
              setEditError('');
              setEditGroupOpen(true);
            },
          },
          {
            label: 'Manage members',
            icon: (
              <Users
                size={20}
                color={PlutoTheme.colors.textPrimary}
                strokeWidth={1.75}
              />
            ),
            onPress: () => {
              setMoreSheetOpen(false);
              setMemberSearch('');
              setMembersSheetOpen(true);
            },
          },
          {
            label: 'Delete group',
            icon: (
              <Trash2
                size={20}
                color={PlutoTheme.colors.red}
                strokeWidth={1.75}
              />
            ),
            destructive: true,
            onPress: () => {
              setMoreSheetOpen(false);
              setConfirmDeleteOpen(true);
            },
          },
        ]}
      />

      <GroupMembersModal
        visible={membersSheetOpen}
        memberSearch={memberSearch}
        onChangeMemberSearch={setMemberSearch}
        filteredFriends={filteredFriends}
        memberIds={group.memberIds}
        onToggleMember={(friendId) => toggleGroupMember(group.id, friendId)}
        onOpenNewFriend={() => {
          setMembersSheetOpen(false);
          setNewFriendOpen(true);
        }}
        onPickFromContacts={() => {
          void pickContactFriend().then((picked) => {
            if (!picked) return;
            void addFriend(picked.name, {
              contactId: picked.contactId,
              phone: picked.phone,
            }).then((created) => {
              if (!group.memberIds.includes(created.id)) {
                toggleGroupMember(group.id, created.id);
              }
            });
          });
        }}
        onClose={() => setMembersSheetOpen(false)}
      />

      {/* Edit Group Name Sheet */}
      <RuledSheet
        visible={editGroupOpen}
        title="Edit group"
        onClose={() => setEditGroupOpen(false)}
      >
        <RuledInputRow
          label="Name"
          value={editName}
          onChangeText={(t) => {
            setEditName(t);
            if (editError) setEditError('');
          }}
          placeholder="Group name"
        />
        <RuledErrorText message={editError} />
        <SheetSaveButton
          label="Save changes"
          onPress={() => {
            if (!editName.trim()) {
              setEditError('Enter a group name');
              return;
            }
            renameGroup(group.id, editName);
            setEditGroupOpen(false);
          }}
        />
      </RuledSheet>

      <AddEntityModal
        visible={newFriendOpen}
        initialType="Friend"
        onClose={() => setNewFriendOpen(false)}
        onAddFriend={(name) => {
          void addFriend(name).then((created) => {
            toggleGroupMember(group.id, created.id);
          });
        }}
        onAddGroup={() => {}}
      />

      <SplitModal
        visible={splitOpen}
        friends={friends}
        groups={groups}
        initialTargetKind="Group"
        initialTargetId={group.id}
        initialMode={splitMode}
        initialAmount={splitAmount}
        onClose={() => setSplitOpen(false)}
        onSubmit={submitSplit}
      />

      <ConfirmModal
        visible={confirmDeleteOpen}
        title="Delete group?"
        message={`Remove "${group.name}" and its split history from your ledger?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          deleteGroup(group.id);
          router.back();
        }}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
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
  notFoundBox: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 28,
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
  },
  section: {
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
  memberRow: {
    minHeight: 60,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  memberMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  memberName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  memberStatus: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: '#8E8E93',
  },
  memberRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  memberBalance: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  settledValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#8E8E93',
  },
  dateGroup: {
    marginTop: 8,
  },
  dateLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
    color: '#8E8E93',
    paddingHorizontal: 20,
    marginBottom: 6,
  },
  historyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  historyTitleMuted: {
    color: '#8E8E93',
  },
  pressed: {
    opacity: 0.72,
  },
});
