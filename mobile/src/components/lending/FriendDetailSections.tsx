import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { type Href, router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { EmptyState } from '@/components/ui/EmptyState';
import { PlutoTheme } from '@/theme/tokens';
import type { LedgerGroup, SplitEntry } from '@/types/finance';

export interface RecentFriendEntryItem {
  entry: SplitEntry;
  historyRoute: Href;
}

interface FriendRecentActivitySectionProps {
  entries: RecentFriendEntryItem[];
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

export function FriendRecentActivitySection({
  entries,
}: FriendRecentActivitySectionProps) {
  return (
    <View style={styles.sectionBlock}>
      <Text style={styles.sectionLabel}>RECENT ACTIVITY</Text>
      {entries.length === 0 ? (
        <View style={styles.emptyPad}>
          <EmptyState
            iconName="receipt"
            title="No splits yet"
            subtitle="Splits and settlements with this person will appear here."
          />
        </View>
      ) : (
        <View style={styles.rowsWrap}>
          {entries.map(({ entry, historyRoute }) => (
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
  );
}

interface FriendSharedGroupsSectionProps {
  friendId: string;
  groups: LedgerGroup[];
}

export function FriendSharedGroupsSection({
  friendId,
  groups,
}: FriendSharedGroupsSectionProps) {
  if (groups.length === 0) return null;

  return (
    <View style={styles.sectionBlock}>
      <Text style={styles.sectionLabel}>SHARED GROUPS</Text>
      <View style={styles.rowsWrap}>
        {groups.map((group) => {
          const friendShare =
            group.memberBalances.find((m) => m.memberId === friendId)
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
                <ChevronRight size={17} color="#6B6B70" strokeWidth={1.8} />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionBlock: {
    marginTop: 22,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: '#8E8E93',
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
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
});
