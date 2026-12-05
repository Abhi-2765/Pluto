import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';

import { Divider } from '@/components/ui/Divider';
import { useUser } from '@/hooks/useUser';
import { PlutoTheme } from '@/theme/tokens';

interface PinModalProps {
  visible: boolean;
  onClose: () => void;
  onPinSaved?: () => void;
}

export function PinModal({ visible, onClose, onPinSaved }: PinModalProps) {
  const { user, setPin, verifyCurrentPin } = useUser();
  const hasExistingPin = Boolean(user?.pin_hash);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setError('');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSave = async () => {
    setError('');
    if (hasExistingPin) {
      if (currentPin.length !== 4) {
        setError('Enter your current 4-digit PIN.');
        return;
      }
      const valid = await verifyCurrentPin(currentPin);
      if (!valid) {
        setError('Current PIN is incorrect.');
        return;
      }
    }

    if (!/^\d{4}$/.test(newPin)) {
      setError('New PIN must be exactly 4 digits.');
      return;
    }

    if (newPin !== confirmPin) {
      setError('PINs do not match.');
      return;
    }

    setSaving(true);
    try {
      await setPin(newPin);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      reset();
      onPinSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={handleClose}
          accessibilityLabel="Close"
        >
          <BlurView intensity={18} tint="dark" style={StyleSheet.absoluteFill} />
        </Pressable>

        <View style={styles.card}>
          <BlurView intensity={36} tint="dark" style={StyleSheet.absoluteFill} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {hasExistingPin ? 'Change PIN' : 'Set 4-Digit PIN'}
            </Text>
            <Pressable
              onPress={handleClose}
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

          <View style={styles.body}>
            {hasExistingPin && (
              <View style={styles.field}>
                <Text style={styles.label}>CURRENT PIN</Text>
                <TextInput
                  value={currentPin}
                  onChangeText={setCurrentPin}
                  keyboardType="number-pad"
                  secureTextEntry
                  maxLength={4}
                  placeholder="••••"
                  placeholderTextColor={PlutoTheme.colors.textSecondary}
                  style={styles.input}
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.label}>NEW PIN</Text>
              <TextInput
                value={newPin}
                onChangeText={setNewPin}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                placeholder="4 digits"
                placeholderTextColor={PlutoTheme.colors.textSecondary}
                style={styles.input}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>CONFIRM PIN</Text>
              <TextInput
                value={confirmPin}
                onChangeText={setConfirmPin}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                placeholder="Repeat 4 digits"
                placeholderTextColor={PlutoTheme.colors.textSecondary}
                style={styles.input}
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              onPress={() => void handleSave()}
              disabled={saving}
              style={({ pressed }) => [
                styles.cta,
                (saving || pressed) && styles.pressed,
              ]}
            >
              <Text style={styles.ctaText}>
                {saving ? 'Saving...' : 'Save PIN'}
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
  body: {
    padding: PlutoTheme.spacing.screenPadding,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    borderRadius: PlutoTheme.radii.sm,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
    letterSpacing: 4,
  },
  errorText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.red,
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
});
