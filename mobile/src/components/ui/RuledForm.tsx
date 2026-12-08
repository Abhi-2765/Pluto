import React, { useRef } from 'react';
import {
  KeyboardAvoidingView,
  type KeyboardTypeOptions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Trash2, X } from 'lucide-react-native';

import { DatePickerField } from '@/components/ui/DatePickerField';
import { Divider } from '@/components/ui/Divider';
import { ExpandableSheet } from '@/components/ui/ExpandableSheet';
import { FilterDropdown } from '@/components/ui/FilterDropdown';
import { PlutoTheme } from '@/theme/tokens';

export function formatRuledDigits(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return '';

  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) {
    return Number(cleaned).toLocaleString('en-IN');
  }

  const intRaw = cleaned.slice(0, dotIdx);
  const decRaw = cleaned.slice(dotIdx + 1).replace(/\./g, '').slice(0, 2);
  const intFormatted = intRaw ? Number(intRaw).toLocaleString('en-IN') : '0';
  return `${intFormatted}.${decRaw}`;
}

export function parseRuledAmount(value: string): number {
  const cleaned = value.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
}

interface RuledSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  onRequestClose?: () => void;
  expandable?: boolean;
  initialRatio?: number;
  children: React.ReactNode;
  overlayModal?: React.ReactNode;
}

/** Shared bottom-sheet shell matching AddTransactionModal. */
export function RuledSheet({
  visible,
  title,
  onClose,
  onRequestClose,
  expandable = false,
  initialRatio = 0.78,
  children,
  overlayModal,
}: RuledSheetProps) {
  const headerNode = (
    <>
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={styles.closeBtn}
        >
          <X size={20} color="#9A9A9A" strokeWidth={1.75} />
        </Pressable>
      </View>
      <Divider />
    </>
  );

  if (expandable) {
    return (
      <ExpandableSheet
        visible={visible}
        onClose={onClose}
        onRequestClose={onRequestClose}
        initialRatio={initialRatio}
        header={headerNode}
        overlayModal={overlayModal}
      >
        {({ onContentScroll }) => (
          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={onContentScroll}
            scrollEventThrottle={16}
          >
            {children}
          </ScrollView>
        )}
      </ExpandableSheet>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onRequestClose ?? onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable style={styles.scrim} onPress={onClose} />

        <View style={styles.sheet}>
          {headerNode}

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {overlayModal}
    </Modal>
  );
}

interface HeroAmountInputProps {
  value: string;
  onChangeText: (formatted: string) => void;
  leftSlot?: React.ReactNode;
  accentColor?: string;
  hint?: string;
  hintColor?: string;
}

/** Giant 56px right-aligned ₹ amount input with optional left square slot. */
export function HeroAmountInput({
  value,
  onChangeText,
  leftSlot,
  accentColor,
  hint,
  hintColor = PlutoTheme.colors.textSecondary,
}: HeroAmountInputProps) {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  return (
    <>
      <View style={styles.heroWrap}>
        <View style={styles.heroRow}>
          {leftSlot}
          <Pressable
            onPress={() => inputRef.current?.focus()}
            style={styles.amountWrap}
          >
            <Text style={styles.currencyPrefix}>₹</Text>
            <View style={styles.amountBox}>
              {!value ? (
                <Text style={styles.placeholderZero} pointerEvents="none">
                  0
                </Text>
              ) : null}
              <TextInput
                ref={inputRef}
                value={value}
                onChangeText={(text) => onChangeText(formatRuledDigits(text))}
                keyboardType="decimal-pad"
                placeholder=""
                style={[
                  styles.amountInput,
                  !value && styles.amountInputEmpty,
                  accentColor ? { color: accentColor } : null,
                ]}
              />
            </View>
          </Pressable>
        </View>
        {hint ? (
          <Text style={[styles.heroHint, { color: hintColor }]}>{hint}</Text>
        ) : null}
      </View>
      <Divider />
    </>
  );
}

interface RuledInputRowProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  suffix?: string;
  tabular?: boolean;
}

/** Hairline-divided row with left label and inline text input. */
export function RuledInputRow({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  maxLength,
  suffix,
  tabular = false,
}: RuledInputRowProps) {
  return (
    <>
      <View style={styles.ruleRow}>
        <Text style={styles.ruleLabel}>{label}</Text>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#9A9A9A"
          keyboardType={keyboardType}
          maxLength={maxLength}
          style={[styles.ruleInput, tabular && styles.tabular]}
        />
        {suffix ? <Text style={styles.suffixText}>{suffix}</Text> : null}
      </View>
      <Divider />
    </>
  );
}

