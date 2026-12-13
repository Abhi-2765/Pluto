import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { AlertCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlutoTheme } from '@/theme/tokens';

export type AddEntryType =
  | 'transaction'
  | 'investment'
  | 'credit-card'
  | 'account'
  | 'loan'
  | 'plan';

export function parseAddEntryType(raw?: string): AddEntryType {
  switch (raw) {
    case 'investment':
    case 'credit-card':
    case 'account':
    case 'loan':
    case 'plan':
    case 'transaction':
      return raw;
    default:
      return 'transaction';
  }
}

export function sanitizeAmountText(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
}

export function parseAmountNumber(raw: string): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

export function GlossyHeroCard({
  children,
  accentColor = PlutoTheme.colors.green,
}: {
  children: React.ReactNode;
  accentColor?: string;
}) {
  return (
    <View style={[styles.heroOuter, { borderColor: `${accentColor}38` }]}>
      <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
      <View
        style={[styles.heroSpecular, { backgroundColor: `${accentColor}22` }]}
        pointerEvents="none"
      />
      <View style={styles.heroInner}>{children}</View>
    </View>
  );
}

export function HeroCurrencyInput({
  value,
  onChangeText,
  label,
  accentColor = PlutoTheme.colors.green,
  placeholder = '0',
  autoFocus = false,
}: {
  value: string;
  onChangeText: (text: string) => void;
  label: string;
  accentColor?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <View style={styles.amountBlock}>
      <Text style={styles.sectionLabel}>{label}</Text>
      <View style={styles.amountRow}>
        <Text style={[styles.currencySymbol, { color: accentColor }]}>₹</Text>
        <TextInput
          value={value}
          onChangeText={(t) => onChangeText(sanitizeAmountText(t))}
          placeholder={placeholder}
          placeholderTextColor="rgba(255, 255, 255, 0.22)"
          keyboardType="decimal-pad"
          autoFocus={autoFocus}
          accessibilityLabel={label}
          selectionColor={accentColor}
          style={styles.heroInput}
        />
      </View>
    </View>
  );
}

