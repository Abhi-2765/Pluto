import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Check,
  ChevronLeft,
  CreditCard,
  Landmark,
  Pencil,
  Plus,
  Search,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ErrorBanner,
  parseAmountNumber,
  sanitizeAmountText,
} from '@/components/add/AddFormPrimitives';
import {
  CompactGlossyFooter,
  type DropdownItem,
  GlossDarkBox,
  GlossyDropdown,
  VerticalDateRoller,
} from '@/components/add/GlossyAddPrimitives';
import { CategoryModal } from '@/components/transactions/CategoryModal';
import {
  CategoryIcon,
  getCategoryAccentColor,
} from '@/components/ui/CategoryIcon';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { useAccounts } from '@/hooks/useAccounts';
import { useCreditCards } from '@/hooks/useCreditCards';
import { useLending } from '@/hooks/useLending';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { CategoryItem } from '@/types/finance';
import { loadDeviceContacts, type PickedContact } from '@/utils/contacts';
import { getTodayDate } from '@/utils/ledger';

const SPLIT_ACCENT = '#C084FC';
const SPLIT_CTA_TEXT = PlutoTheme.colors.textOnGreen;

type PaymentMethod = 'UPI' | 'Debit card' | 'Credit card' | 'Cash';
const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'UPI',
  'Debit card',
  'Credit card',
  'Cash',
];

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

