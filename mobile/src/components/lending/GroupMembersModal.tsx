import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { BookUser, Check, Plus, Search } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';
import type { LedgerFriend } from '@/types/finance';

interface GroupMembersModalProps {
  visible: boolean;
  memberSearch: string;
  onChangeMemberSearch: (value: string) => void;
  filteredFriends: LedgerFriend[];
  memberIds: string[];
  onToggleMember: (friendId: string) => void;
  onOpenNewFriend: () => void;
  onPickFromContacts: () => void;
  onClose: () => void;
}

export function GroupMembersModal({
  visible,
  memberSearch,
  onChangeMemberSearch,
  filteredFriends,
  memberIds,
  onToggleMember,
  onOpenNewFriend,
  onPickFromContacts,
  onClose,
}: GroupMembersModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.sheetOverlay}>
        <Pressable style={styles.sheetBackdrop} onPress={onClose} />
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
                onClose();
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
              onChangeText={onChangeMemberSearch}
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
              const checked = memberIds.includes(friend.id);
              return (
                <View key={friend.id}>
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      onToggleMember(friend.id);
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
                      <Text style={styles.memberCheckName}>{friend.name}</Text>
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
            <Pressable onPress={onOpenNewFriend} style={styles.newFriendLink}>
              <Plus size={16} color="#4D82FF" strokeWidth={2} />
              <Text style={styles.newFriendText}>New friend</Text>
            </Pressable>

            <Pressable
              onPress={onPickFromContacts}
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
  );
}

const styles = StyleSheet.create({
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