export function SegmentedModeBar<T extends string>({
  options,
  value,
  onChange,
  accentColor = PlutoTheme.colors.green,
}: {
  options: readonly { value: T; label: string; color?: string }[];
  value: T;
  onChange: (next: T) => void;
  accentColor?: string;
}) {
  return (
    <View style={styles.segmentedWrap} accessibilityRole="tablist">
      {options.map((opt) => {
        const active = opt.value === value;
        const tone = opt.color ?? accentColor;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              if (!active) {
                void Haptics.selectionAsync();
                onChange(opt.value);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
            style={({ pressed }) => [
              styles.segmentedItem,
              active && {
                backgroundColor: `${tone}1E`,
                borderColor: `${tone}66`,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.segmentedLabel,
                active && { color: tone, fontFamily: PlutoTheme.typography.fontFamily.semiBold },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SwissSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

export function SwissInputRow({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  maxLength,
  multiline = false,
  rightHint,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: TextInputProps['keyboardType'];
  maxLength?: number;
  multiline?: boolean;
  rightHint?: string;
}) {
  return (
    <View style={styles.fieldRow}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {rightHint ? <Text style={styles.fieldHint}>{rightHint}</Text> : null}
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(255, 255, 255, 0.28)"
        keyboardType={keyboardType}
        maxLength={maxLength}
        multiline={multiline}
        accessibilityLabel={label}
        selectionColor={PlutoTheme.colors.green}
        style={[styles.fieldInput, multiline && styles.fieldInputMultiline]}
      />
    </View>
  );
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
  color?: string;
}

export function SwissChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
  accentColor = PlutoTheme.colors.green,
  scrollable = true,
  emptyText,
}: {
  label: string;
  options: readonly ChipOption<T>[];
  value: T | null;
  onChange: (next: T) => void;
  accentColor?: string;
  scrollable?: boolean;
  emptyText?: string;
}) {
  const chips =
    options.length === 0 ? (
      <Text style={styles.emptyChipText}>{emptyText ?? 'None available'}</Text>
    ) : (
      options.map((opt) => {
        const active = opt.value === value;
        const tone = opt.color ?? accentColor;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              void Haptics.selectionAsync();
              onChange(opt.value);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${label}: ${opt.label}`}
            style={({ pressed }) => [
              styles.chip,
              active && {
                backgroundColor: `${tone}1F`,
                borderColor: `${tone}88`,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.chipLabel,
                active && {
                  color: PlutoTheme.colors.textPrimary,
                  fontFamily: PlutoTheme.typography.fontFamily.semiBold,
                },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
            {opt.sublabel ? (
              <Text
                style={[styles.chipSublabel, active && { color: tone }]}
                numberOfLines={1}
              >
                {opt.sublabel}
              </Text>
            ) : null}
          </Pressable>
        );
      })
    );

  return (
    <View style={styles.fieldRow}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {scrollable ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScrollContent}
        >
          {chips}
        </ScrollView>
      ) : (
        <View style={styles.chipWrap}>{chips}</View>
      )}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.errorBanner} accessibilityLiveRegion="polite">
      <AlertCircle size={18} color={PlutoTheme.colors.red} strokeWidth={2} />
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

export function StickySaveFooter({
  label,
  onPress,
  accentColor = PlutoTheme.colors.green,
  textColor = PlutoTheme.colors.textOnGreen,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  accentColor?: string;
  textColor?: string;
  disabled?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16);

  return (
    <View style={[styles.footerOuter, { paddingBottom: bottomPad }]}>
      <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} />
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onPress();
        }}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [
          styles.saveButton,
          { backgroundColor: accentColor },
          disabled && styles.saveButtonDisabled,
          pressed && !disabled && styles.saveButtonPressed,
        ]}
      >
        <Text style={[styles.saveButtonText, { color: textColor }]}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  heroOuter: {
    borderRadius: PlutoTheme.radii.glass,
    overflow: 'hidden',
    backgroundColor: 'rgba(22, 22, 26, 0.72)',
    borderWidth: 1,
    marginBottom: PlutoTheme.spacing.lg,
  },
  heroSpecular: {
    height: 2,
    width: '100%',
  },
  heroInner: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: PlutoTheme.spacing.md,
  },
  amountBlock: {
    gap: 6,
  },
  sectionLabel: {
    ...PlutoTheme.typography.sectionLabel,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
  },
  currencySymbol: {
    fontSize: 36,
    lineHeight: 42,
    fontFamily: PlutoTheme.typography.fontFamily.bold,
  },
  heroInput: {
    flex: 1,
    ...PlutoTheme.typography.hero,
    color: PlutoTheme.colors.textPrimary,
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    paddingVertical: 0,
  },
  segmentedWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
  },
  segmentedItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 8,
  },
  segmentedLabel: {
    ...PlutoTheme.typography.secondary,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
  },
  section: {
    marginBottom: PlutoTheme.spacing.lg,
  },
  sectionTitle: {
    ...PlutoTheme.typography.sectionLabel,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    marginBottom: PlutoTheme.spacing.sm,
  },
  sectionBody: {
    borderTopWidth: 1,
    borderTopColor: PlutoTheme.colors.hairline,
  },
  fieldRow: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: PlutoTheme.colors.hairline,
    gap: 10,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    ...PlutoTheme.typography.caption,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
  },
  fieldHint: {
    ...PlutoTheme.typography.caption,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
  },
  fieldInput: {
    ...PlutoTheme.typography.body,
    color: PlutoTheme.colors.textPrimary,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    minHeight: 28,
    paddingVertical: 2,
  },
  fieldInputMultiline: {
    minHeight: 56,
    textAlignVertical: 'top',
  },
  chipScrollContent: {
    gap: 8,
    paddingRight: 12,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    justifyContent: 'center',
  },
  chipLabel: {
    ...PlutoTheme.typography.secondary,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
  },
  chipSublabel: {
    ...PlutoTheme.typography.caption,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    marginTop: 1,
  },
  emptyChipText: {
    ...PlutoTheme.typography.secondary,
    color: PlutoTheme.colors.textSecondary,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 77, 77, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 77, 77, 0.35)',
    marginBottom: PlutoTheme.spacing.md,
  },
  errorText: {
    flex: 1,
    ...PlutoTheme.typography.secondary,
    color: PlutoTheme.colors.red,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
  },
  footerOuter: {
    borderTopWidth: 1,
    borderTopColor: PlutoTheme.colors.glassBorder,
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingTop: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(14, 14, 16, 0.85)',
  },
  saveButton: {
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.45,
  },
  saveButtonPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.92,
  },
  saveButtonText: {
    ...PlutoTheme.typography.body,
    fontFamily: PlutoTheme.typography.fontFamily.bold,
  },
  pressed: {
    opacity: 0.78,
  },
});
