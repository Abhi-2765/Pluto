import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Pencil,
  Play,
  Plus,
  Repeat,
  SkipForward,
  Trash2,
} from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';
import type { InvestmentItem, SipStatus } from '@/types/finance';

interface HoldingSipSectionProps {
  holding: InvestmentItem;
  sipStatus: SipStatus;
  sipStatusColor: string;
  sipStatusLabel: string;
  onOpenSipModal: () => void;
  onSetSipStatus: (status: SipStatus) => void;
  onConfirmStopSip: () => void;
}

export function HoldingSipSection({
  holding,
  sipStatus,
  sipStatusColor,
  sipStatusLabel,
  onOpenSipModal,
  onSetSipStatus,
  onConfirmStopSip,
}: HoldingSipSectionProps) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>RECURRING SIP</Text>

      {holding.isSip ? (
        <View style={styles.sipBox}>
          <View style={styles.sipTop}>
            <View style={styles.sipTopLeft}>
              <AmountText
                amount={holding.sipAmount ?? 0}
                style={styles.sipAmount}
              />
              <Text style={styles.sipFreq}>
                / {(holding.sipFrequency ?? 'Monthly').toLowerCase()}
              </Text>
            </View>

            <Text style={[styles.sipStatus, { color: sipStatusColor }]}>
              {sipStatusLabel}
            </Text>
          </View>

          <Divider />

          <View style={styles.sipActions}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                onOpenSipModal();
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit SIP"
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}
            >
              <Pencil
                size={14}
                color={PlutoTheme.colors.textPrimary}
                strokeWidth={1.75}
              />
              <Text style={styles.actionTextPrimary}>Edit SIP</Text>
            </Pressable>

            {sipStatus === 'Active' ? (
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  onSetSipStatus('Skipped');
                }}
                accessibilityRole="button"
                accessibilityLabel="Skip next SIP"
                style={({ pressed }) => [
                  styles.actionBtn,
                  pressed && styles.pressed,
                ]}
              >
                <SkipForward
                  size={14}
                  color={PlutoTheme.colors.amber}
                  strokeWidth={1.75}
                />
                <Text
                  style={[styles.actionText, { color: PlutoTheme.colors.amber }]}
                >
                  Skip next
                </Text>
              </Pressable>
            ) : null}

            {sipStatus === 'Skipped' ? (
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  onSetSipStatus('Active');
                }}
                accessibilityRole="button"
                accessibilityLabel="Resume SIP"
                style={({ pressed }) => [
                  styles.actionBtn,
                  styles.resumeBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Play
                  size={14}
                  color={PlutoTheme.colors.green}
                  strokeWidth={1.75}
                />
                <Text
                  style={[styles.actionText, { color: PlutoTheme.colors.green }]}
                >
                  Resume
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                onConfirmStopSip();
              }}
              accessibilityRole="button"
              accessibilityLabel="Stop SIP"
              style={({ pressed }) => [
                styles.actionBtn,
                styles.stopBtn,
                pressed && styles.pressed,
              ]}
            >
              <Trash2
                size={14}
                color={PlutoTheme.colors.red}
                strokeWidth={1.75}
              />
              <Text style={[styles.actionText, { color: PlutoTheme.colors.red }]}>
                Stop SIP
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            onOpenSipModal();
          }}
          accessibilityRole="button"
          accessibilityLabel="Setup recurring SIP"
          style={({ pressed }) => [
            styles.setupSipBtn,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.setupSipLeft}>
            <Repeat
              size={18}
              color={PlutoTheme.colors.textSecondary}
              strokeWidth={1.75}
            />
            <Text style={styles.setupSipText}>Setup recurring SIP</Text>
          </View>
          <Plus
            size={18}
            color={PlutoTheme.colors.green}
            strokeWidth={1.75}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: PlutoTheme.spacing.sm,
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.sectionLabel.fontSize,
    lineHeight: PlutoTheme.typography.sectionLabel.lineHeight,
    letterSpacing: PlutoTheme.typography.sectionLabel.letterSpacing,
    color: PlutoTheme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  sipBox: {
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    padding: PlutoTheme.spacing.md,
    gap: 12,
  },
  sipTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  sipTopLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  sipAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 20,
    lineHeight: 26,
    color: PlutoTheme.colors.textPrimary,
  },
  sipFreq: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  sipStatus: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
  },
  sipActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  resumeBtn: {
    borderColor: 'rgba(0, 229, 122, 0.35)',
    backgroundColor: 'rgba(0, 229, 122, 0.08)',
  },
  stopBtn: {
    borderColor: 'rgba(255, 77, 77, 0.25)',
    backgroundColor: 'rgba(255, 77, 77, 0.06)',
  },
  actionTextPrimary: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textPrimary,
  },
  actionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  setupSipBtn: {
    minHeight: 54,
    paddingHorizontal: 16,
    backgroundColor: '#0E0E10',
    borderWidth: 1,
    borderColor: '#1F1F21',
    borderRadius: PlutoTheme.radii.glass,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  setupSipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  setupSipText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
