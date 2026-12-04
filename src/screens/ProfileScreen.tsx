import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import {
  BarChart2,
  ChevronRight,
  Download,
  FileText,
  Key,
  Lock,
  LogOut,
  Percent,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { useUser } from '@/hooks/useUser';
import { PlutoTheme } from '@/theme/tokens';

interface MenuRowItem {
  id: string;
  label: string;
  description: string;
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

const INSIGHTS_ITEMS: MenuRowItem[] = [
  {
    id: 'reports',
    label: 'Reports',
    description: 'Monthly income, expense, and net cashflow summaries.',
    Icon: FileText,
  },
  {
    id: 'spending-trends',
    label: 'Spending trends',
    description: 'Category-wise spending breakdown across recent months.',
    Icon: BarChart2,
  },
  {
    id: 'savings-rate',
    label: 'Savings rate',
    description: 'Percentage of monthly income retained after expenses.',
    Icon: Percent,
  },
];

const DATA_ITEMS: MenuRowItem[] = [
  {
    id: 'backup',
    label: 'Backup & restore',
    description:
      'Passphrase-encrypted portable backup saved to your chosen device folder.',
    Icon: Save,
  },
  {
    id: 'import',
    label: 'Import CSV or statement',
    description: 'Parse bank statements and CSV exports locally on-device.',
    Icon: Download,
  },
  {
    id: 'export',
    label: 'Export CSV / JSON',
    description: 'Export your local ledger to portable CSV or JSON files.',
    Icon: Upload,
  },
];

const CHANGE_PIN_ITEM: MenuRowItem = {
  id: 'change-pin',
  label: 'Change PIN',
  description:
    'Update your local unlock PIN. All financial data stays encrypted on-device.',
  Icon: Key,
};

export function ProfileScreen() {
  const { user, signOut, wipeLocalData } = useUser();
  const [appLockEnabled, setAppLockEnabled] = useState(true);
  const [activeItem, setActiveItem] = useState<MenuRowItem | null>(null);
  const [wipeConfirmOpen, setWipeConfirmOpen] = useState(false);

  const handleRowPress = (item: MenuRowItem) => {
    void Haptics.selectionAsync();
    setActiveItem(item);
  };

  const renderSection = (title: string, items: MenuRowItem[]) => (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <View>
        {items.map((item) => {
          const { Icon } = item;
          return (
            <View key={item.id}>
              <Pressable
                onPress={() => handleRowPress(item)}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                style={({ pressed }) => [
                  styles.row,
                  pressed && styles.rowPressed,
                ]}
              >
                <View style={styles.rowLeft}>
                  <Icon
                    size={20}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                  <Text style={styles.rowLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                </View>
                <ChevronRight
                  size={16}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
              </Pressable>
              <Divider />
            </View>
          );
        })}
      </View>
    </View>
  );

  return (
    <ScreenContainer>
      <TopBar title="PROFILE" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Frosted Glass Profile Strip */}
        <View style={styles.heroWrap}>
          <Svg
            width="100%"
            height="100%"
            style={styles.heroGlow}
            pointerEvents="none"
          >
            <Defs>
              <RadialGradient id="profileGlow" cx="25%" cy="35%" r="68%">
                <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.10" />
                <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#profileGlow)" />
          </Svg>

          <GlassCard contentStyle={styles.profileCard}>
            <View style={styles.profileTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(user?.name ?? 'P').slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={styles.profileMeta}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user?.name ?? 'Local User'}
                </Text>
                <Text style={styles.profileSubtitle} numberOfLines={1}>
                  {user
                    ? `@${user.username} · ID ${user.public_id}`
                    : 'Local profile · stored on this device'}
                </Text>
              </View>
            </View>

            <Divider />

            <View style={styles.backupRow}>
              <View style={styles.statusDot} />
              <Text style={styles.backupText}>
                Backed up · 2 Dec, 9:40 PM
              </Text>
            </View>
          </GlassCard>
        </View>

        {renderSection('INSIGHTS', INSIGHTS_ITEMS)}
        {renderSection('DATA', DATA_ITEMS)}

        {/* Security Section */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SECURITY</Text>
          <View>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <Lock
                  size={20}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
                <Text style={styles.rowLabel} numberOfLines={1}>
                  App lock
                </Text>
              </View>
              <Switch
                value={appLockEnabled}
                onValueChange={(val) => {
                  void Haptics.selectionAsync();
                  setAppLockEnabled(val);
                }}
                accessibilityLabel="Toggle app lock"
                trackColor={{
                  false: PlutoTheme.colors.surfaceHigh,
                  true: PlutoTheme.colors.green,
                }}
                thumbColor={PlutoTheme.colors.textPrimary}
              />
            </View>
            <Divider />

            <Pressable
              onPress={() => handleRowPress(CHANGE_PIN_ITEM)}
              accessibilityRole="button"
              accessibilityLabel={CHANGE_PIN_ITEM.label}
              style={({ pressed }) => [
                styles.row,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.rowLeft}>
                <Key
                  size={20}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
                <Text style={styles.rowLabel} numberOfLines={1}>
                  {CHANGE_PIN_ITEM.label}
                </Text>
              </View>
              <ChevronRight
                size={16}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
            </Pressable>
            <Divider />
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                void signOut();
              }}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
              style={({ pressed }) => [
                styles.row,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.rowLeft}>
                <LogOut
                  size={20}
                  color={PlutoTheme.colors.red}
                  strokeWidth={1.75}
                />
                <Text
                  style={[styles.rowLabel, { color: PlutoTheme.colors.red }]}
                  numberOfLines={1}
                >
                  Sign out / Switch profile
                </Text>
              </View>
            </Pressable>
            <Divider />
          </View>
        </View>

        {__DEV__ ? (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>DEVELOPER</Text>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setWipeConfirmOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Wipe all local data"
              style={({ pressed }) => [
                styles.row,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.rowLeft}>
                <Trash2
                  size={20}
                  color={PlutoTheme.colors.red}
                  strokeWidth={1.75}
                />
                <Text
                  style={[styles.rowLabel, { color: PlutoTheme.colors.red }]}
                  numberOfLines={1}
                >
                  Wipe all local data (DEV)
                </Text>
              </View>
            </Pressable>
            <Divider />
          </View>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.versionText}>Pluto v1.0</Text>
        </View>
      </ScrollView>

      {/* Glassmorphic Detail Modal for Section Actions */}
      <Modal
        visible={activeItem !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setActiveItem(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => setActiveItem(null)}
            accessibilityLabel="Close"
          >
            <BlurView
              intensity={18}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          </Pressable>

          {activeItem ? (
            <View style={styles.modalCard}>
              <BlurView
                intensity={36}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.modalHeader}>
                <View style={styles.modalTitleRow}>
                  <activeItem.Icon
                    size={20}
                    color={PlutoTheme.colors.green}
                    strokeWidth={1.75}
                  />
                  <Text style={styles.modalTitle}>{activeItem.label}</Text>
                </View>
                <Pressable
                  onPress={() => setActiveItem(null)}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  style={styles.modalClose}
                >
                  <X
                    size={18}
                    color={PlutoTheme.colors.textSecondary}
                    strokeWidth={1.75}
                  />
                </Pressable>
              </View>
              <Divider />
              <View style={styles.modalBody}>
                <Text style={styles.modalDesc}>{activeItem.description}</Text>
                <Text style={styles.modalBadge}>
                  LOCAL-FIRST · ON-DEVICE ONLY
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {__DEV__ ? (
        <ConfirmModal
          visible={wipeConfirmOpen}
          title="Wipe all local data?"
          message="This deletes all local users, accounts, transactions, investments, splits, and plans from SQLite."
          confirmLabel="Wipe DB"
          cancelLabel="Cancel"
          destructive
          onConfirm={() => {
            setWipeConfirmOpen(false);
            void wipeLocalData();
          }}
          onCancel={() => setWipeConfirmOpen(false)}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: PlutoTheme.spacing.md,
    paddingBottom: 48,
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
  profileCard: {
    gap: PlutoTheme.spacing.md,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PlutoTheme.spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 24,
    color: PlutoTheme.colors.textPrimary,
  },
  profileMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileName: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 24,
    color: PlutoTheme.colors.textPrimary,
  },
  profileSubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  backupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PlutoTheme.spacing.sm,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.green,
    flexShrink: 0,
  },
  backupText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  section: {
    gap: PlutoTheme.spacing.xs,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  row: {
    minHeight: PlutoTheme.spacing.rowHeight,
    paddingVertical: PlutoTheme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  rowLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    lineHeight: PlutoTheme.typography.body.lineHeight,
    letterSpacing: -0.16,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  footer: {
    paddingTop: PlutoTheme.spacing.sm,
    alignItems: 'center',
  },
  versionText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.caption.fontSize,
    lineHeight: PlutoTheme.typography.caption.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: PlutoTheme.spacing.lg,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    overflow: 'hidden',
    backgroundColor: 'rgba(22, 22, 24, 0.80)',
    borderRadius: PlutoTheme.radii.glass,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
  },
  modalHeader: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },
  modalTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  modalClose: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  modalBody: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: 12,
  },
  modalDesc: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  modalBadge: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 1.2,
    color: PlutoTheme.colors.green,
  },
});
