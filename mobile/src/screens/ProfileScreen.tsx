import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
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
} from 'lucide-react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { TopBar } from '@/components/layout/TopBar';
import {
  type DataModalKind,
  DataPortabilityModal,
} from '@/components/profile/DataPortabilityModal';
import {
  type InsightKind,
  InsightsModal,
} from '@/components/profile/InsightsModal';
import { PinModal } from '@/components/profile/PinModal';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { useUser } from '@/hooks/useUser';
import { PlutoTheme } from '@/theme/tokens';

interface MenuRowItem {
  id: string;
  label: string;
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

const INSIGHTS_ITEMS: MenuRowItem[] = [
  { id: 'reports', label: 'Reports', Icon: FileText },
  { id: 'spending-trends', label: 'Spending trends', Icon: BarChart2 },
  { id: 'savings-rate', label: 'Savings rate', Icon: Percent },
];

const DATA_ITEMS: MenuRowItem[] = [
  { id: 'backup', label: 'Backup & restore', Icon: Save },
  { id: 'import', label: 'Import CSV or statement', Icon: Download },
  { id: 'export', label: 'Export CSV / JSON', Icon: Upload },
];

function formatBackupTime(ts: number | null): string {
  if (!ts) return 'No encrypted backup yet';
  return `Backed up · ${new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function ProfileScreen() {
  const {
    user,
    appLockEnabled,
    lastBackupAt,
    toggleAppLock,
    signOut,
    wipeLocalData,
  } = useUser();

  const [insightKind, setInsightKind] = useState<InsightKind | null>(null);
  const [dataKind, setDataKind] = useState<DataModalKind | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingEnableLock, setPendingEnableLock] = useState(false);
  const [wipeConfirmOpen, setWipeConfirmOpen] = useState(false);

  const handleRowPress = (id: string) => {
    void Haptics.selectionAsync();
    if (id === 'reports' || id === 'spending-trends' || id === 'savings-rate') {
      setInsightKind(id);
    } else if (id === 'backup' || id === 'import' || id === 'export') {
      setDataKind(id);
    }
  };

  const handleAppLockToggle = (val: boolean) => {
    void Haptics.selectionAsync();
    if (val && !user?.pin_hash) {
      setPendingEnableLock(true);
      setPinModalOpen(true);
      return;
    }
    void toggleAppLock(val);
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
                onPress={() => handleRowPress(item.id)}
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
              <View
                style={[
                  styles.statusDot,
                  !lastBackupAt && styles.statusDotWarn,
                ]}
              />
              <Text style={styles.backupText}>
                {formatBackupTime(lastBackupAt)}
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
                onValueChange={handleAppLockToggle}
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
              onPress={() => {
                void Haptics.selectionAsync();
                setPendingEnableLock(false);
                setPinModalOpen(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={user?.pin_hash ? 'Change PIN' : 'Set PIN'}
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
                  {user?.pin_hash ? 'Change PIN' : 'Set 4-digit PIN'}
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

      <InsightsModal
        visible={insightKind !== null}
        kind={insightKind}
        onClose={() => setInsightKind(null)}
      />

      <DataPortabilityModal
        visible={dataKind !== null}
        kind={dataKind}
        onClose={() => setDataKind(null)}
      />

      <PinModal
        visible={pinModalOpen}
        onClose={() => {
          setPinModalOpen(false);
          setPendingEnableLock(false);
        }}
        onPinSaved={() => {
          if (pendingEnableLock) {
            void toggleAppLock(true);
            setPendingEnableLock(false);
          }
        }}
      />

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
  statusDotWarn: {
    backgroundColor: PlutoTheme.colors.amber,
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
});
