import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { useAccounts } from '@/hooks/useAccounts';
import { useUser } from '@/hooks/useUser';
import {
  decryptBackupPayload,
  encryptBackupPayload,
  exportTransactionsCsv,
  exportUserSnapshot,
  parseTransactionsCsv,
  restoreUserSnapshot,
} from '@/services/dataPortability';
import { PlutoTheme } from '@/theme/tokens';
import type { PlutoBackupPayload } from '@/types/sync';

export type DataModalKind = 'backup' | 'import' | 'export';

interface DataPortabilityModalProps {
  visible: boolean;
  kind: DataModalKind | null;
  onClose: () => void;
}

const BACKUP_TABS = ['Create Backup', 'Restore Backup'] as const;
const EXPORT_TABS = ['CSV', 'JSON'] as const;

export function DataPortabilityModal({
  visible,
  kind,
  onClose,
}: DataPortabilityModalProps) {
  const { user, markBackupCompleted, refreshUser } = useUser();
  const {
    dayActivities,
    accounts,
    recordExpenseTransaction,
    recordIncomeTransaction,
  } = useAccounts();

  const [backupTab, setBackupTab] = useState<(typeof BACKUP_TABS)[number]>(
    'Create Backup'
  );
  const [exportTab, setExportTab] = useState<(typeof EXPORT_TABS)[number]>('CSV');
  const [passphrase, setPassphrase] = useState('');
  const [rawInput, setRawInput] = useState('');
  const [verifiedPayload, setVerifiedPayload] =
    useState<PlutoBackupPayload | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPassphrase('');
      setRawInput('');
      setVerifiedPayload(null);
      setStatusMsg('');
      setErrorMsg('');
    }
  }, [visible, kind]);

  if (!kind || !user) return null;

  const allTransactions = Object.values(dayActivities).flatMap((d) => [
    ...d.items,
    ...d.more,
  ]);

  const resetMessages = () => {
    setStatusMsg('');
    setErrorMsg('');
    setVerifiedPayload(null);
  };

  const handleCreateBackup = async () => {
    resetMessages();
    if (passphrase.trim().length < 4) {
      setErrorMsg('Enter a passphrase of at least 4 characters.');
      return;
    }
    setBusy(true);
    try {
      const snapshot = await exportUserSnapshot(user);
      const encrypted = await encryptBackupPayload(snapshot, passphrase);
      await markBackupCompleted();
      await Share.share({
        title: `pluto-backup-${user.username}.pluto`,
        message: encrypted,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusMsg('Encrypted backup created and ready to save.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Backup failed');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyBackup = async () => {
    resetMessages();
    if (!rawInput.trim() || !passphrase.trim()) {
      setErrorMsg('Paste the encrypted backup and enter its passphrase.');
      return;
    }
    setBusy(true);
    try {
      const payload = await decryptBackupPayload(rawInput, passphrase);
      const txCount = payload.tables.transactions?.length ?? 0;
      const accCount = payload.tables.bank_accounts?.length ?? 0;
      setVerifiedPayload(payload);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusMsg(
        `Verified backup for @${payload.user.username}: ${accCount} accounts, ${txCount} transactions. Tap Restore to apply.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!verifiedPayload) return;
    setErrorMsg('');
    setBusy(true);
    try {
      await restoreUserSnapshot(user.id, verifiedPayload);
      await refreshUser();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusMsg('Backup restored to local SQLite.');
      setVerifiedPayload(null);
      setRawInput('');
      setPassphrase('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  };

  const handleImportCsv = () => {
    resetMessages();
    const parsed = parseTransactionsCsv(rawInput);
    if (parsed.length === 0) {
      setErrorMsg(
        'No valid rows found. Format: YYYY-MM-DD,Title,Amount,expense|income,Category'
      );
      return;
    }

    const defaultAccountId = accounts[0]?.id;
    for (const row of parsed) {
      const input = {
        title: row.title,
        amount: row.amount,
        accountId: defaultAccountId,
        categoryName: row.categoryName,
        dateKey: row.dateKey,
      };
      if (row.kind === 'income') {
        recordIncomeTransaction(input);
      } else {
        recordExpenseTransaction(input);
      }
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setStatusMsg(`Imported ${parsed.length} transaction(s) to your ledger.`);
    setRawInput('');
  };

  const handleExport = async () => {
    resetMessages();
    setBusy(true);
    try {
      const content =
        exportTab === 'CSV'
          ? exportTransactionsCsv(allTransactions)
          : JSON.stringify(await exportUserSnapshot(user), null, 2);

      await Share.share({
        title: `pluto-export.${exportTab.toLowerCase()}`,
        message: content,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStatusMsg(`Exported ${allTransactions.length} transactions as ${exportTab}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  const title =
    kind === 'backup'
      ? 'Backup & Restore'
      : kind === 'import'
        ? 'Import CSV / Statement'
        : 'Export Ledger';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close"
        >
          <BlurView intensity={18} tint="dark" style={StyleSheet.absoluteFill} />
        </Pressable>

        <View style={styles.card}>
          <BlurView intensity={36} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.closeBtn}
            >
              <X
                size={18}
                color={PlutoTheme.colors.textSecondary}
                strokeWidth={1.75}
              />
            </Pressable>
          </View>
          <Divider />

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {kind === 'backup' && (
              <>
                <SegmentedTabs
                  options={BACKUP_TABS}
                  value={backupTab}
                  onChange={(t) => {
                    setBackupTab(t);
                    resetMessages();
                  }}
                />
                <Text style={styles.label}>PASSPHRASE</Text>
                <TextInput
                  value={passphrase}
                  onChangeText={setPassphrase}
                  secureTextEntry
                  placeholder="Min 4 characters"
                  placeholderTextColor={PlutoTheme.colors.textSecondary}
                  style={styles.input}
                />
                {backupTab === 'Restore Backup' && (
                  <>
                    <Text style={styles.label}>ENCRYPTED BACKUP PAYLOAD</Text>
                    <TextInput
                      value={rawInput}
                      onChangeText={(text) => {
                        setRawInput(text);
                        setVerifiedPayload(null);
                      }}
                      multiline
                      placeholder="Paste .pluto backup JSON here"
                      placeholderTextColor={PlutoTheme.colors.textSecondary}
                      style={[styles.input, styles.multiline]}
                    />
                  </>
                )}
                <Pressable
                  onPress={
                    backupTab === 'Create Backup'
                      ? handleCreateBackup
                      : verifiedPayload
                        ? handleRestoreBackup
                        : handleVerifyBackup
                  }
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.cta,
                    (busy || pressed) && styles.pressed,
                  ]}
                >
                  <Text style={styles.ctaText}>
                    {busy
                      ? 'Working...'
                      : backupTab === 'Create Backup'
                        ? 'Encrypt & Share Backup'
                        : verifiedPayload
                          ? 'Restore to Device (Replaces Ledger)'
                          : 'Decrypt & Verify Backup'}
                  </Text>
                </Pressable>
              </>
            )}

            {kind === 'import' && (
              <>
                <Text style={styles.hint}>
                  Paste CSV rows: Date (YYYY-MM-DD), Title, Amount, Type
                  (expense/income), Category
                </Text>
                <TextInput
                  value={rawInput}
                  onChangeText={setRawInput}
                  multiline
                  placeholder={'2026-12-01,Metro Card,200,expense,Transport\n2026-12-01,Salary,50000,income,Salary'}
                  placeholderTextColor={PlutoTheme.colors.textSecondary}
                  style={[styles.input, styles.multiline]}
                />
                <Pressable
                  onPress={handleImportCsv}
                  style={({ pressed }) => [
                    styles.cta,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.ctaText}>Import Rows</Text>
                </Pressable>
              </>
            )}

            {kind === 'export' && (
              <>
                <SegmentedTabs
                  options={EXPORT_TABS}
                  value={exportTab}
                  onChange={(t) => {
                    setExportTab(t);
                    resetMessages();
                  }}
                />
                <Text style={styles.hint}>
                  {allTransactions.length} transaction(s) ready to export from
                  local SQLite.
                </Text>
                <Pressable
                  onPress={handleExport}
                  disabled={busy}
                  style={({ pressed }) => [
                    styles.cta,
                    (busy || pressed) && styles.pressed,
                  ]}
                >
                  <Text style={styles.ctaText}>
                    {busy ? 'Preparing...' : `Share ${exportTab} Export`}
                  </Text>
                </Pressable>
              </>
            )}

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
            {statusMsg ? <Text style={styles.statusText}>{statusMsg}</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: PlutoTheme.spacing.lg,
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '80%',
    overflow: 'hidden',
    backgroundColor: 'rgba(22, 22, 24, 0.85)',
    borderRadius: PlutoTheme.radii.glass,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
  },
  header: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  scroll: {
    maxHeight: 440,
  },
  body: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: 12,
  },
  label: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  hint: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    color: PlutoTheme.colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: PlutoTheme.radii.sm,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  cta: {
    height: 48,
    borderRadius: 10,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  ctaText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 14,
    color: PlutoTheme.colors.textOnGreen,
  },
  pressed: {
    opacity: 0.75,
  },
  errorText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.red,
  },
  statusText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.green,
  },
});
