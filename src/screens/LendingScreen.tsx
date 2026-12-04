import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ChevronDown, Plus } from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { AddEntityModal } from '@/components/lending/AddEntityModal';
import { AmountText } from '@/components/ui/AmountText';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { useLending } from '@/hooks/useLending';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';
import type { SplitEntry } from '@/types/finance';

type LedgerView = 'Friends' | 'Groups';
const VIEW_OPTIONS: readonly LedgerView[] = ['Friends', 'Groups'];

export function LendingScreen() {
  const { friends, groups, addFriend, addGroup } = useLending();
  const { registerHandler } = useQuickAdd();

  const [view, setView] = useState<LedgerView>('Friends');
  const [viewMenuOpen, setViewMenuOpen] = useState(false);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const [addEntityOpen, setAddEntityOpen] = useState(false);

  const handleQuickAdd = useCallback((optionId?: string) => {
    if (optionId === 'group-split') {
      router.push('/split?kind=group');
      return;
    }
    router.push('/split?kind=individual');
  }, []);

  useEffect(() => {
    return registerHandler('lending', handleQuickAdd);
  }, [registerHandler, handleQuickAdd]);

  const { totalOwedToYou, totalYouOwe } = useMemo(() => {
    let owed = 0;
    let owe = 0;
    for (const f of friends) {
      if (f.balance > 0) owed += f.balance;
      else if (f.balance < 0) owe += Math.abs(f.balance);
    }
    return { totalOwedToYou: owed, totalYouOwe: owe };
  }, [friends]);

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
      friends
        .filter((f) => f.balance !== 0 && matchesSearch(f.name, f.entries))
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)),
    [friends, matchesSearch]
  );

  const visibleGroups = useMemo(
    () =>
      groups
        .filter((g) => matchesSearch(g.name, g.entries))
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance)),
    [groups, matchesSearch]
  );

  const isEmpty =
    view === 'Friends'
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

        {/* View Switcher (Friends / Groups) + Secondary "+" */}
        <View>
          <View style={styles.switcherRow}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setViewMenuOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Ledger view: ${view}`}
              style={({ pressed }) => [
                styles.viewTrigger,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.viewTriggerText}>{view}</Text>
              <ChevronDown
                size={16}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
            </Pressable>

            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setAddEntityOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="New friend or group"
              hitSlop={10}
              style={({ pressed }) => [
                styles.addEntityBtn,
                pressed && styles.pressed,
              ]}
            >
              <Plus
                size={20}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
            </Pressable>
          </View>
          <Divider />

          {isEmpty ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No matching balances or splits yet.
              </Text>
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  setAddEntityOpen(true);
                }}
                style={({ pressed }) => [
                  styles.emptyCta,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.emptyCtaText}>
                  {view === 'Friends'
                    ? 'Add your first friend'
                    : 'Add your first group'}
                </Text>
              </Pressable>
            </View>
          ) : view === 'Friends' ? (
            <View>
              {visibleFriends.map((friend) => {
                const owesYou = friend.balance > 0;
                const toneColor = owesYou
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
                      <View style={styles.rowLeft}>
                        <View style={styles.avatar}>
                          <Text style={styles.avatarText}>
                            {friend.name.slice(0, 1).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.rowMetaWrap}>
                          <Text style={styles.rowName} numberOfLines={1}>
                            {friend.name}
                          </Text>
                          <Text style={styles.rowSub} numberOfLines={1}>
                            {friend.lastActivity}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.rowRight}>
                        <AmountText
                          amount={Math.abs(friend.balance)}
                          style={[styles.rowAmount, { color: toneColor }]}
                        />
                        <Text style={[styles.rowDir, { color: toneColor }]}>
                          {owesYou ? 'owes you' : 'you owe'}
                        </Text>
                      </View>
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
                      <View style={styles.rowLeft}>
                        <View style={styles.avatar}>
                          <Text style={styles.avatarText}>
                            {group.initials}
                          </Text>
                        </View>
                        <View style={styles.rowMetaWrap}>
                          <Text style={styles.rowName} numberOfLines={1}>
                            {group.name}
                          </Text>
                          <Text style={styles.rowSub} numberOfLines={1}>
                            {group.memberCount} members
                          </Text>
                        </View>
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

      {/* View Switcher Dropdown Modal */}
      <Modal
        visible={viewMenuOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setViewMenuOpen(false)}
      >
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setViewMenuOpen(false)}
        >
          <View style={styles.menuCard}>
            <Text style={styles.menuTitle}>LEDGER VIEW</Text>
            {VIEW_OPTIONS.map((opt) => {
              const active = opt === view;
              return (
                <Pressable
                  key={opt}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setView(opt);
                    setViewMenuOpen(false);
                  }}
                  style={[styles.menuItem, active && styles.menuItemActive]}
                >
                  <Text
                    style={[
                      styles.menuItemText,
                      active && styles.menuItemTextActive,
                    ]}
                  >
                    {opt}
                  </Text>
                  {active ? <View style={styles.activeDot} /> : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      <AddEntityModal
        visible={addEntityOpen}
        initialType={view === 'Groups' ? 'Group' : 'Friend'}
        onClose={() => setAddEntityOpen(false)}
        onAddFriend={(name) => {
          addFriend(name);
          setView('Friends');
        }}
        onAddGroup={(name, count) => {
          addGroup(name, count);
          setView('Groups');
        }}
      />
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
  switcherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: PlutoTheme.spacing.sm,
  },
  viewTrigger: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewTriggerText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  addEntityBtn: {
    width: 36,
    height: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  row: {
    minHeight: 70,
    paddingVertical: PlutoTheme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  rowMetaWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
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
  emptyBox: {
    paddingVertical: PlutoTheme.spacing.xl,
    gap: 16,
    alignItems: 'flex-start',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  emptyCta: {
    height: 44,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    borderRadius: 12,
    backgroundColor: PlutoTheme.colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  menuCard: {
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderRadius: PlutoTheme.radii.glass,
    padding: 12,
    gap: 4,
  },
  menuTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  menuItem: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItemActive: {
    backgroundColor: '#1F1F21',
  },
  menuItemText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  menuItemTextActive: {
    color: PlutoTheme.colors.textPrimary,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.green,
  },
  pressed: {
    opacity: 0.72,
  },
});
