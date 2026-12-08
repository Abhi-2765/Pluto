import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { ChevronDown, ChevronUp, Search } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

export interface PickerOption {
  id: string;
  label: string;
  group: string;
}

interface SearchablePickerFieldProps {
  label: string;
  value: string;
  options: PickerOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchablePickerField({
  label,
  value,
  options,
  onChange,
  placeholder = 'Search account or investment...',
}: SearchablePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q || q === value.toLowerCase()) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.group.toLowerCase().includes(q)
    );
  }, [options, deferredQuery, value]);

  const handleSelect = (item: PickerOption) => {
    void Haptics.selectionAsync();
    onChange(item.label);
    setQuery(item.label);
    setOpen(false);
  };

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>

      <View style={styles.inputBox}>
        <Search
          size={16}
          color={PlutoTheme.colors.textSecondary}
          strokeWidth={1.75}
        />
        <TextInput
          value={query}
          onChangeText={(text) => {
            setQuery(text);
            if (!open) setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          placeholderTextColor={PlutoTheme.colors.textSecondary}
          style={styles.input}
        />
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setOpen((prev) => !prev);
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Toggle ${label}`}
        >
          {open ? (
            <ChevronUp
              size={18}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          ) : (
            <ChevronDown
              size={18}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
          )}
        </Pressable>
      </View>

      {open ? (
        <View style={styles.dropdown}>
          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={styles.list}
          >
            {filtered.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>No matches found</Text>
              </View>
            ) : (
              filtered.map((opt, idx) => {
                const active = opt.label === value;
                return (
                  <View key={opt.id}>
                    {idx > 0 ? <Divider /> : null}
                    <Pressable
                      onPress={() => handleSelect(opt)}
                      style={[
                        styles.optionRow,
                        active && styles.optionRowActive,
                      ]}
                    >
                      <Text style={styles.optionLabel} numberOfLines={1}>
                        {opt.label}
                      </Text>
                      <Text style={styles.optionGroup}>{opt.group}</Text>
                    </Pressable>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
  },
  inputBox: {
    height: 48,
    backgroundColor: PlutoTheme.colors.canvas,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  dropdown: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderRadius: 12,
    overflow: 'hidden',
    maxHeight: 168,
  },
  list: {
    maxHeight: 168,
  },
  optionRow: {
    minHeight: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  optionRowActive: {
    backgroundColor: '#161618',
  },
  optionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
    flex: 1,
  },
  optionGroup: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 10,
    letterSpacing: 0.9,
    color: PlutoTheme.colors.textSecondary,
  },
  emptyBox: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
});
