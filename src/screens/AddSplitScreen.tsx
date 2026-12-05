import React, {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  ChevronDown,
  FileText,
  Paperclip,
  Plus,
  Search,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { CategoryModal } from '@/components/transactions/CategoryModal';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import { makeInitials } from '@/data/mockLending';
import { useAccounts } from '@/hooks/useAccounts';
import { useLending } from '@/hooks/useLending';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { CategoryItem } from '@/types/finance';

const MIDDLE_BUTTON_GRADIENT: readonly [string, string, string] = [
  '#A5B4FC',
  '#6366F1',
  '#4338CA',
];

const DATE_PRESETS = [
  { label: 'Today, 04 Dec', value: '04 Dec 2026' },
  { label: 'Yesterday, 03 Dec', value: '03 Dec 2026' },
  { label: '02 Dec 2026', value: '02 Dec 2026' },
  { label: '01 Dec 2026', value: '01 Dec 2026' },
  { label: '30 Nov 2026', value: '30 Nov 2026' },
] as const;

type SplitMethod = 'equally' | 'custom';

interface ParticipantRow {
  id: string;
  name: string;
  initial: string;
  locked?: boolean;
}

function roundAmount(value: number): number {
  return Math.round(value * 100) / 100;
}

function sanitizeDecimalInput(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) return cleaned;
  const whole = cleaned.slice(0, dotIdx);
  const frac = cleaned.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2);
  return `${whole}.${frac}`;
}

function computeEqualShares(
  total: number,
  selectedIds: string[]
): Record<string, number> {
  const result: Record<string, number> = {};
  if (selectedIds.length === 0 || total <= 0) {
    for (const id of selectedIds) result[id] = 0;
    return result;
  }
  const totalPaise = Math.round(total * 100);
  const base = Math.floor(totalPaise / selectedIds.length);
  const rem = totalPaise - base * selectedIds.length;
  selectedIds.forEach((id, index) => {
    result[id] = (base + (index < rem ? 1 : 0)) / 100;
  });
  return result;
}

