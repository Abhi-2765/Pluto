import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Check, Landmark, Pencil } from 'lucide-react-native';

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
} from '@/components/add/GlossyAddPrimitives';
import {
  ACCOUNT_NAME_MAX,
  ACCOUNT_TYPE_PRESETS,
  useAccounts,
} from '@/hooks/useAccounts';
import { PlutoTheme } from '@/theme/tokens';

const ACCOUNT_PNG = require('../../../assets/icons/accounts-bank.png');
const ACCOUNT_ACCENT = '#14B8A6';

const TYPE_OPTIONS: readonly DropdownItem<string>[] = ACCOUNT_TYPE_PRESETS.map(
  (t) => ({ value: t, label: t })
);

export function AccountForm({ onSuccess }: { onSuccess: () => void }) {
  const { createAccount } = useAccounts();

  const [balanceText, setBalanceText] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<string>('Saving');
  const [isPrimary, setIsPrimary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!name.trim()) {
      setError('Enter an account name (e.g. HDFC Savings).');
      return;
    }
    const balance = balanceText.trim() ? parseAmountNumber(balanceText) : 0;
    createAccount({
      name: name.trim(),
      kind,
      balance,
      isPrimary,
    });
    onSuccess();
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Balance Row */}
        <View style={styles.amountRow}>
          <GlossDarkBox borderRadius={20} style={styles.iconSquare}>
            <Image
              source={ACCOUNT_PNG}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
            />
          </GlossDarkBox>

          <View style={styles.amountInputWrap}>
            <TextInput
              value={balanceText ? `₹${balanceText}` : ''}
              onChangeText={(t) => {
                setBalanceText(sanitizeAmountText(t));
                if (error) setError(null);
              }}
              placeholder="₹0"
              placeholderTextColor="#6B6B70"
              keyboardType="decimal-pad"
              accessibilityLabel="Opening balance"
              selectionColor={ACCOUNT_ACCENT}
              style={styles.amountInput}
            />
          </View>
        </View>

        <View style={styles.errorWrap}>
          <ErrorBanner message={error} />
        </View>

        {/* Pill Dropdown Row */}
        <View style={styles.dropdownPairRow}>
          <GlossyDropdown
            title="Account Type"
            options={TYPE_OPTIONS}
            value={kind}
            onChange={setKind}
            accentColor={ACCOUNT_ACCENT}
            variant="pill"
            icon={<Landmark size={16} color={ACCOUNT_ACCENT} strokeWidth={1.75} />}
          />
        </View>

        {/* Hairline Detail Rows */}
        <View style={styles.inputRows}>
          <View style={[styles.inputRow, styles.firstRow]}>
            <View style={styles.inputRowLeft}>
              <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
              <TextInput
                value={name}
                onChangeText={(t) => {
                  setName(t);
                  if (error) setError(null);
                }}
                placeholder="Account name (e.g. HDFC Salary)"
                placeholderTextColor="#6B6B70"
                maxLength={ACCOUNT_NAME_MAX}
                selectionColor={ACCOUNT_ACCENT}
                style={styles.textInput}
              />
            </View>
            <Text style={styles.countHint}>
              {name.length}/{ACCOUNT_NAME_MAX}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setIsPrimary((prev) => !prev);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isPrimary }}
            accessibilityLabel="Set as primary account"
            style={({ pressed }) => [styles.inputRow, pressed && styles.pressed]}
          >
            <Text style={styles.toggleLabel}>Set as primary account</Text>
            <View
              style={[
                styles.checkbox,
                isPrimary && {
                  backgroundColor: ACCOUNT_ACCENT,
                  borderColor: ACCOUNT_ACCENT,
                },
              ]}
            >
              {isPrimary ? (
                <Check size={14} color="#0A0A0B" strokeWidth={2.75} />
              ) : null}
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label="Add Bank Account"
        onPress={handleSubmit}
        accentColor={ACCOUNT_ACCENT}
        textColor="#0A0A0B"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 6,
    paddingBottom: 24,
  },
  amountRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 24,
  },
  iconSquare: {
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
  errorWrap: {
    paddingHorizontal: 20,
  },
  dropdownPairRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  inputRows: {
    marginTop: 2,
  },
  firstRow: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
  },
  inputRow: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  inputRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  textInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  countHint: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#6B6B70',
  },
  toggleLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#3A3A40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.76,
  },
});