interface RuledDropdownRowProps {
  label: string;
  menuTitle: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}

/** Hairline-divided row wrapping FilterDropdown in inline pill style. */
export function RuledDropdownRow({
  label,
  menuTitle,
  options,
  value,
  onChange,
}: RuledDropdownRowProps) {
  return (
    <>
      <View style={styles.dropdownRowWrap}>
        <FilterDropdown
          label={label.toUpperCase()}
          menuTitle={menuTitle}
          options={options}
          value={value}
          onChange={onChange}
        />
      </View>
      <Divider />
    </>
  );
}

interface RuledDateRowProps {
  label: string;
  value: Date | null;
  onChange: (d: Date | null) => void;
  placeholder?: string;
  allowClear?: boolean;
}

/** Hairline-divided row wrapping inline DatePickerField. */
export function RuledDateRow({
  label,
  value,
  onChange,
  placeholder,
  allowClear,
}: RuledDateRowProps) {
  return (
    <>
      <DatePickerField
        label={label}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        allowClear={allowClear}
        layout="inline"
      />
      <Divider />
    </>
  );
}

interface RuledToggleRowProps {
  label: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  hint: string;
}

/** Hairline-divided row with left label, hint, and Switch. */
export function RuledToggleRow({
  label,
  value,
  onValueChange,
  hint,
}: RuledToggleRowProps) {
  return (
    <>
      <View style={styles.ruleRow}>
        <Text style={styles.ruleLabel}>{label}</Text>
        <View style={styles.toggleWrap}>
          <Text style={styles.hintText} numberOfLines={1}>
            {hint}
          </Text>
          <Switch
            value={value}
            onValueChange={(v) => {
              void Haptics.selectionAsync();
              onValueChange(v);
            }}
            trackColor={{ false: '#262626', true: PlutoTheme.colors.green }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>
      <Divider />
    </>
  );
}

export function RuledErrorText({ message }: { message: string }) {
  if (!message) return null;
  return <Text style={styles.errorText}>{message}</Text>;
}

export function SheetSaveButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.saveBtn,
        disabled && styles.saveBtnDisabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text style={styles.saveBtnText}>{label}</Text>
    </Pressable>
  );
}

export function SheetDeleteButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
    >
      <Trash2 size={18} color={PlutoTheme.colors.red} strokeWidth={1.75} />
      <Text style={styles.deleteBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  sheet: {
    backgroundColor: '#161618',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    maxHeight: '90%',
  },
  header: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
    flex: 1,
  },
  closeBtn: {
    width: 44,
    height: 44,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  heroWrap: {
    paddingVertical: 18,
    gap: 6,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  amountWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  amountBox: {
    maxWidth: '86%',
    flexShrink: 1,
    justifyContent: 'center',
  },
  placeholderZero: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.6,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: '#4A4A4E',
    includeFontPadding: false,
  },
  amountInput: {
    textAlign: 'right',
    textAlignVertical: 'center',
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 56,
    lineHeight: 62,
    letterSpacing: -1.6,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 0,
    paddingHorizontal: 0,
    includeFontPadding: false,
  },
  amountInputEmpty: {
    position: 'absolute',
    right: 0,
    width: 36,
  },
  currencyPrefix: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 56,
    lineHeight: 62,
    color: '#9A9A9A',
    includeFontPadding: false,
  },
  heroHint: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    textAlign: 'right',
  },
  dropdownRowWrap: {
    paddingVertical: 10,
  },
  ruleRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  ruleLabel: {
    width: 104,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: '#9A9A9A',
  },
  ruleInput: {
    flex: 1,
    minHeight: 44,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  tabular: {
    fontVariant: PlutoTheme.typography.amount.fontVariant,
  },
  suffixText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    fontVariant: PlutoTheme.typography.amount.fontVariant,
    color: PlutoTheme.colors.textSecondary,
  },
  toggleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hintText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: '#9A9A9A',
    flexShrink: 1,
  },
  errorText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.red,
    paddingTop: 12,
  },
  saveBtn: {
    marginTop: 18,
    height: 52,
    borderRadius: 6,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.35,
  },
  saveBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 15,
    color: PlutoTheme.colors.textOnGreen,
  },
  deleteBtn: {
    marginTop: 10,
    height: 48,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 77, 77, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 77, 0.24)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deleteBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 14,
    color: PlutoTheme.colors.red,
  },
  pressed: {
    opacity: 0.8,
  },
});