export function AddSplitScreen() {
  const params = useLocalSearchParams<{
    kind?: string;
    friendId?: string;
    groupId?: string;
  }>();
  const insets = useSafeAreaInsets();
  const {
    friends,
    groups,
    addFriend,
    addGroup,
    submitIndividualSplit,
    submitGroupSplit,
  } = useLending();
  const { accounts, categories, setCategories } = useAccounts();

  const splitKind: 'individual' | 'group' =
    params.kind === 'group' || Boolean(params.groupId) ? 'group' : 'individual';

  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [datePresetIndex, setDatePresetIndex] = useState(0);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>('equally');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  // Paid by state: 'you' or participant id (friendId or memberId)
  const [payerMode, setPayerMode] = useState<'you' | 'other'>('you');
  const [otherPayerId, setOtherPayerId] = useState<string | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null
  );

  // Selected group when splitKind === 'group'
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    params.groupId || groups[0]?.id || ''
  );

  // Selected participant IDs (excluding 'you', which is always locked in)
  const [selectedParticipantIds, setSelectedParticipantIds] = useState<
    string[]
  >(() => {
    if (splitKind === 'group') {
      const grp =
        groups.find((g) => g.id === (params.groupId || groups[0]?.id)) ??
        groups[0];
      return grp ? grp.memberBalances.map((m) => m.memberId) : [];
    }
    if (params.friendId) return [params.friendId];
    return friends.slice(0, 1).map((f) => f.id);
  });

  // Custom share amounts keyed by participant id ('you' or friendId/memberId)
  const [customShares, setCustomShares] = useState<Record<string, string>>({});

  // Attachments (UI chips)
  const [attachments, setAttachments] = useState<
    { id: string; label: string }[]
  >([]);

  // Sheets
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [payerSheetOpen, setPayerSheetOpen] = useState(false);
  const [payerMemberSheetOpen, setPayerMemberSheetOpen] = useState(false);
  const [groupSheetOpen, setGroupSheetOpen] = useState(false);
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [splitCategory, setSplitCategory] = useState<CategoryItem | null>(null);
  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [newFriendOpen, setNewFriendOpen] = useState(false);
  const [newFriendName, setNewFriendName] = useState('');
  const [newFriendError, setNewFriendError] = useState<string | null>(null);

  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMembers, setNewGroupMembers] = useState('3');
  const [newGroupError, setNewGroupError] = useState<string | null>(null);

  const activeGroup = useMemo(
    () =>
      groups.find((g) => g.id === selectedGroupId) ?? groups[0] ?? null,
    [groups, selectedGroupId]
  );

  // Sync selected members when switching groups
  useEffect(() => {
    if (splitKind === 'group' && activeGroup) {
      setSelectedParticipantIds(
        activeGroup.memberBalances.map((m) => m.memberId)
      );
      setOtherPayerId(activeGroup.memberBalances[0]?.memberId ?? null);
    }
  }, [splitKind, activeGroup]);

  const participants: ParticipantRow[] = useMemo(() => {
    const base: ParticipantRow[] = [{ id: 'you', name: 'You', initial: 'Y', locked: true }];
    if (splitKind === 'group' && activeGroup) {
      for (const m of activeGroup.memberBalances) {
        base.push({
          id: m.memberId,
          name: m.name,
          initial: makeInitials(m.name).slice(0, 1),
        });
      }
      return base;
    }
    for (const f of friends) {
      base.push({
        id: f.id,
        name: f.name,
        initial: makeInitials(f.name).slice(0, 1),
      });
    }
    return base;
  }, [splitKind, activeGroup, friends]);

  const visibleParticipants = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) => p.locked || p.name.toLowerCase().includes(q)
    );
  }, [participants, deferredSearchQuery]);

  const allSelectedIds = useMemo(
    () => ['you', ...selectedParticipantIds],
    [selectedParticipantIds]
  );

  // Keep otherPayerId valid whenever selectedParticipantIds changes
  useEffect(() => {
    if (selectedParticipantIds.length === 0) {
      setOtherPayerId(null);
      return;
    }
    if (!otherPayerId || !selectedParticipantIds.includes(otherPayerId)) {
      setOtherPayerId(selectedParticipantIds[0]);
    }
  }, [selectedParticipantIds, otherPayerId]);

  const totalAmount = useMemo(() => {
    const cleaned = amountInput.replace(/[^0-9.]/g, '');
    const num = Number.parseFloat(cleaned);
    return Number.isFinite(num) ? roundAmount(num) : 0;
  }, [amountInput]);

  const equalShareMap = useMemo(
    () => computeEqualShares(totalAmount, allSelectedIds),
    [totalAmount, allSelectedIds]
  );

  const shareByParticipant = useMemo(() => {
    if (splitMethod === 'equally') return equalShareMap;
    const map: Record<string, number> = {};
    for (const id of allSelectedIds) {
      const parsed = Number.parseFloat(
        (customShares[id] ?? '').replace(/[^0-9.]/g, '')
      );
      map[id] = Number.isFinite(parsed) ? roundAmount(parsed) : 0;
    }
    return map;
  }, [splitMethod, equalShareMap, allSelectedIds, customShares]);

  const customAllocatedSum = useMemo(
    () =>
      allSelectedIds.reduce(
        (sum, id) => sum + (shareByParticipant[id] ?? 0),
        0
      ),
    [allSelectedIds, shareByParticipant]
  );

  const customDiff = roundAmount(totalAmount - customAllocatedSum);
  const hasOtherParticipant = selectedParticipantIds.length > 0;
  const canSave =
    totalAmount > 0 &&
    hasOtherParticipant &&
    (splitKind === 'individual' || Boolean(activeGroup)) &&
    (splitMethod === 'equally' || customDiff === 0);

  const isSingleFriendMode =
    splitKind === 'individual' && payerMode === 'other';

  const resolvedOtherPayer = useMemo(() => {
    if (!otherPayerId) return null;
    return participants.find((p) => p.id === otherPayerId) ?? null;
  }, [participants, otherPayerId]);

  const handleSelectPayerMode = (nextMode: 'you' | 'other') => {
    void Haptics.selectionAsync();
    setPayerMode(nextMode);
    setPayerSheetOpen(false);
    if (nextMode === 'other' && splitKind === 'individual') {
      setSelectedParticipantIds((prev) => {
        if (prev.length > 0) return [prev[0]];
        return friends[0] ? [friends[0].id] : [];
      });
    }
  };

  const toggleParticipant = (id: string) => {
    void Haptics.selectionAsync();
    if (isSingleFriendMode) {
      setSelectedParticipantIds([id]);
      return;
    }
    setSelectedParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMethodChange = (nextMethod: SplitMethod) => {
    if (nextMethod === splitMethod) return;
    void Haptics.selectionAsync();
    if (nextMethod === 'custom') {
      const seeded: Record<string, string> = {};
      for (const id of allSelectedIds) {
        seeded[id] = String(equalShareMap[id] ?? 0);
      }
      setCustomShares(seeded);
    }
    setSplitMethod(nextMethod);
  };

  const handleEditShare = (id: string, text: string) => {
    const cleaned = sanitizeDecimalInput(text);
    if (splitMethod !== 'custom') {
      const seeded: Record<string, string> = {};
      for (const pid of allSelectedIds) {
        seeded[pid] = pid === id ? cleaned : String(equalShareMap[pid] ?? 0);
      }
      setCustomShares(seeded);
      setSplitMethod('custom');
    } else {
      setCustomShares((prev) => ({ ...prev, [id]: cleaned }));
    }
  };

  const handleCreateFriend = async () => {
    const trimmed = newFriendName.trim();
    if (!trimmed) {
      setNewFriendError('Enter friend name');
      return;
    }
    const created = await addFriend(trimmed);
    setSelectedParticipantIds((prev) =>
      isSingleFriendMode ? [created.id] : [created.id, ...prev]
    );
    setNewFriendName('');
    setNewFriendError(null);
    setNewFriendOpen(false);
  };

  const handleCreateGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) {
      setNewGroupError('Enter group name');
      return;
    }
    const count = Math.max(2, Number.parseInt(newGroupMembers, 10) || 2);
    const created = await addGroup(trimmed, count);
    setSelectedGroupId(created.id);
    setNewGroupName('');
    setNewGroupMembers('3');
    setNewGroupError(null);
    setNewGroupOpen(false);
    setGroupSheetOpen(false);
  };

  const handleSave = () => {
    if (!canSave) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    const title = noteInput.trim() || 'Expense split';
    const dateValue = DATE_PRESETS[datePresetIndex].value;
    const paidBy =
      payerMode === 'you' ? 'you' : otherPayerId ?? selectedParticipantIds[0];
    const yourShare = shareByParticipant['you'] ?? 0;

    if (splitKind === 'group' && activeGroup) {
      submitGroupSplit({
        groupId: activeGroup.id,
        totalAmount: roundAmount(totalAmount),
        title,
        dateLabel: dateValue,
        paidBy,
        yourShare,
        memberShares: selectedParticipantIds.map((memberId) => {
          const member = activeGroup.memberBalances.find(
            (m) => m.memberId === memberId
          );
          return {
            memberId,
            name: member?.name ?? 'Member',
            amount: shareByParticipant[memberId] ?? 0,
          };
        }),
        accountId: payerMode === 'you' ? selectedAccountId ?? undefined : undefined,
        note: noteInput.trim() || undefined,
        category: splitCategory ?? undefined,
      });
    } else {
      submitIndividualSplit({
        totalAmount: roundAmount(totalAmount),
        title,
        dateLabel: dateValue,
        paidBy,
        yourShare,
        friendShares: selectedParticipantIds.map((friendId) => ({
          friendId,
          amount: shareByParticipant[friendId] ?? 0,
        })),
        accountId: payerMode === 'you' ? selectedAccountId ?? undefined : undefined,
        note: noteInput.trim() || undefined,
        category: splitCategory ?? undefined,
      });
    }

    router.back();
  };

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) ?? null,
    [accounts, selectedAccountId]
  );

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.closeBtn}
            accessibilityLabel="Close Add split"
          >
            <X
              size={20}
              color={PlutoTheme.colors.textPrimary}
              strokeWidth={1.75}
            />
          </Pressable>
          <Text style={styles.headerTitle}>
            {splitKind === 'group' ? 'Add group split' : 'Add split'}
          </Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: 112 + insets.bottom },
          ]}
        >
          {/* Section 1: Hero Amount + Note (matches transaction input style) */}
          <View style={styles.heroSection}>
            <View style={styles.heroAmountRow}>
              <TextInput
                value={amountInput}
                onChangeText={(text) =>
                  setAmountInput(sanitizeDecimalInput(text))
                }
                placeholder="0"
                placeholderTextColor="rgba(255, 255, 255, 0.22)"
                keyboardType="decimal-pad"
                autoFocus
                style={styles.heroAmountInput}
                accessibilityLabel="Total split amount"
              />
              <Text style={styles.heroCurrency}>INR</Text>
            </View>

            <TextInput
              value={noteInput}
              onChangeText={setNoteInput}
              placeholder="What was this for?"
              placeholderTextColor={PlutoTheme.colors.textSecondary}
              style={styles.noteInput}
              returnKeyType="done"
              accessibilityLabel="Split description"
            />
          </View>

          {/* Section 2: Date & Who Paid */}
          <View style={styles.detailsSection}>
            {splitKind === 'group' ? (
              <Pressable
                onPress={() => setGroupSheetOpen(true)}
                style={({ pressed }) => [
                  styles.detailRow,
                  styles.detailRowBorderBottom,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.detailLabel}>GROUP</Text>
                <View style={styles.detailRight}>
                  <Text style={styles.detailValue}>
                    {activeGroup ? activeGroup.name : 'Select group'}
                  </Text>
                  <ChevronDown
                    size={16}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                </View>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => setCategoryModalOpen(true)}
              style={({ pressed }) => [
                styles.detailRow,
                styles.detailRowBorderBottom,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.detailLabel}>CATEGORY</Text>
              <View style={styles.detailRight}>
                <Text style={styles.detailValue}>
                  {splitCategory
                    ? `${splitCategory.emoji}  ${splitCategory.name}`
                    : '🤝  Split Bill'}
                </Text>
                <ChevronDown
                  size={16}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
              </View>
            </Pressable>

            <Pressable
              onPress={() => setDateSheetOpen(true)}
              style={({ pressed }) => [
                styles.detailRow,
                styles.detailRowBorderBottom,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.detailLabel}>DATE</Text>
              <Text style={styles.detailValue}>
                {DATE_PRESETS[datePresetIndex].label}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPayerSheetOpen(true)}
              style={({ pressed }) => [
                styles.detailRow,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.detailLabel}>PAID BY</Text>
              <View style={styles.detailRight}>
                <Text style={styles.detailValue}>
                  {payerMode === 'you'
                    ? 'Me (They owe me)'
                    : 'Not me (I owe)'}
                </Text>
                <ChevronDown
                  size={16}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
              </View>
            </Pressable>

            {splitKind === 'group' && payerMode === 'other' ? (
              <Pressable
                onPress={() => setPayerMemberSheetOpen(true)}
                style={({ pressed }) => [
                  styles.detailRow,
                  styles.detailRowBorderTop,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.detailLabel}>WHO PAID</Text>
                <View style={styles.detailRight}>
                  <Text style={styles.detailValue}>
                    {resolvedOtherPayer?.name ?? 'Select member'}
                  </Text>
                  <ChevronDown
                    size={16}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                </View>
              </Pressable>
            ) : null}

            {payerMode === 'you' ? (
              <Pressable
                onPress={() => setAccountSheetOpen(true)}
                style={({ pressed }) => [
                  styles.detailRow,
                  styles.detailRowBorderTop,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.detailLabel}>ACCOUNT</Text>
                <View style={styles.detailRight}>
                  <Text style={styles.detailValueMuted}>
                    {selectedAccount ? selectedAccount.name : 'Optional · None'}
                  </Text>
                  <ChevronDown
                    size={16}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                </View>
              </Pressable>
            ) : null}
          </View>

          {/* Section 3: Split with (Frosted Glass Card) */}
          <GlassCard
            style={styles.splitCard}
            contentStyle={styles.splitCardContent}
          >
            <View style={styles.splitCardHeader}>
              <View style={styles.splitHeaderLeft}>
                <Text style={styles.detailLabel}>SPLIT WITH</Text>
                <Text style={styles.selectedCountText}>
                  {isSingleFriendMode
                    ? '1 friend only'
                    : `${allSelectedIds.length} selected`}
                </Text>
              </View>

              <View style={styles.methodTabs}>
                <Pressable
                  onPress={() => handleMethodChange('equally')}
                  style={[
                    styles.methodTab,
                    splitMethod === 'equally' && styles.methodTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.methodTabText,
                      splitMethod === 'equally' && styles.methodTabTextActive,
                    ]}
                  >
                    Equally
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handleMethodChange('custom')}
                  style={[
                    styles.methodTab,
                    splitMethod === 'custom' && styles.methodTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.methodTabText,
                      splitMethod === 'custom' && styles.methodTabTextActive,
                    ]}
                  >
                    Custom
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Search field */}
            <View style={styles.searchRow}>
              <Search
                size={15}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={
                  splitKind === 'group' ? 'Search members' : 'Search friends'
                }
                placeholderTextColor={PlutoTheme.colors.textSecondary}
                style={styles.searchInput}
              />
            </View>

            {/* Participants Checklist */}
            <View>
              {visibleParticipants.map((person, idx) => {
                const isSelected =
                  Boolean(person.locked) ||
                  selectedParticipantIds.includes(person.id);
                const displayAmount =
                  splitMethod === 'custom'
                    ? customShares[person.id] ?? ''
                    : String(equalShareMap[person.id] ?? 0);

                return (
                  <View key={person.id}>
                    <View style={styles.participantRow}>
                      <Pressable
                        onPress={() => {
                          if (!person.locked) toggleParticipant(person.id);
                        }}
                        disabled={person.locked}
                        style={styles.participantLeft}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            isSingleFriendMode &&
                              !person.locked &&
                              styles.radioCircle,
                            isSelected && styles.checkboxChecked,
                            person.locked && styles.checkboxLocked,
                          ]}
                        >
                          {isSelected ? (
                            <>
                              <Svg
                                width={20}
                                height={20}
                                style={StyleSheet.absoluteFill}
                              >
                                <Defs>
                                  <LinearGradient
                                    id="checkGrad"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                  >
                                    <Stop
                                      offset="0%"
                                      stopColor={MIDDLE_BUTTON_GRADIENT[0]}
                                    />
                                    <Stop
                                      offset="55%"
                                      stopColor={MIDDLE_BUTTON_GRADIENT[1]}
                                    />
                                    <Stop
                                      offset="100%"
                                      stopColor={MIDDLE_BUTTON_GRADIENT[2]}
                                    />
                                  </LinearGradient>
                                </Defs>
                                <Rect
                                  width={20}
                                  height={20}
                                  rx={
                                    isSingleFriendMode && !person.locked ? 10 : 5
                                  }
                                  fill="url(#checkGrad)"
                                />
                              </Svg>
                              <Check
                                size={12}
                                color="#FFFFFF"
                                strokeWidth={3}
                              />
                            </>
                          ) : null}
                        </View>

                        <View style={styles.avatar}>
                          <Text style={styles.avatarText}>{person.initial}</Text>
                        </View>

                        <Text style={styles.participantName} numberOfLines={1}>
                          {person.name}
                        </Text>
                      </Pressable>

                      {isSelected ? (
                        <View style={styles.shareInputWrap}>
                          <Text style={styles.shareRupee}>₹</Text>
                          <TextInput
                            value={displayAmount}
                            onChangeText={(txt) =>
                              handleEditShare(person.id, txt)
                            }
                            keyboardType="decimal-pad"
                            selectTextOnFocus
                            style={styles.shareInput}
                            accessibilityLabel={`${person.name} share amount`}
                          />
                        </View>
                      ) : null}
                    </View>
                    {idx < visibleParticipants.length - 1 ? <Divider /> : null}
                  </View>
                );
              })}
            </View>

            {/* Custom split live status */}
            {splitMethod === 'custom' ? (
              <View style={styles.customStatusRow}>
                <Text style={styles.customStatusLabel}>Status</Text>
                <Text
                  style={[
                    styles.customStatusValue,
                    {
                      color:
                        customDiff === 0 && totalAmount > 0
                          ? PlutoTheme.colors.green
                          : PlutoTheme.colors.gold,
                    },
                  ]}
                >
                  {customDiff === 0 && totalAmount > 0
                    ? 'Fully split'
                    : customDiff > 0
                      ? `Remaining ${formatINR(customDiff)}`
                      : `Over by ${formatINR(Math.abs(customDiff))}`}
                </Text>
              </View>
            ) : null}

            {/* + New friend / group link */}
            {splitKind === 'individual' ? (
              <View style={styles.newFriendFooter}>
                <Pressable
                  onPress={() => setNewFriendOpen(true)}
                  style={({ pressed }) => [
                    styles.newFriendBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Plus
                    size={16}
                    color={MIDDLE_BUTTON_GRADIENT[0]}
                    strokeWidth={2}
                  />
                  <Text style={styles.newFriendText}>New friend</Text>
                </Pressable>
              </View>
            ) : null}
          </GlassCard>

          {/* Section 5: Attachment row */}
          <View style={styles.attachmentSection}>
            <View style={styles.attachmentRow}>
              <Pressable
                onPress={() => setAttachSheetOpen(true)}
                style={({ pressed }) => [
                  styles.attachmentTrigger,
                  pressed && styles.pressed,
                ]}
              >
                <Paperclip
                  size={17}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
                <Text style={styles.attachmentText}>Add attachment</Text>
              </Pressable>

              <View style={styles.attachmentThumbs}>
                {attachments.map((att) => (
                  <View key={att.id} style={styles.thumbBox}>
                    <FileText
                      size={15}
                      color={PlutoTheme.colors.textSecondary}
                      strokeWidth={1.6}
                    />
                    <Pressable
                      onPress={() =>
                        setAttachments((prev) =>
                          prev.filter((item) => item.id !== att.id)
                        )
                      }
                      hitSlop={8}
                      style={styles.thumbRemove}
                      accessibilityLabel={`Remove ${att.label}`}
                    >
                      <X
                        size={10}
                        color={PlutoTheme.colors.textSecondary}
                        strokeWidth={2.2}
                      />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Pinned Bottom Glass Bar with Middle-Button Gradient CTA */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <BlurView
            intensity={PlutoTheme.glass.blurIntensity}
            tint={PlutoTheme.glass.tint}
            style={StyleSheet.absoluteFill}
          />
          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            style={({ pressed }) => [
              styles.saveBtn,
              !canSave && styles.saveBtnDisabled,
              pressed && canSave && styles.pressed,
            ]}
          >
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id="saveSplitGrad" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={MIDDLE_BUTTON_GRADIENT[0]} />
                  <Stop offset="55%" stopColor={MIDDLE_BUTTON_GRADIENT[1]} />
                  <Stop offset="100%" stopColor={MIDDLE_BUTTON_GRADIENT[2]} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" rx={12} fill="url(#saveSplitGrad)" />
            </Svg>
            <Text style={styles.saveBtnText}>Save split</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      {/* Paid By Dropdown Sheet */}
      <SimplePickerSheet
        visible={payerSheetOpen}
        title="PAID BY"
        onClose={() => setPayerSheetOpen(false)}
      >
        <Pressable
          onPress={() => handleSelectPayerMode('you')}
          style={styles.pickerOption}
        >
          <Text
            style={[
              styles.pickerOptionText,
              payerMode === 'you' && { color: MIDDLE_BUTTON_GRADIENT[0] },
            ]}
          >
            Me · They owe me (multiple allowed)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => handleSelectPayerMode('other')}
          style={styles.pickerOption}
        >
          <Text
            style={[
              styles.pickerOptionText,
              payerMode === 'other' && { color: MIDDLE_BUTTON_GRADIENT[0] },
            ]}
          >
            Not me · I owe (choose one friend)
          </Text>
        </Pressable>
      </SimplePickerSheet>

      {/* Group Payer Member Sheet */}
      <SimplePickerSheet
        visible={payerMemberSheetOpen}
        title="WHO PAID"
        onClose={() => setPayerMemberSheetOpen(false)}
      >
        {participants
          .filter((p) => !p.locked)
          .map((member) => (
            <Pressable
              key={member.id}
              onPress={() => {
                setOtherPayerId(member.id);
                setPayerMemberSheetOpen(false);
              }}
              style={styles.pickerOption}
            >
              <Text
                style={[
                  styles.pickerOptionText,
                  otherPayerId === member.id && {
                    color: MIDDLE_BUTTON_GRADIENT[0],
                  },
                ]}
              >
                {member.name}
              </Text>
            </Pressable>
          ))}
      </SimplePickerSheet>

      {/* Date Picker Sheet */}
      <SimplePickerSheet
        visible={dateSheetOpen}
        title="SELECT DATE"
        onClose={() => setDateSheetOpen(false)}
      >
        {DATE_PRESETS.map((item, idx) => (
          <Pressable
            key={item.value}
            onPress={() => {
              setDatePresetIndex(idx);
              setDateSheetOpen(false);
            }}
            style={styles.pickerOption}
          >
            <Text
              style={[
                styles.pickerOptionText,
                datePresetIndex === idx && { color: MIDDLE_BUTTON_GRADIENT[0] },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </SimplePickerSheet>

      {/* Group Picker Sheet */}
      <SimplePickerSheet
        visible={groupSheetOpen}
        title="SELECT GROUP"
        onClose={() => setGroupSheetOpen(false)}
      >
        {groups.map((grp) => (
          <Pressable
            key={grp.id}
            onPress={() => {
              setSelectedGroupId(grp.id);
              setGroupSheetOpen(false);
            }}
            style={styles.pickerOption}
          >
            <Text
              style={[
                styles.pickerOptionText,
                selectedGroupId === grp.id && {
                  color: MIDDLE_BUTTON_GRADIENT[0],
                },
              ]}
            >
              {grp.name} · {grp.memberCount} members
            </Text>
          </Pressable>
        ))}
        <Pressable
          onPress={() => {
            setGroupSheetOpen(false);
            setNewGroupOpen(true);
          }}
          style={styles.pickerOption}
        >
          <Text
            style={[
              styles.pickerOptionText,
              { color: MIDDLE_BUTTON_GRADIENT[0] },
            ]}
          >
            + New group
          </Text>
        </Pressable>
      </SimplePickerSheet>

      {/* Account Picker Sheet */}
      <SimplePickerSheet
        visible={accountSheetOpen}
        title="PAID FROM ACCOUNT"
        onClose={() => setAccountSheetOpen(false)}
      >
        <Pressable
          onPress={() => {
            setSelectedAccountId(null);
            setAccountSheetOpen(false);
          }}
          style={styles.pickerOption}
        >
          <Text
            style={[
              styles.pickerOptionText,
              !selectedAccountId && { color: MIDDLE_BUTTON_GRADIENT[0] },
            ]}
          >
            None (Ledger only)
          </Text>
        </Pressable>
        {accounts.map((acc) => (
          <Pressable
            key={acc.id}
            onPress={() => {
              setSelectedAccountId(acc.id);
              setAccountSheetOpen(false);
            }}
            style={styles.pickerOption}
          >
            <Text
              style={[
                styles.pickerOptionText,
                selectedAccountId === acc.id && {
                  color: MIDDLE_BUTTON_GRADIENT[0],
                },
              ]}
            >
              {acc.name} · {formatINR(acc.balance)}
            </Text>
          </Pressable>
        ))}
      </SimplePickerSheet>

      {/* Attachment Source Sheet */}
      <SimplePickerSheet
        visible={attachSheetOpen}
        title="ADD ATTACHMENT"
        onClose={() => setAttachSheetOpen(false)}
      >
        {(['Camera', 'Gallery', 'File'] as const).map((src) => (
          <Pressable
            key={src}
            onPress={() => {
              setAttachments((prev) => [
                ...prev,
                { id: `att-${Date.now()}`, label: `${src} receipt` },
              ]);
              setAttachSheetOpen(false);
            }}
            style={styles.pickerOption}
          >
            <Text style={styles.pickerOptionText}>{src}</Text>
          </Pressable>
        ))}
      </SimplePickerSheet>

      {/* New Friend Sheet */}
      <RuledSheet
        visible={newFriendOpen}
        title="New friend"
        onClose={() => setNewFriendOpen(false)}
      >
        <RuledInputRow
          label="Name"
          value={newFriendName}
          onChangeText={(txt) => {
            setNewFriendName(txt);
            setNewFriendError(null);
          }}
          placeholder="Friend's name"
        />
        {newFriendError ? <RuledErrorText message={newFriendError} /> : null}
        <SheetSaveButton label="Add friend" onPress={handleCreateFriend} />
      </RuledSheet>

      {/* New Group Sheet */}
      <RuledSheet
        visible={newGroupOpen}
        title="New group"
        onClose={() => setNewGroupOpen(false)}
      >
        <RuledInputRow
          label="Group name"
          value={newGroupName}
          onChangeText={(txt) => {
            setNewGroupName(txt);
            setNewGroupError(null);
          }}
          placeholder="e.g. Weekend Trip"
        />
        <RuledInputRow
          label="Members"
          value={newGroupMembers}
          onChangeText={setNewGroupMembers}
          keyboardType="number-pad"
          placeholder="3"
        />
        {newGroupError ? <RuledErrorText message={newGroupError} /> : null}
        <SheetSaveButton label="Create group" onPress={handleCreateGroup} />
      </RuledSheet>

      <CategoryModal
        visible={categoryModalOpen}
        txType="Expense"
        categories={categories}
        selectedId={splitCategory?.id}
        onSelect={(cat) => {
          setSplitCategory(cat);
          setCategoryModalOpen(false);
        }}
        onChangeCategories={setCategories}
        onClose={() => setCategoryModalOpen(false)}
      />
    </ScreenContainer>
  );
}

function SimplePickerSheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.scrim}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.pickerSheet,
                { paddingBottom: Math.max(insets.bottom, 20) },
              ]}
            >
              <BlurView
                intensity={PlutoTheme.glass.blurIntensity}
                tint={PlutoTheme.glass.tint}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>{title}</Text>
              <View>{children}</View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 14,
    paddingBottom: 10,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.2,
    color: PlutoTheme.colors.textPrimary,
  },
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    gap: 20,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    gap: 8,
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
  },
  heroAmountInput: {
    minWidth: 110,
    maxWidth: 240,
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 52,
    lineHeight: 58,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
    color: PlutoTheme.colors.textPrimary,
    textAlign: 'center',
    padding: 0,
  },
  heroCurrency: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textSecondary,
  },
  noteInput: {
    width: '100%',
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 16,
    lineHeight: 22,
    color: PlutoTheme.colors.textPrimary,
    textAlign: 'center',
    paddingVertical: 4,
  },
  detailsSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PlutoTheme.colors.hairline,
  },
  detailRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailRowBorderTop: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PlutoTheme.colors.hairline,
  },
  detailRowBorderBottom: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  detailLabel: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  detailRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailValue: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  detailValueMuted: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textSecondary,
  },
  splitCard: {
    borderWidth: 0,
  },
  splitCardContent: {
    gap: 12,
  },
  splitCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  splitHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectedCountText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  methodTabs: {
    flexDirection: 'row',
    gap: 12,
  },
  methodTab: {
    paddingBottom: 3,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  methodTabActive: {
    borderBottomColor: '#6366F1',
  },
  methodTabText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  methodTabTextActive: {
    color: PlutoTheme.colors.textPrimary,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  searchInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
    padding: 0,
  },
  participantRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
  },
  participantLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#2E2E32',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  radioCircle: {
    borderRadius: 10,
  },
  checkboxChecked: {
    borderWidth: 0,
  },
  checkboxLocked: {
    opacity: 0.78,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    color: PlutoTheme.colors.textPrimary,
  },
  participantName: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  shareInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  shareRupee: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textSecondary,
  },
  shareInput: {
    width: 78,
    backgroundColor: PlutoTheme.colors.canvas,
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    textAlign: 'right',
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    color: PlutoTheme.colors.textPrimary,
  },
  customStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  customStatusLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  customStatusValue: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  newFriendFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PlutoTheme.colors.hairline,
    paddingTop: 10,
  },
  newFriendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  newFriendText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: MIDDLE_BUTTON_GRADIENT[0],
  },
  attachmentSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PlutoTheme.colors.hairline,
    paddingVertical: 14,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  attachmentTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attachmentText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textSecondary,
  },
  attachmentThumbs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  thumbBox: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbRemove: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: PlutoTheme.colors.canvas,
    borderWidth: 1,
    borderColor: '#262629',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.glassFill,
    borderTopWidth: PlutoTheme.glass.borderWidth,
    borderTopColor: PlutoTheme.colors.glassBorder,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 14,
  },
  saveBtn: {
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.35,
  },
  saveBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.72,
  },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.glassDrawer,
    borderTopLeftRadius: PlutoTheme.radii.glass,
    borderTopRightRadius: PlutoTheme.radii.glass,
    borderTopWidth: PlutoTheme.glass.borderWidth,
    borderTopColor: PlutoTheme.colors.glassBorder,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginBottom: 12,
  },
  sheetTitle: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  pickerOption: {
    paddingVertical: 15,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PlutoTheme.colors.hairline,
  },
  pickerOptionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
  },
});
