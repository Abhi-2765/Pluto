import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Trash2 } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { PlutoTheme } from '@/theme/tokens';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Centered glassmorphic confirmation dialog for destructive or critical actions. */
export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const accentColor = destructive
    ? PlutoTheme.colors.red
    : PlutoTheme.colors.green;

  const handleConfirm = () => {
    void Haptics.notificationAsync(
      destructive
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success
    );
    onConfirm();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onCancel}
          accessibilityLabel={cancelLabel}
        >
          <BlurView
            intensity={18}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        </Pressable>

        <View style={styles.card}>
          <BlurView
            intensity={36}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.content}>
            <View style={styles.headerRow}>
              <Trash2 size={20} color={accentColor} strokeWidth={1.75} />
              <Text style={styles.title}>{title}</Text>
            </View>
            <Text style={styles.message}>{message}</Text>
          </View>

          <Divider />

          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                onCancel();
              }}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>

            <View style={styles.verticalDivider} />

            <Pressable
              onPress={handleConfirm}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              style={({ pressed }) => [
                styles.actionBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.confirmText, { color: accentColor }]}>
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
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
    maxWidth: 340,
    overflow: 'hidden',
    backgroundColor: 'rgba(22, 22, 24, 0.78)',
    borderRadius: PlutoTheme.radii.glass,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
  },
  content: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 17,
    lineHeight: 22,
    color: PlutoTheme.colors.textPrimary,
    flexShrink: 1,
  },
  message: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    lineHeight: PlutoTheme.typography.secondary.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 52,
  },
  actionBtn: {
    flex: 1,
    minHeight: PlutoTheme.spacing.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  verticalDivider: {
    width: 1,
    backgroundColor: PlutoTheme.colors.hairline,
  },
  cancelText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  confirmText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
  },
  pressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
});
