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
import { DataPortabilityModal, type DataModalKind } from '@/components/profile/DataPortabilityModal';
import { InsightsModal, type InsightKind } from '@/components/profile/InsightsModal';
import { PinModal } from '@/components/profile/PinModal';
import { ProfileHeroCard } from '@/components/profile/ProfileHeroCard';
import {
  type ProfileMenuRowItem,
  ProfileMenuSection,
} from '@/components/profile/ProfileMenuSection';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Divider } from '@/components/ui/Divider';
import { useUser } from '@/hooks/useUser';
import { PlutoTheme } from '@/theme/tokens';

const INSIGHTS_ITEMS: ProfileMenuRowItem[] = [
  { id: 'reports', label: 'Reports', Icon: FileText },
  { id: 'spending-trends', label: 'Spending trends', Icon: BarChart2 },
  { id: 'savings-rate', label: 'Savings rate', Icon: Percent },
];

const DATA_ITEMS: ProfileMenuRowItem[] = [
  { id: 'backup', label: 'Backup & restore', Icon: Save },
  { id: 'import', label: 'Import CSV or statement', Icon: Download },
  { id: 'export', label: 'Export CSV / JSON', Icon: Upload },
];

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

  return (
    <ScreenContainer>
      <TopBar title="PROFILE" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <ProfileHeroCard user={user} lastBackupAt={lastBackupAt} />

        <ProfileMenuSection
          title="INSIGHTS"
          items={INSIGHTS_ITEMS}
          onPressItem={handleRowPress}
        />
        <ProfileMenuSection
          title="DATA"
          items={DATA_ITEMS}
          onPressItem={handleRowPress}
        />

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
