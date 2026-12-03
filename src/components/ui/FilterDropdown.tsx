import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { ChevronDown, ChevronUp } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

interface FilterDropdownProps<T extends string> {
  label: string;
  menuTitle: string;
  options: readonly T[];
  value: T;
  onChange: (option: T) => void;
  layout?: 'inline' | 'stacked';
  inlineMenu?: boolean;
}

export function FilterDropdown<T extends string>({
  label,
  menuTitle,
  options,
  value,
  onChange,
  layout = 'inline',
  inlineMenu = false,
}: FilterDropdownProps<T>) {
  const [open, setOpen] = useState(false);

  const handleSelect = (option: T) => {
    void Haptics.selectionAsync();
    onChange(option);
    setOpen(false);
  };

  const isStacked = layout === 'stacked';
  const ChevronIcon = open && inlineMenu ? ChevronUp : ChevronDown;

  return (
    <View style={isStacked ? styles.stacked : styles.row}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          setOpen((prev) => (inlineMenu ? !prev : true));
        }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        style={({ pressed }) => [
          isStacked ? styles.stackedTrigger : styles.trigger,
          pressed && styles.pressed,
        ]}
      >
        <BlurView
          intensity={18}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
        <Text style={isStacked ? styles.stackedTriggerText : styles.triggerText}>
          {value}
        </Text>
        <ChevronIcon
          size={isStacked ? 18 : 16}
          color={PlutoTheme.colors.textSecondary}
          strokeWidth={1.75}
        />
      </Pressable>

      {inlineMenu && open ? (
        <View style={styles.inlineMenu}>
          {options.map((option, idx) => {
            const active = option === value;
            return (
              <View key={option}>
                {idx > 0 ? <Divider /> : null}
                <Pressable
                  onPress={() => handleSelect(option)}
                  style={[styles.inlineItem, active && styles.menuItemActive]}
                >
                  <Text
                    style={[
                      styles.inlineItemText,
                      active && styles.menuItemTextActive,
                    ]}
                  >
                    {option}
                  </Text>
                  {active ? <View style={styles.activeDot} /> : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}

      {!inlineMenu ? (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <View style={styles.menuCard}>
              <Text style={styles.menuTitle}>{menuTitle}</Text>
              {options.map((option) => {
                const active = option === value;
                return (
                  <Pressable
                    key={option}
                    onPress={() => handleSelect(option)}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: active }}
                    style={[styles.menuItem, active && styles.menuItemActive]}
                  >
                    <Text
                      style={[
                        styles.menuItemText,
                        active && styles.menuItemTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                    {active ? <View style={styles.activeDot} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stacked: {
    gap: 6,
  },
  label: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    textTransform: 'uppercase',
    color: PlutoTheme.colors.textSecondary,
  },
  trigger: {
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.glassFill,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: PlutoTheme.radii.full,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stackedTrigger: {
    overflow: 'hidden',
    height: 46,
    backgroundColor: PlutoTheme.colors.glassFill,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  triggerText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textPrimary,
  },
  stackedTriggerText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  inlineMenu: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderRadius: 12,
    overflow: 'hidden',
  },
  inlineItem: {
    minHeight: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineItemText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  pressed: {
    opacity: 0.75,
  },
  backdrop: {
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
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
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
});
