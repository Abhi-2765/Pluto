import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

export interface ProfileMenuRowItem {
  id: string;
  label: string;
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

interface ProfileMenuSectionProps {
  title: string;
  items: ProfileMenuRowItem[];
  onPressItem: (id: string) => void;
}

export function ProfileMenuSection({
  title,
  items,
  onPressItem,
}: ProfileMenuSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <View>
        {items.map((item) => {
          const { Icon } = item;
          return (
            <View key={item.id}>
              <Pressable
                onPress={() => onPressItem(item.id)}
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
}

const styles = StyleSheet.create({
  section: {},
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
    marginBottom: PlutoTheme.spacing.sm,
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
});