const ContactRow = memo(function ContactRow({
  contact,
  selected,
  onToggle,
}: {
  contact: PickedContact;
  selected: boolean;
  onToggle: (contact: PickedContact) => void;
}) {
  return (
    <Pressable
      onPress={() => onToggle(contact)}
      style={({ pressed }) => [styles.personRow, pressed && styles.pressed]}
    >
      <View style={styles.personLeft}>
        <View style={styles.personAvatar}>
          <Text style={styles.personAvatarText}>
            {contact.name.slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={styles.personNameWrap}>
          <Text style={styles.rowTitle} numberOfLines={1}>
            {contact.name}
          </Text>
          {contact.phone ? (
            <Text style={styles.rowSub} numberOfLines={1}>
              {contact.phone}
            </Text>
          ) : null}
        </View>
      </View>
      <View
        style={[
          styles.checkbox,
          selected && {
            backgroundColor: SPLIT_ACCENT,
            borderColor: SPLIT_ACCENT,
          },
        ]}
      >
        {selected ? (
          <Check size={13} color={SPLIT_CTA_TEXT} strokeWidth={2.8} />
        ) : null}
      </View>
    </Pressable>
  );
});

export function AddSplitScreen() {
  const params = useLocalSearchParams<{
    friendId?: string;
    groupId?: string;
  }>();

  const { friends, groups, addFriend, addGroup, submitGroupSplit } =
    useLending();
  const { accounts, categories, setCategories } = useAccounts();
  const { cards, addCardSpend } = useCreditCards();

  // Multi-step: 'group' (pick existing group or create one from friends) -> 'details'
  const [step, setStep] = useState<'group' | 'details'>(() =>
    params.groupId ? 'details' : 'group'
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    params.groupId ?? ''
  );

  // Step 1: Group name + existing member circles + device contacts list
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>(() =>
    params.friendId ? [params.friendId] : []
  );
  const [selectedContacts, setSelectedContacts] = useState<PickedContact[]>([]);
  const [deviceContacts, setDeviceContacts] = useState<PickedContact[]>([]);
  const [contactsGranted, setContactsGranted] = useState<boolean | null>(null);
  const [newGroupName, setNewGroupName] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const deferredContactSearch = useDeferredValue(contactSearch);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);

  useEffect(() => {
    let mounted = true;
    void loadDeviceContacts(true).then(({ granted, contacts }) => {
      if (!mounted) return;
      setContactsGranted(granted);
      setDeviceContacts(contacts);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const { friendByContactId, friendByPhone } = useMemo(() => {
    const byId = new Map<string, string>();
    const byPhone = new Map<string, string>();
    for (const f of friends) {
      if (f.contactId) byId.set(f.contactId, f.id);
      const norm = f.phone?.replace(/\D/g, '') ?? '';
      if (norm.length >= 7) byPhone.set(norm, f.id);
    }
    return { friendByContactId: byId, friendByPhone: byPhone };
  }, [friends]);

  const selectedFriendSet = useMemo(
    () => new Set(selectedFriendIds),
    [selectedFriendIds]
  );

  const selectedContactSet = useMemo(
    () => new Set(selectedContacts.map((c) => c.contactId)),
    [selectedContacts]
  );

  const filteredContacts = useMemo(() => {
    const q = deferredContactSearch.trim().toLowerCase();
    if (!q) return deviceContacts;
    return deviceContacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.phone?.toLowerCase().includes(q) ?? false)
    );
  }, [deviceContacts, deferredContactSearch]);

  // Step 2: Expense & split details
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'Expense'),
    [categories]
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(
    () => expenseCategories[0] ?? categories[0] ?? null
  );
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState<Date>(() => getTodayDate());
  const [paidBy, setPaidBy] = useState<string>('you');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [accountId, setAccountId] = useState<string | null>(
    () => accounts.find((a) => a.isPrimary)?.id ?? accounts[0]?.id ?? null
  );
  const [cardId, setCardId] = useState<string | null>(
    () => cards[0]?.id ?? null
  );
  const [excludedMemberIds, setExcludedMemberIds] = useState<string[]>([]);
  const [step2Error, setStep2Error] = useState<string | null>(null);

  const activeGroup = useMemo(
    () => groups.find((g) => g.id === selectedGroupId) ?? null,
    [groups, selectedGroupId]
  );

  const activeCategory =
    selectedCategory ?? expenseCategories[0] ?? categories[0] ?? null;
  const catColor = activeCategory
    ? (activeCategory.color ?? getCategoryAccentColor(activeCategory.type))
    : SPLIT_ACCENT;

  const groupMembers = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.memberBalances.map((m) => ({
      id: m.memberId,
      name: m.name,
    }));
  }, [activeGroup]);

  const paidByOptions = useMemo<DropdownItem<string>[]>(() => {
    return [
      { value: 'you', label: 'You' },
      ...groupMembers.map((m) => ({ value: m.id, label: m.name })),
    ];
  }, [groupMembers]);

  const methodOptions = useMemo<DropdownItem<PaymentMethod>[]>(
    () => PAYMENT_METHODS.map((m) => ({ value: m, label: m })),
    []
  );

  const accountOptions = useMemo<DropdownItem<string>[]>(
    () =>
      accounts.map((a) => ({
        value: a.id,
        label: a.name,
        sublabel: formatINR(a.balance),
      })),
    [accounts]
  );

  const cardOptions = useMemo<DropdownItem<string>[]>(
    () =>
      cards.map((c) => ({
        value: c.id,
        label: c.name,
        sublabel: `Due ${formatINR(c.outstanding)}`,
      })),
    [cards]
  );

  const allPeople = useMemo(
    () => [{ id: 'you', name: 'You' }, ...groupMembers],
    [groupMembers]
  );

  const involvedIds = useMemo(
    () =>
      allPeople
        .map((p) => p.id)
        .filter((id) => !excludedMemberIds.includes(id)),
    [allPeople, excludedMemberIds]
  );

  const totalAmount = parseAmountNumber(amountText);
  const sharesById = useMemo(
    () => computeEqualShares(totalAmount, involvedIds),
    [totalAmount, involvedIds]
  );

  const handleClose = () => {
    void Haptics.selectionAsync();
    router.back();
  };

  const toggleFriend = useCallback((friendId: string) => {
    void Haptics.selectionAsync();
    setStep1Error(null);
    setSelectedFriendIds((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  }, []);

  const toggleContact = useCallback(
    (contact: PickedContact) => {
      void Haptics.selectionAsync();
      setStep1Error(null);
      const normPhone = contact.phone?.replace(/\D/g, '') ?? '';
      const matchedFriendId =
        friendByContactId.get(contact.contactId) ??
        (normPhone.length >= 7 ? friendByPhone.get(normPhone) : undefined);

      if (matchedFriendId) {
        toggleFriend(matchedFriendId);
        return;
      }
      setSelectedContacts((prev) =>
        prev.some((c) => c.contactId === contact.contactId)
          ? prev.filter((c) => c.contactId !== contact.contactId)
          : [...prev, contact]
      );
    },
    [friendByContactId, friendByPhone, toggleFriend]
  );

  const renderContactItem = useCallback(
    ({ item }: { item: PickedContact }) => {
      const normPhone = item.phone?.replace(/\D/g, '') ?? '';
      const matchedFriendId =
        friendByContactId.get(item.contactId) ??
        (normPhone.length >= 7 ? friendByPhone.get(normPhone) : undefined);
      const selected = matchedFriendId
        ? selectedFriendSet.has(matchedFriendId)
        : selectedContactSet.has(item.contactId);
      return (
        <ContactRow
          contact={item}
          selected={selected}
          onToggle={toggleContact}
        />
      );
    },
    [
      friendByContactId,
      friendByPhone,
      selectedFriendSet,
      selectedContactSet,
      toggleContact,
    ]
  );

  const handleRequestContacts = async () => {
    const { granted, contacts } = await loadDeviceContacts(true);
    setContactsGranted(granted);
    setDeviceContacts(contacts);
  };

  const totalSelectedCount = selectedFriendIds.length + selectedContacts.length;

  const handleCreateGroupAndContinue = async () => {
    if (totalSelectedCount === 0) {
      setStep1Error('Select at least one person to split with.');
      return;
    }

    setCreatingGroup(true);
    try {
      const resolvedIds = [...selectedFriendIds];
      const resolvedNames: string[] = friends
        .filter((f) => selectedFriendIds.includes(f.id))
        .map((f) => f.name);

      for (const c of selectedContacts) {
        const created = await addFriend(c.name, {
          contactId: c.contactId,
          phone: c.phone,
        });
        if (!resolvedIds.includes(created.id)) {
          resolvedIds.push(created.id);
          resolvedNames.push(created.name);
        }
      }

      const defaultName =
        resolvedNames.length === 1
          ? `You & ${resolvedNames[0]}`
          : resolvedNames.map((n) => n.split(' ')[0]).join(', ');
      const finalName = newGroupName.trim() || defaultName;

      const created = await addGroup(
        finalName,
        resolvedIds.length + 1,
        resolvedIds
      );
      setSelectedGroupId(created.id);
      setPaidBy('you');
      setExcludedMemberIds([]);
      setStep2Error(null);
      setStep('details');
      void Haptics.selectionAsync();
    } finally {
      setCreatingGroup(false);
    }
  };

  const toggleInvolvedPerson = (id: string) => {
    void Haptics.selectionAsync();
    setStep2Error(null);
    setExcludedMemberIds((prev) => {
      const currentlyExcluded = prev.includes(id);
      if (currentlyExcluded) {
        return prev.filter((x) => x !== id);
      }
      if (involvedIds.length <= 1) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSubmitSplit = () => {
    if (!activeGroup) {
      setStep2Error('Select a group first.');
      return;
    }
    if (totalAmount <= 0) {
      setStep2Error('Enter an amount greater than ₹0.');
      return;
    }
    if (involvedIds.length === 0) {
      setStep2Error('Select at least one person in the split.');
      return;
    }

    const youPaid = paidBy === 'you';
    const useCard = youPaid && paymentMethod === 'Credit card';
    if (youPaid) {
      if (useCard && !cardId) {
        setStep2Error('Select a credit card or switch payment method.');
        return;
      }
      if (!useCard && paymentMethod !== 'Cash' && !accountId) {
        setStep2Error('Select a bank account.');
        return;
      }
    }

    const cleanNote = note.trim() || undefined;
    const title =
      cleanNote?.split('\n')[0] || activeCategory?.name || 'Group Expense';

    const yourShare = sharesById['you'] ?? 0;
    const memberShares = groupMembers.map((m) => ({
      memberId: m.id,
      name: m.name,
      amount: sharesById[m.id] ?? 0,
    }));

    if (useCard && cardId) {
      addCardSpend(cardId, totalAmount);
    }

    submitGroupSplit({
      groupId: activeGroup.id,
      totalAmount,
      title,
      dateLabel: formatCalendarDate(date),
      paidBy,
      yourShare,
      memberShares,
      accountId:
        youPaid && !useCard && paymentMethod !== 'Cash'
          ? (accountId ?? undefined)
          : undefined,
      paymentMode: youPaid ? paymentMethod : undefined,
      note: cleanNote,
      category: activeCategory ?? undefined,
    });

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const isCreditCardMethod = paymentMethod === 'Credit card';

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {step === 'details' && !params.groupId ? (
            <Pressable
              onPress={() => setStep('group')}
              accessibilityRole="button"
              accessibilityLabel="Back to group selection"
              style={({ pressed }) => [
                styles.backBtn,
                pressed && styles.pressed,
              ]}
            >
              <ChevronLeft size={20} color="#F2F2F2" strokeWidth={2} />
            </Pressable>
          ) : null}
          <Text style={styles.headerTitle} numberOfLines={1}>
            {step === 'group' ? 'New split' : 'Add split'}
          </Text>
        </View>
        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close add split"
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        >
          <X size={20} color="#F2F2F2" strokeWidth={2} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {step === 'group' ? (
          <View style={styles.flex}>
            <FlatList
              style={styles.flex}
              data={contactsGranted === false ? [] : filteredContacts}
              keyExtractor={(item) => item.contactId}
              renderItem={renderContactItem}
              getItemLayout={(_, index) => ({
                length: 52,
                offset: 52 * index,
                index,
              })}
              initialNumToRender={18}
              maxToRenderPerBatch={18}
              windowSize={7}
              removeClippedSubviews
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              ListHeaderComponent={
                <View>
                  <View style={styles.errorWrap}>
                    <ErrorBanner message={step1Error} />
                  </View>

                  {/* 1. Group Name at top */}
                  <View style={styles.sectionBlock}>
                    <View style={styles.inputRow}>
                      <View style={styles.inputRowLeft}>
                        <Users size={18} color="#8A8A8F" strokeWidth={1.75} />
                        <TextInput
                          value={newGroupName}
                          onChangeText={(t) => {
                            setNewGroupName(t);
                            if (step1Error) setStep1Error(null);
                          }}
                          placeholder="Group name (optional for 2 people)"
                          placeholderTextColor="#6B6B70"
                          maxLength={32}
                          selectionColor={SPLIT_ACCENT}
                          style={styles.textInput}
                        />
                      </View>
                    </View>
                  </View>

                  {/* 2. Horizontal scroll of circles for existing people */}
                  {friends.length > 0 ? (
                    <View style={styles.sectionBlock}>
                      <Text style={styles.sectionLabel}>EXISTING PEOPLE</Text>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.circleScroll}
                      >
                        {friends.map((friend) => {
                          const selected = selectedFriendSet.has(friend.id);
                          return (
                            <Pressable
                              key={friend.id}
                              onPress={() => toggleFriend(friend.id)}
                              style={({ pressed }) => [
                                styles.circleItem,
                                pressed && styles.pressed,
                              ]}
                            >
                              <View
                                style={[
                                  styles.circleAvatar,
                                  selected && styles.circleAvatarSelected,
                                ]}
                              >
                                <Text style={styles.circleAvatarText}>
                                  {friend.name.slice(0, 1).toUpperCase()}
                                </Text>
                                {selected ? (
                                  <View style={styles.circleCheckBadge}>
                                    <Check
                                      size={10}
                                      color={SPLIT_CTA_TEXT}
                                      strokeWidth={3}
                                    />
                                  </View>
                                ) : null}
                              </View>
                              <Text
                                style={[
                                  styles.circleName,
                                  selected && styles.circleNameSelected,
                                ]}
                                numberOfLines={1}
                              >
                                {friend.name.split(' ')[0]}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>
                  ) : null}

                  {/* 3. Contacts search bar */}
                  <View style={styles.contactsHeaderBlock}>
                    <Text style={styles.sectionLabel}>CONTACTS</Text>

                    <View style={styles.searchBar}>
                      <Search size={16} color="#8A8A8F" strokeWidth={1.8} />
                      <TextInput
                        value={contactSearch}
                        onChangeText={setContactSearch}
                        placeholder="Search contacts..."
                        placeholderTextColor="#6B6B70"
                        selectionColor={SPLIT_ACCENT}
                        style={styles.searchInput}
                      />
                      {contactSearch ? (
                        <Pressable
                          onPress={() => setContactSearch('')}
                          hitSlop={8}
                        >
                          <X size={15} color="#8A8A8F" strokeWidth={1.8} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>
              }
              ListEmptyComponent={
                contactsGranted === false ? (
                  <Pressable
                    onPress={handleRequestContacts}
                    style={({ pressed }) => [
                      styles.permissionBanner,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.permissionText}>
                      Allow contacts access to pick friends
                    </Text>
                  </Pressable>
                ) : contactsGranted ? (
                  <Text style={styles.emptyText}>
                    {contactSearch.trim()
                      ? 'No matching contacts.'
                      : 'No contacts found on this device.'}
                  </Text>
                ) : undefined
              }
            />

            <CompactGlossyFooter
              label={
                creatingGroup
                  ? 'Creating...'
                  : totalSelectedCount > 0
                    ? `Continue (${totalSelectedCount + 1} people)`
                    : 'Continue'
              }
              onPress={handleCreateGroupAndContinue}
              accentColor={SPLIT_ACCENT}
              textColor={SPLIT_CTA_TEXT}
              disabled={creatingGroup}
            />
          </View>
        ) : (
          <View style={styles.flex}>
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Selected Group Pill */}
              {activeGroup ? (
                <View style={styles.groupStrip}>
                  <View style={styles.groupStripLeft}>
                    <Users size={15} color={SPLIT_ACCENT} strokeWidth={2} />
                    <Text style={styles.groupStripName} numberOfLines={1}>
                      {activeGroup.name}
                    </Text>
                    <Text style={styles.groupStripMeta}>
                      · {allPeople.length} people
                    </Text>
                  </View>
                  {!params.groupId ? (
                    <Pressable
                      onPress={() => setStep('group')}
                      style={({ pressed }) => [pressed && styles.pressed]}
                    >
                      <Text style={styles.changeGroupText}>Change</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* Hero Amount Row: Category Square + Large ₹ Input */}
              <View style={styles.amountRow}>
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setCategoryModalOpen(true);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    activeCategory
                      ? `Category: ${activeCategory.name}. Tap to change.`
                      : 'Pick category'
                  }
                  style={({ pressed }) => [pressed && styles.pressed]}
                >
                  <GlossDarkBox borderRadius={20} style={styles.catSquareBtn}>
                    {activeCategory ? (
                      <CategoryIcon
                        categoryId={activeCategory.id}
                        name={activeCategory.icon}
                        emoji={activeCategory.emoji}
                        size={34}
                        color={catColor}
                      />
                    ) : (
                      <Plus size={28} color={SPLIT_ACCENT} strokeWidth={1.8} />
                    )}
                  </GlossDarkBox>
                </Pressable>

                <View style={styles.amountInputWrap}>
                  <TextInput
                    value={amountText ? `₹${amountText}` : ''}
                    onChangeText={(t) => {
                      setAmountText(sanitizeAmountText(t));
                      if (step2Error) setStep2Error(null);
                    }}
                    placeholder="₹0"
                    placeholderTextColor="#6B6B70"
                    keyboardType="decimal-pad"
                    accessibilityLabel="Split amount"
                    selectionColor={SPLIT_ACCENT}
                    style={styles.amountInput}
                  />
                </View>
              </View>

              {/* Note right below amount */}
              <View style={styles.noteRow}>
                <Pencil size={17} color="#8A8A8F" strokeWidth={1.75} />
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add note to describe expense"
                  placeholderTextColor="#6B6B70"
                  maxLength={120}
                  selectionColor={SPLIT_ACCENT}
                  style={styles.noteInput}
                />
              </View>

              <View style={styles.errorWrap}>
                <ErrorBanner message={step2Error} />
              </View>

              {/* Date Row */}
              <View style={styles.dateSection}>
                <Text style={styles.sectionLabel}>DATE</Text>
                <VerticalDateRoller
                  value={date}
                  onChange={setDate}
                  accentColor={SPLIT_ACCENT}
                />
              </View>

              {/* Paid By Dropdown */}
              <View style={styles.inputRows}>
                <GlossyDropdown
                  title="Paid By"
                  rowLabel="Paid by"
                  options={paidByOptions}
                  value={paidBy}
                  onChange={(val) => {
                    setPaidBy(val);
                    if (step2Error) setStep2Error(null);
                  }}
                  accentColor={SPLIT_ACCENT}
                  variant="row"
                  icon={<UserCheck size={18} color="#8A8A8F" strokeWidth={1.75} />}
                />
              </View>

              {/* If paid by me: Payment Method + Account / Card */}
              {paidBy === 'you' ? (
                <View style={styles.paidViaWrap}>
                  <Text style={styles.sectionLabel}>PAID VIA</Text>
                  <View style={styles.dropdownPairRow}>
                  <GlossyDropdown
                    title="Payment Method"
                    options={methodOptions}
                    value={paymentMethod}
                    onChange={(m) => {
                      setPaymentMethod(m);
                      if (step2Error) setStep2Error(null);
                    }}
                    accentColor={SPLIT_ACCENT}
                    variant="pill"
                    icon={<Zap size={16} color="#F2F2F2" strokeWidth={1.75} />}
                  />
                  <GlossyDropdown
                    title={isCreditCardMethod ? 'Credit Card' : 'Bank Account'}
                    options={isCreditCardMethod ? cardOptions : accountOptions}
                    value={isCreditCardMethod ? cardId : accountId}
                    placeholder={
                      isCreditCardMethod ? 'Select Card' : 'Select Account'
                    }
                    onChange={(id) => {
                      if (isCreditCardMethod) setCardId(id);
                      else setAccountId(id);
                      if (step2Error) setStep2Error(null);
                    }}
                    accentColor={SPLIT_ACCENT}
                    variant="pill"
                    addNewLabel={
                      isCreditCardMethod
                        ? 'Add credit card'
                        : 'Add bank account'
                    }
                    onAddNew={() =>
                      router.push(
                        (isCreditCardMethod
                          ? '/add?type=credit-card'
                          : '/add?type=account') as Href
                      )
                    }
                    icon={
                      isCreditCardMethod ? (
                        <CreditCard
                          size={16}
                          color={SPLIT_ACCENT}
                          strokeWidth={1.75}
                        />
                      ) : (
                        <Landmark
                          size={16}
                          color="#F2F2F2"
                          strokeWidth={1.75}
                        />
                      )
                    }
                  />
                  </View>
                </View>
              ) : null}

              {/* Clean Equal Split People List */}
              <View style={styles.splitPeopleSection}>
                <View style={styles.splitPeopleHeader}>
                  <Text style={styles.sectionLabel}>SPLIT EQUALLY BETWEEN</Text>
                  <Text style={styles.splitCountHint}>
                    {involvedIds.length} of {allPeople.length}
                  </Text>
                </View>

                {allPeople.map((person) => {
                  const included = involvedIds.includes(person.id);
                  const share = included ? sharesById[person.id] ?? 0 : 0;
                  return (
                    <Pressable
                      key={person.id}
                      onPress={() => toggleInvolvedPerson(person.id)}
                      style={({ pressed }) => [
                        styles.personRow,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.personLeft}>
                        <View
                          style={[
                            styles.checkbox,
                            included && {
                              backgroundColor: SPLIT_ACCENT,
                              borderColor: SPLIT_ACCENT,
                            },
                          ]}
                        >
                          {included ? (
                            <Check
                              size={13}
                              color={SPLIT_CTA_TEXT}
                              strokeWidth={2.8}
                            />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.rowTitle,
                            !included && styles.rowTitleMuted,
                          ]}
                        >
                          {person.name}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.shareAmount,
                          !included && styles.rowTitleMuted,
                        ]}
                      >
                        {included ? formatINR(share) : '—'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <CompactGlossyFooter
              label="Record Split"
              onPress={handleSubmitSplit}
              accentColor={SPLIT_ACCENT}
              textColor={SPLIT_CTA_TEXT}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      <CategoryModal
        visible={categoryModalOpen}
        txType="Expense"
        categories={categories}
        selectedId={activeCategory?.id}
        onChangeCategories={setCategories}
        onSelect={(cat) => {
          setSelectedCategory(cat);
          setCategoryModalOpen(false);
          setStep2Error(null);
        }}
        onClose={() => setCategoryModalOpen(false)}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#161618',
    borderWidth: 1,
    borderColor: '#26262A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: '#F2F2F2',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#161618',
    borderWidth: 1,
    borderColor: '#26262A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 6,
    paddingBottom: 24,
  },
  errorWrap: {
    paddingHorizontal: 20,
  },
  sectionBlock: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  contactsHeaderBlock: {
    paddingHorizontal: 20,
    marginBottom: 6,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: '#8E8E93',
    marginBottom: 10,
  },
  cardList: {
    gap: 8,
  },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#232327',
  },
  groupRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  smallBadge: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupRowText: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  rowTitleMuted: {
    color: '#6B6B70',
  },
  rowSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
  },
  inputRow: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
    marginBottom: 14,
  },
  inputRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  textInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
  },
  circleScroll: {
    paddingVertical: 4,
    gap: 14,
  },
  circleItem: {
    width: 60,
    alignItems: 'center',
    gap: 6,
  },
  circleAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#161618',
    borderWidth: 1.5,
    borderColor: '#2A2A2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleAvatarSelected: {
    borderColor: SPLIT_ACCENT,
    backgroundColor: 'rgba(192, 132, 252, 0.14)',
  },
  circleAvatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 17,
    color: '#F2F2F2',
  },
  circleCheckBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: SPLIT_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0A0A0B',
  },
  circleName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
    textAlign: 'center',
  },
  circleNameSelected: {
    color: '#F2F2F2',
    fontFamily: PlutoTheme.typography.fontFamily.medium,
  },
  permissionBanner: {
    marginHorizontal: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#2A2A2E',
    alignItems: 'center',
    marginTop: 8,
  },
  permissionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: SPLIT_ACCENT,
  },
  personNameWrap: {
    gap: 1,
  },
  friendList: {
    marginTop: 4,
  },
  personRow: {
    marginHorizontal: 20,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  personLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#3A3A40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    color: '#F2F2F2',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: '#8E8E93',
    paddingVertical: 12,
  },
  groupStrip: {
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#232327',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  groupStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  groupStripName: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    color: '#F2F2F2',
  },
  groupStripMeta: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
  },
  changeGroupText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    color: SPLIT_ACCENT,
  },
  amountRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 14,
  },
  catSquareBtn: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountInputWrap: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amountInput: {
    width: '100%',
    textAlign: 'right',
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  noteRow: {
    marginHorizontal: 20,
    marginBottom: 16,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  noteInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
  },
  dateSection: {
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  inputRows: {
    marginBottom: 16,
  },
  paidViaWrap: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  dropdownPairRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  chipSegmentRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  chipSegment: {
    flex: 1,
    height: 44,
    borderRadius: 9999,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#26262A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  chipSegmentActive: {
    backgroundColor: SPLIT_ACCENT,
    borderColor: SPLIT_ACCENT,
  },
  chipSegmentText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    color: '#A1A1AA',
  },
  chipSegmentTextActive: {
    color: SPLIT_CTA_TEXT,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  newChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 9999,
    backgroundColor: '#161618',
    borderWidth: 1,
    borderColor: '#26262A',
  },
  newChipBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 12,
    color: SPLIT_ACCENT,
  },
  newGroupCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#121214',
    borderWidth: 1,
    borderColor: '#232327',
    marginBottom: 16,
  },
  helperLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: '#8E8E93',
    marginBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#232327',
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: '#F2F2F2',
  },
  personAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1A1A1E',
    borderWidth: 1,
    borderColor: '#2A2A30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  personAvatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    color: '#E4E4E7',
  },
  peopleChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  personChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9999,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#26262A',
  },
  personChipActive: {
    backgroundColor: SPLIT_ACCENT,
    borderColor: SPLIT_ACCENT,
  },
  personChipText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: '#E4E4E7',
  },
  personChipTextActive: {
    color: SPLIT_CTA_TEXT,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
  },
  splitPeopleSection: {
    paddingHorizontal: 20,
  },
  splitPeopleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  splitCountHint: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 10,
  },
  pressed: {
    opacity: 0.72,
  },
});
