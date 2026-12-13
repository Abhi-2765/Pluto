import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  BookUser,
  Check,
  ChevronRight,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompactGlossyFooter } from '@/components/add/GlossyAddPrimitives';
import { AddEntityModal } from '@/components/lending/AddEntityModal';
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
  const insets = useSafeAreaInsets();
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

      {/* Manage Members Glass Sheet */}
      <Modal
        visible={membersSheetOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setMembersSheetOpen(false)}
      >
        <View style={styles.sheetOverlay}>
          <Pressable
            style={styles.sheetBackdrop}
            onPress={() => setMembersSheetOpen(false)}
          />
          <View
            style={[
              styles.membersSheet,
              { paddingBottom: Math.max(insets.bottom, 20) },
            ]}
          >
            <View style={styles.grabber} />
            <View style={styles.membersHeader}>
              <Text style={styles.membersTitle}>Manage members</Text>
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  setMembersSheetOpen(false);
                }}
                hitSlop={8}
              >
                <Text style={styles.doneLink}>Done</Text>
              </Pressable>
            </View>
            <Divider />

            <View style={styles.searchRow}>
              <Search
                size={16}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <TextInput
                value={memberSearch}
                onChangeText={setMemberSearch}
                placeholder="Search friends"
                placeholderTextColor={PlutoTheme.colors.textSecondary}
                style={styles.memberSearchInput}
              />
            </View>
            <Divider />

            <ScrollView style={styles.membersList}>
              <View>
                <View style={styles.memberCheckRow}>
                  <View style={styles.memberCheckLeft}>
                    <View style={styles.smallAvatar}>
                      <Text style={styles.smallAvatarText}>Y</Text>
                    </View>
                    <Text style={styles.memberCheckName}>You</Text>
                  </View>

                  <View
                    style={[
                      styles.checkbox,
                      styles.checkboxChecked,
                      styles.checkboxLocked,
                    ]}
                  >
                    <Check
                      size={12}
                      color={PlutoTheme.colors.textPrimary}
                      strokeWidth={2.5}
                    />
                  </View>
                </View>
                <Divider />
              </View>
              {filteredFriends.map((friend) => {
                const checked = group.memberIds.includes(friend.id);
                return (
                  <View key={friend.id}>
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        toggleGroupMember(group.id, friend.id);
                      }}
                      style={({ pressed }) => [
                        styles.memberCheckRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.memberCheckLeft}>
                        <View style={styles.smallAvatar}>
                          <Text style={styles.smallAvatarText}>
                            {friend.name.slice(0, 1).toUpperCase()}
                          </Text>
                        </View>
                        <Text style={styles.memberCheckName}>
                          {friend.name}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.checkbox,
                          checked && styles.checkboxChecked,
                        ]}
                      >
                        {checked ? (
                          <Check
                            size={12}
                            color={PlutoTheme.colors.textPrimary}
                            strokeWidth={2.5}
                          />
                        ) : null}
                      </View>
                    </Pressable>
                    <Divider />
                  </View>
                );
              })}
            </ScrollView>

            <View style={styles.membersFooterLinks}>
              <Pressable
                onPress={() => {
                  setMembersSheetOpen(false);
                  setNewFriendOpen(true);
                }}
                style={styles.newFriendLink}
              >
                <Plus size={16} color="#4D82FF" strokeWidth={2} />
                <Text style={styles.newFriendText}>New friend</Text>
              </Pressable>

              <Pressable
                onPress={() => {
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
                style={styles.newFriendLink}
              >
                <BookUser size={16} color="#C084FC" strokeWidth={2} />
                <Text style={[styles.newFriendText, { color: '#C084FC' }]}>
                  Pick from contacts
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    marginBottom: 12,
  },
  membersSheet: {
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderTopLeftRadius: PlutoTheme.radii.nav,
    borderTopRightRadius: PlutoTheme.radii.nav,
    borderTopWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 12,
    maxHeight: '78%',
  },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  membersTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    color: PlutoTheme.colors.textPrimary,
  },
  doneLink: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: '#4D82FF',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  memberSearchInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 0,
  },
  membersList: {
    maxHeight: 260,
  },
  memberCheckRow: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memberCheckLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  smallAvatar: {
    width: 36,
    height: 36,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallAvatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  memberCheckName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  checkboxLocked: {
    opacity: 0.55,
  },
  membersFooterLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  newFriendLink: {
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  newFriendText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: '#4D82FF',
  },
  pressed: {
    opacity: 0.72,
  },
});
