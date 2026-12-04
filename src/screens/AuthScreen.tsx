import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { PlutoLogo } from '@/components/ui/PlutoLogo';
import { SegmentedTabs } from '@/components/ui/SegmentedTabs';
import { useUser } from '@/hooks/useUser';
import { PlutoTheme } from '@/theme/tokens';

const AUTH_MODES = ['Create Account', 'Sign In'] as const;
type AuthMode = (typeof AUTH_MODES)[number];

export function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { signUp, signIn, wipeLocalData } = useUser();

  const [mode, setMode] = useState<AuthMode>('Create Account');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSignUp = async () => {
    const cleanName = name.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setError('Enter your name');
      return;
    }
    if (cleanUsername.length < 3) {
      setError('Username must be at least 3 characters');
      return;
    }
    if (!cleanEmail.includes('@')) {
      setError('Enter a valid email address');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await signUp({
        name: cleanName,
        username: cleanUsername,
        email: cleanEmail,
        phone: phone.trim() || null,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('UNIQUE constraint failed')) {
        setError('Email, username, or phone already exists on this device');
      } else {
        setError('Could not create local profile');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignIn = async () => {
    const clean = identifier.trim();
    if (!clean) {
      setError('Enter your email or username');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const ok = await signIn(clean);
      if (!ok) {
        setError('No local account found. Switch to Create Account.');
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top, 24) + 24,
              paddingBottom: Math.max(insets.bottom, 24) + 24,
            },
          ]}
        >
          <View style={styles.brandBlock}>
            <PlutoLogo size={48} />
            <Text style={styles.title}>PLUTO</Text>
            <Text style={styles.subtitle}>
              Private, on-device personal wealth ledger
            </Text>
          </View>

          <SegmentedTabs
            options={AUTH_MODES}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError('');
            }}
          />

          <GlassCard contentStyle={styles.card}>
            {mode === 'Create Account' ? (
              <>
                <View style={styles.field}>
                  <Text style={styles.label}>NAME</Text>
                  <TextInput
                    value={name}
                    onChangeText={(v) => {
                      setName(v);
                      if (error) setError('');
                    }}
                    placeholder="Abhiram"
                    placeholderTextColor={PlutoTheme.colors.textSecondary}
                    style={styles.input}
                  />
                </View>
                <Divider />
                <View style={styles.field}>
                  <Text style={styles.label}>USERNAME</Text>
                  <TextInput
                    value={username}
                    onChangeText={(v) => {
                      setUsername(v.replace(/\s+/g, ''));
                      if (error) setError('');
                    }}
                    autoCapitalize="none"
                    placeholder="abhiram"
                    placeholderTextColor={PlutoTheme.colors.textSecondary}
                    style={styles.input}
                  />
                </View>
                <Divider />
                <View style={styles.field}>
                  <Text style={styles.label}>EMAIL</Text>
                  <TextInput
                    value={email}
                    onChangeText={(v) => {
                      setEmail(v);
                      if (error) setError('');
                    }}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="you@example.com"
                    placeholderTextColor={PlutoTheme.colors.textSecondary}
                    style={styles.input}
                  />
                </View>
                <Divider />
                <View style={styles.field}>
                  <Text style={styles.label}>PHONE (OPTIONAL)</Text>
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder="+91 98765 43210"
                    placeholderTextColor={PlutoTheme.colors.textSecondary}
                    style={styles.input}
                  />
                </View>
              </>
            ) : (
              <View style={styles.field}>
                <Text style={styles.label}>EMAIL OR USERNAME</Text>
                <TextInput
                  value={identifier}
                  onChangeText={(v) => {
                    setIdentifier(v);
                    if (error) setError('');
                  }}
                  autoCapitalize="none"
                  placeholder="abhiram or you@example.com"
                  placeholderTextColor={PlutoTheme.colors.textSecondary}
                  style={styles.input}
                />
              </View>
            )}
          </GlassCard>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            onPress={mode === 'Create Account' ? handleSignUp : handleSignIn}
            disabled={submitting}
            style={({ pressed }) => [
              styles.ctaBtn,
              submitting && styles.ctaDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.ctaText}>
              {submitting
                ? 'Please wait...'
                : mode === 'Create Account'
                  ? 'Create local profile'
                  : 'Sign in'}
            </Text>
          </Pressable>

          <Text style={styles.footerNote}>
            Stored locally in encrypted-ready SQLite. No cloud sync yet.
          </Text>

          {__DEV__ ? (
            <Pressable
              onPress={() => {
                void Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Warning
                );
                void wipeLocalData();
                setError('');
              }}
              hitSlop={10}
              style={({ pressed }) => [
                styles.devWipeBtn,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.devWipeText}>
                DEV: Wipe all local SQLite data
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    gap: 20,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  title: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 24,
    letterSpacing: 3,
    color: PlutoTheme.colors.textPrimary,
  },
  subtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    paddingVertical: 6,
  },
  field: {
    paddingVertical: 12,
    gap: 6,
  },
  label: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  input: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 2,
  },
  errorText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.red,
    textAlign: 'center',
  },
  ctaBtn: {
    height: 52,
    borderRadius: 12,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: {
    opacity: 0.5,
  },
  ctaText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 15,
    color: PlutoTheme.colors.textOnGreen,
  },
  footerNote: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
  devWipeBtn: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  devWipeText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.red,
  },
  pressed: {
    opacity: 0.8,
  },
});
