import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Delete, Eye, Lock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlutoLogo } from '@/components/ui/PlutoLogo';
import { useHideBalances } from '@/hooks/useHideBalances';
import { useUser } from '@/hooks/useUser';
import { PlutoTheme } from '@/theme/tokens';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

/** Full-screen PIN overlay for App Lock and revealing hidden balances. */
export function PinLockOverlay() {
  const insets = useSafeAreaInsets();
  const { user, isLocked, unlockWithPin, verifyCurrentPin } = useUser();
  const { revealPromptOpen, completeReveal, cancelReveal } = useHideBalances();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const isRevealMode = !isLocked && revealPromptOpen;
  const visible = Boolean(user) && (isLocked || revealPromptOpen);

  useEffect(() => {
    if (!visible) {
      setPin('');
      setError('');
    }
  }, [visible]);

  if (!user || !visible) return null;

  if (isRevealMode && !user.pin_hash) {
    return (
      <View
        style={[
          styles.overlay,
          styles.noPinOverlay,
          {
            paddingTop: Math.max(insets.top, 24) + 32,
            paddingBottom: Math.max(insets.bottom, 24) + 24,
          },
        ]}
      >
        <View style={styles.header}>
          <PlutoLogo size={40} />
          <View style={styles.titleRow}>
            <Eye size={16} color={PlutoTheme.colors.green} strokeWidth={1.75} />
            <Text style={styles.title}>Reveal Balances</Text>
          </View>
          <Text style={styles.noPinSubtitle}>
            No 4-digit PIN is set yet. Set one in Profile → Security to protect
            hidden balances.
          </Text>
        </View>

        <View style={styles.noPinActions}>
          <Pressable
            onPress={() => {
              void Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              completeReveal();
            }}
            accessibilityRole="button"
            accessibilityLabel="Reveal balances"
            style={({ pressed }) => [
              styles.primaryBtn,
              pressed && styles.btnPressed,
            ]}
          >
            <Text style={styles.primaryBtnText}>Reveal balances</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              cancelReveal();
            }}
            accessibilityRole="button"
            accessibilityLabel="Keep balances hidden"
            style={({ pressed }) => [
              styles.cancelBtn,
              pressed && styles.btnPressed,
            ]}
          >
            <Text style={styles.cancelBtnText}>Keep hidden</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4) return;
    void Haptics.selectionAsync();
    const next = pin + digit;
    setPin(next);
    setError('');

    if (next.length === 4) {
      const ok = isRevealMode
        ? await verifyCurrentPin(next)
        : await unlockWithPin(next);
      if (ok) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setPin('');
        if (isRevealMode) {
          completeReveal();
        }
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError('Incorrect PIN');
        setPin('');
      }
    }
  };

  const handleBackspace = () => {
    if (pin.length === 0) return;
    void Haptics.selectionAsync();
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  return (
    <View
      style={[
        styles.overlay,
        {
          paddingTop: Math.max(insets.top, 24) + 32,
          paddingBottom: Math.max(insets.bottom, 24) + 24,
        },
      ]}
    >
      <View style={styles.header}>
        <PlutoLogo size={40} />
        <View style={styles.titleRow}>
          {isRevealMode ? (
            <Eye size={16} color={PlutoTheme.colors.green} strokeWidth={1.75} />
          ) : (
            <Lock size={16} color={PlutoTheme.colors.green} strokeWidth={1.75} />
          )}
          <Text style={styles.title}>
            {isRevealMode ? 'Reveal Balances' : 'Pluto Locked'}
          </Text>
        </View>
        <Text style={styles.subtitle}>
          {isRevealMode
            ? 'Enter 4-digit PIN to show balances'
            : `Enter 4-digit PIN for @${user.username}`}
        </Text>
      </View>

      <View style={styles.dotsRow}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length && styles.dotFilled,
              error ? styles.dotError : null,
            ]}
          />
        ))}
      </View>

      <Text style={styles.errorText}>{error || ' '}</Text>

      <View style={styles.keypad}>
        {DIGITS.map((d) => (
          <Pressable
            key={d}
            onPress={() => void handleDigit(d)}
            accessibilityRole="button"
            accessibilityLabel={`Digit ${d}`}
            style={({ pressed }) => [
              styles.key,
              pressed && styles.keyPressed,
            ]}
          >
            <Text style={styles.keyText}>{d}</Text>
          </Pressable>
        ))}

        <View style={styles.keySpacer} />

        <Pressable
          onPress={() => void handleDigit('0')}
          accessibilityRole="button"
          accessibilityLabel="Digit 0"
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
        >
          <Text style={styles.keyText}>0</Text>
        </Pressable>

        <Pressable
          onPress={handleBackspace}
          accessibilityRole="button"
          accessibilityLabel="Backspace"
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
        >
          <Delete
            size={20}
            color={PlutoTheme.colors.textSecondary}
            strokeWidth={1.75}
          />
        </Pressable>
      </View>

      {isRevealMode ? (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setPin('');
            setError('');
            cancelReveal();
          }}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          style={({ pressed }) => [
            styles.cancelBtn,
            pressed && styles.btnPressed,
          ]}
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 999,
    backgroundColor: PlutoTheme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
  },
  noPinOverlay: {
    justifyContent: 'center',
    gap: PlutoTheme.spacing.xl,
  },
  header: {
    alignItems: 'center',
    gap: 10,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 20,
    color: PlutoTheme.colors.textPrimary,
  },
  subtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  noPinSubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    lineHeight: 20,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  noPinActions: {
    width: '100%',
    maxWidth: 280,
    gap: 12,
    alignItems: 'center',
  },
  primaryBtn: {
    width: '100%',
    minHeight: PlutoTheme.spacing.minTouchTarget,
    borderRadius: PlutoTheme.radii.sm,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: PlutoTheme.typography.body.fontSize,
    color: PlutoTheme.colors.textOnGreen,
  },
  cancelBtn: {
    minHeight: PlutoTheme.spacing.minTouchTarget,
    paddingHorizontal: PlutoTheme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: PlutoTheme.typography.secondary.fontSize,
    color: PlutoTheme.colors.textSecondary,
  },
  btnPressed: {
    opacity: 0.7,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 18,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: PlutoTheme.radii.full,
    borderWidth: 1.5,
    borderColor: PlutoTheme.colors.glassBorder,
    backgroundColor: 'transparent',
  },
  dotFilled: {
    backgroundColor: PlutoTheme.colors.green,
    borderColor: PlutoTheme.colors.green,
  },
  dotError: {
    borderColor: PlutoTheme.colors.red,
  },
  errorText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.red,
    height: 18,
  },
  keypad: {
    width: 264,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: PlutoTheme.radii.full,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyPressed: {
    backgroundColor: PlutoTheme.colors.surfaceHigh,
  },
  keySpacer: {
    width: 72,
    height: 72,
  },
  keyText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 24,
    color: PlutoTheme.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
