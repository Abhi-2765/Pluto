import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { SearchX, UsersRound } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { useLending } from '@/hooks/useLending';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { SplitEntry } from '@/types/finance';

type LedgerView = 'Groups' | 'People';

export function LendingScreen() {
  const { friends, groups } = useLending();
  const { registerHandler } = useQuickAdd();

  const [view, setView] = useState<LedgerView>('Groups');

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const handleQuickAdd = useCallback(() => {
    router.push('/split');
  }, []);

  useEffect(() => {
    return registerHandler('lending', handleQuickAdd);
  }, [registerHandler, handleQuickAdd]);

  const peopleWithBalances = useMemo(() => {
    const groupBalanceById = new Map<string, number>();
    for (const grp of groups) {
      for (const m of grp.memberBalances) {
        groupBalanceById.set(
          m.memberId,
          (groupBalanceById.get(m.memberId) ?? 0) + m.balance
        );
      }
    }
    return friends.map((f) => {
      const combined = (f.balance ?? 0) + (groupBalanceById.get(f.id) ?? 0);
      return {
        ...f,
        effectiveBalance: Math.round(combined * 100) / 100,
      };
    });
  }, [friends, groups]);

  const { totalOwedToYou, totalYouOwe } = useMemo(() => {
    let owed = 0;
    let owe = 0;
    for (const f of peopleWithBalances) {
      if (f.effectiveBalance > 0) owed += f.effectiveBalance;
      else if (f.effectiveBalance < 0) owe += Math.abs(f.effectiveBalance);
    }
    return {
      totalOwedToYou: Math.round(owed * 100) / 100,
      totalYouOwe: Math.round(owe * 100) / 100,
    };
  }, [peopleWithBalances]);

  const q = deferredSearchQuery.trim().toLowerCase();

  const matchesSearch = useCallback(
    (name: string, entries: SplitEntry[]) => {
      if (!q) return true;
      if (name.toLowerCase().includes(q)) return true;
      return entries.some(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          (e.note?.toLowerCase().includes(q) ?? false)
      );
    },
    [q]
  );

  const visibleFriends = useMemo(
    () =>
      peopleWithBalances
        .filter((f) => matchesSearch(f.name, f.entries))
        .sort(
          (a, b) => Math.abs(b.effectiveBalance) - Math.abs(a.effectiveBalance)
        ),
    [peopleWithBalances, matchesSearch]
  );

  const visibleGroups = useMemo(
    () =>
      groups
        .filter((g) => matchesSearch(g.name, g.entries))
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)),
    [groups, matchesSearch]
  );

  const isEmpty =
    view === 'People'
      ? visibleFriends.length === 0
      : visibleGroups.length === 0;

  return (
    <ScreenContainer showFloatingAdd>
      <TopBar
        title="LEDGER"
        showBack
        searchActive={searchOpen}
        onSearchPress={() => {
          void Haptics.selectionAsync();
          setSearchOpen((prev) => {
            if (prev) setSearchQuery('');
            return !prev;
          });
        }}
      />

      {searchOpen ? (
        <View style={styles.searchBarWrap}>
          <View style={styles.searchInputRow}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search friends, groups, or notes"
              placeholderTextColor={PlutoTheme.colors.textSecondary}
              autoFocus
              style={styles.searchInput}
            />
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setSearchQuery('');
                setSearchOpen(false);
              }}
              hitSlop={8}
            >
              <Text style={styles.clearText}>Clear</Text>
            </Pressable>
          </View>
          <Divider />
        </View>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Glass Card */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="ledgerGlow" cx="22%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.09" />
                <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#ledgerGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.heroCard}>
            <View style={styles.heroCol}>
              <Text style={styles.heroLabel}>YOU ARE OWED</Text>
              <AmountText amount={totalOwedToYou} style={styles.owedAmount} />
            </View>

            <Divider vertical />

            <View style={[styles.heroCol, styles.heroColRight]}>
              <Text style={styles.heroLabel}>YOU OWE</Text>
              <AmountText amount={totalYouOwe} style={styles.oweAmount} />
            </View>
          </GlassCard>
        </View>

        {/* Groups / People Segmented Tabs */}
        <View style={styles.listSection}>
          <SegmentedTabs
            options={['Groups', 'People'] as const}
            value={view}
            onChange={setView}
          />

          {isEmpty ? (
            q.length > 0 ? (
              <EmptyState
                iconName="search-x"
                color={PlutoTheme.colors.textSecondary}
                title="No matching splits"
                subtitle="Try a different name, group, or note."
                actionLabel="Clear search"
                onAction={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
              />
            ) : (
              <EmptyState
                image={view === 'People' ? 'people' : 'group'}
                title={view === 'People' ? 'No people yet' : 'No groups yet'}
                subtitle="Split expenses with friends or groups to see balances here."
              />
            )
          ) : view === 'People' ? (
            <View>
              {visibleFriends.map((friend) => {
                const bal = friend.effectiveBalance;
                const owesYou = bal > 0;
                const isSettled = bal === 0;
                const toneColor = isSettled
                  ? PlutoTheme.colors.textSecondary
                  : owesYou
                    ? PlutoTheme.colors.green
                    : PlutoTheme.colors.red;

                return (
                  <View key={friend.id}>
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        router.push(`/friend/${friend.id}`);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${friend.name}`}
                      style={({ pressed }) => [
                        styles.row,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.rowMetaWrap}>
                        <Text style={styles.rowName} numberOfLines={1}>
                          {friend.name}
                        </Text>
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {friend.lastActivity}
                        </Text>
                      </View>

                      {isSettled ? (
                        <Text style={styles.settledTag}>Settled</Text>
                      ) : (
                        <View style={styles.rowRight}>
                          <AmountText
                            amount={Math.abs(bal)}
                            style={[styles.rowAmount, { color: toneColor }]}
                          />
                          <Text style={[styles.rowDir, { color: toneColor }]}>
                            {owesYou ? 'owes you' : 'you owe'}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                    <Divider />
                  </View>
                );
              })}
            </View>
          ) : (
            <View>
              {visibleGroups.map((group) => {
                const owesYou = group.balance > 0;
                const isSettled = group.balance === 0;
                const toneColor = isSettled
                  ? PlutoTheme.colors.textSecondary
                  : owesYou
                    ? PlutoTheme.colors.green
                    : PlutoTheme.colors.red;

                return (
                  <View key={group.id}>
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        router.push(`/group/${group.id}`);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${group.name}`}
                      style={({ pressed }) => [
                        styles.row,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.rowMetaWrap}>
                        <Text style={styles.rowName} numberOfLines={1}>
                          {group.name}
                        </Text>
                        <Text style={styles.rowSub} numberOfLines={1}>
                          {`${group.memberCount} members · ${formatINR(
                            group.totalSpent
                          )} spent`}
                        </Text>
                      </View>

                      {isSettled ? (
                        <Text style={styles.settledTag}>Settled</Text>
                      ) : (
                        <View style={styles.rowRight}>
                          <AmountText
                            amount={Math.abs(group.balance)}
                            style={[styles.rowAmount, { color: toneColor }]}
                          />
                          <Text style={[styles.rowDir, { color: toneColor }]}>
                            {owesYou ? 'owes you' : 'you owe'}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                    <Divider />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchBarWrap: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.sm,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: PlutoTheme.spacing.sm,
  },
  searchInput: {
    flex: 1,
    minHeight: 36,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 0,
  },
  clearText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 120,
    gap: PlutoTheme.spacing.lg,
  },
  heroWrap: {
    position: 'relative',
  },
  heroGlow: {
    position: 'absolute',
    top: -18,
    left: -18,
    right: -18,
    bottom: -18,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  heroCol: {
    flex: 1,
    paddingRight: 12,
    gap: 4,
  },
  heroColRight: {
    paddingRight: 0,
    paddingLeft: 16,
  },
  heroLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  owedAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
    color: PlutoTheme.colors.green,
  },
  oweAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
    color: PlutoTheme.colors.red,
  },
  listSection: {
    flex: 1,
    gap: PlutoTheme.spacing.sm,
  },
  row: {
    minHeight: 64,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowMetaWrap: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  rowName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  rowSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  rowRight: {
    alignItems: 'flex-end',
    flexShrink: 0,
    gap: 2,
  },
  rowAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
  },
  rowDir: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
  },
  settledTag: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.72,
  },
});
