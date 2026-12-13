import React, { memo, useCallback } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Search, Users, X } from 'lucide-react-native';

import { ErrorBanner } from '@/components/ui/FormPrimitives';
import { CompactGlossyFooter } from '@/components/ui/GlossyPrimitives';
import { PlutoTheme } from '@/theme/tokens';
import type { LedgerFriend } from '@/types/finance';
import type { PickedContact } from '@/utils/contacts';

const SPLIT_ACCENT = '#C084FC';
const SPLIT_CTA_TEXT = PlutoTheme.colors.textOnGreen;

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

interface SplitGroupPeopleStepProps {
  step1Error: string | null;
  newGroupName: string;
  onChangeGroupName: (text: string) => void;
  friends: LedgerFriend[];
  selectedFriendSet: Set<string>;
  onToggleFriend: (id: string) => void;
  contactsGranted: boolean | null;
  filteredContacts: PickedContact[];
  isContactSelected: (contact: PickedContact) => boolean;
  onToggleContact: (contact: PickedContact) => void;
  contactSearch: string;
  onChangeContactSearch: (text: string) => void;
  onRequestContacts: () => void;
  creatingGroup: boolean;
  totalSelectedCount: number;
  onContinue: () => void;
}

export function SplitGroupPeopleStep({
  step1Error,
  newGroupName,
  onChangeGroupName,
  friends,
  selectedFriendSet,
  onToggleFriend,
  contactsGranted,
  filteredContacts,
  isContactSelected,
  onToggleContact,
  contactSearch,
  onChangeContactSearch,
  onRequestContacts,
  creatingGroup,
  totalSelectedCount,
  onContinue,
}: SplitGroupPeopleStepProps) {
  const renderContactItem = useCallback(
    ({ item }: { item: PickedContact }) => (
      <ContactRow
        contact={item}
        selected={isContactSelected(item)}
        onToggle={onToggleContact}
      />
    ),
    [isContactSelected, onToggleContact]
  );

  return (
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

            <View style={styles.sectionBlock}>
              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Users size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={newGroupName}
                    onChangeText={onChangeGroupName}
                    placeholder="Group name (optional for 2 people)"
                    placeholderTextColor="#6B6B70"
                    maxLength={32}
                    selectionColor={SPLIT_ACCENT}
                    style={styles.textInput}
                  />
                </View>
              </View>
            </View>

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
                        onPress={() => onToggleFriend(friend.id)}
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

            <View style={styles.contactsHeaderBlock}>
              <Text style={styles.sectionLabel}>CONTACTS</Text>

              <View style={styles.searchBar}>
                <Search size={16} color="#8A8A8F" strokeWidth={1.8} />
                <TextInput
                  value={contactSearch}
                  onChangeText={onChangeContactSearch}
                  placeholder="Search contacts..."
                  placeholderTextColor="#6B6B70"
                  selectionColor={SPLIT_ACCENT}
                  style={styles.searchInput}
                />
                {contactSearch ? (
                  <Pressable
                    onPress={() => onChangeContactSearch('')}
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
              onPress={onRequestContacts}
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
        onPress={onContinue}
        accentColor={SPLIT_ACCENT}
        textColor={SPLIT_CTA_TEXT}
        disabled={creatingGroup}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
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
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: '#8E8E93',
    paddingHorizontal: 20,
    paddingVertical: 12,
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
  personNameWrap: {
    gap: 1,
  },
  rowTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  rowSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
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
  pressed: {
    opacity: 0.72,
  },
});
