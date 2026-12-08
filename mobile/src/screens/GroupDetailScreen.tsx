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
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AddEntityModal } from '@/components/lending/AddEntityModal';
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
import { useLending } from '@/hooks/useLending';
import { PlutoTheme } from '@/theme/tokens';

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

  if (!group) {
    return (
      <ScreenContainer>
        <DetailTopBar backLabel="Back" />
        <View style={styles.notFoundBox}>
          <Text style={styles.notFoundText}>Group not found</Text>
        </View>
      </ScreenContainer>
    );
  }

  const avatarLetters = [
    'Y',
    ...group.memberBalances
      .slice(0, 3)
      .map((m) => m.name.slice(0, 1).toUpperCase()),
  ];

  const isPositive = group.balance > 0;

  return (
    <ScreenContainer>
      <DetailTopBar
        backLabel="Back to Ledger"
        moreLabel="Group options"
        onMorePress={() => setMoreSheetOpen(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 112 + Math.max(insets.bottom, 12) },
        ]}
      >
        {/* Header Block */}
        <View style={styles.headerBlock}>
          <View style={styles.titleCol}>
            <Text style={styles.groupTitle} numberOfLines={2}>
              {group.name}
            </Text>
            <Text style={styles.memberCount}>
              {group.memberCount} members
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setMembersSheetOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel="Manage group members"
            style={({ pressed }) => [
              styles.avatarStack,
              pressed && styles.pressed,
            ]}
          >
            {avatarLetters.map((letter, idx) => (
              <View
                key={`${letter}-${idx}`}
                style={[styles.stackAvatar, idx > 0 && styles.stackOverlap]}
              >
                <Text style={styles.stackAvatarText}>{letter}</Text>
              </View>
            ))}
          </Pressable>
        </View>

        <DetailBalanceCard
          eyebrow="Your balance in this group"
          balance={group.balance}
          glowId="groupGlow"
          meta={
            <View style={styles.totalSpentRow}>
              <Text style={styles.totalSpentText}>Total spent </Text>
              <AmountText
                amount={group.totalSpent}
                style={styles.totalSpentAmount}
              />
            </View>
          }
        />

        {/* Member Balances */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>BALANCES</Text>
          {group.memberBalances.length === 0 ? (
            <View style={styles.emptyBalances}>
              <Text style={styles.emptyBalancesText}>
                Add members or splits to track balances.
              </Text>
            </View>
          ) : (
            group.memberBalances.map((member) => {
              const mPos = member.balance > 0;
              const mNeg = member.balance < 0;
              const mColor = mPos
                ? PlutoTheme.colors.green
                : mNeg
                  ? PlutoTheme.colors.red
                  : PlutoTheme.colors.textSecondary;

              return (
                <View key={member.memberId}>
                  <View style={styles.memberRow}>
                    <View style={styles.memberLeft}>
                      <View style={styles.memberAvatar}>
                        <Text style={styles.memberAvatarText}>
                          {member.name.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View style={styles.memberMeta}>
                        <Text style={styles.memberName} numberOfLines={1}>
                          {member.name}
                        </Text>
                        <Text style={styles.memberStatus}>
                          {mPos ? 'Owes you' : mNeg ? 'You owe' : 'Settled'}
                        </Text>
                      </View>
                    </View>

                    {member.balance === 0 ? (
                      <Text style={styles.settledValue}>₹0</Text>
                    ) : (
                      <AmountText
                        amount={member.balance}
                        showSign={mPos}
                        style={[styles.memberBalance, { color: mColor }]}
                      />
                    )}
                  </View>
                  <Divider />
                </View>
              );
            })
          )}
        </View>

        <DetailHistoryLinkRow
          count={group.expenses.length}
          onPress={() => router.push(`/group/${group.id}/history`)}
        />
      </ScrollView>

      <DetailBottomActions
        onAddSplit={() => router.push(`/split?kind=group&groupId=${group.id}`)}
        showSettle={group.balance !== 0}
        settleLabel={isPositive ? 'Mark as received' : 'Settle balance'}
        onSettle={() => {
          setSplitMode('Settle up');
          setSplitAmount(Math.abs(group.balance));
          setSplitOpen(true);
        }}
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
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
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  groupTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: PlutoTheme.typography.screenTitle.fontSize,
    lineHeight: PlutoTheme.typography.screenTitle.lineHeight,
    letterSpacing: PlutoTheme.typography.screenTitle.letterSpacing,
    color: PlutoTheme.colors.textPrimary,
  },
  memberCount: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  stackAvatar: {
    width: 32,
    height: 32,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#1C1C1E',
    borderWidth: 2,
    borderColor: PlutoTheme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackOverlap: {
    marginLeft: -8,
  },
  stackAvatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.textPrimary,
  },
  totalSpentRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  totalSpentText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  totalSpentAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  section: {
    gap: 4,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  emptyBalances: {
    paddingVertical: 16,
  },
  emptyBalancesText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  memberRow: {
    minHeight: 68,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  memberLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  memberMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  memberName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  memberStatus: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  memberBalance: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
  },
  settledValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textSecondary,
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
