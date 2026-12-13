import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Divider } from '@/components/ui/Divider';
import { GlassCard } from '@/components/ui/GlassCard';
import { PlutoTheme } from '@/theme/tokens';
import type { DbUser } from '@/types/users';

interface ProfileHeroCardProps {
  user: DbUser | null;
  lastBackupAt: number | null;
}

function formatBackupTime(ts: number | null): string {
  if (!ts) return 'No encrypted backup yet';
  return `Backed up · ${new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function ProfileHeroCard({ user, lastBackupAt }: ProfileHeroCardProps) {
  return (
    <View style={styles.heroWrap}>
      <Svg
        width="100%"
        height="100%"
        style={styles.heroGlow}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="profileGlow" cx="25%" cy="35%" r="68%">
            <Stop offset="0%" stopColor="#00E57A" stopOpacity="0.10" />
            <Stop offset="100%" stopColor="#00E57A" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#profileGlow)" />
      </Svg>

      <GlassCard contentStyle={styles.profileCard}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.name ?? 'P').slice(0, 1).toUpperCase()}
            </Text>
          </View>
          <View style={styles.profileMeta}>
            <Text style={styles.profileName} numberOfLines={1}>
              {user?.name ?? 'Local User'}
            </Text>
            <Text style={styles.profileSubtitle} numberOfLines={1}>
              {user
                ? `@${user.username} · ID ${user.public_id}`
                : 'Local profile · stored on this device'}
            </Text>
          </View>
        </View>

        <Divider />

        <View style={styles.backupRow}>
          <View
            style={[
              styles.statusDot,
              !lastBackupAt && styles.statusDotWarn,
            ]}
          />
          <Text style={styles.backupText}>
            {formatBackupTime(lastBackupAt)}
          </Text>
        </View>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    position: 'relative',
  },
  heroGlow: {
    position: 'absolute',
    top: -18,
    left: -18,
    right: -18,
    bottom: -18,
  },
  profileCard: {
    gap: PlutoTheme.spacing.md,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PlutoTheme.spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 18,
    color: PlutoTheme.colors.textPrimary,
  },
  profileMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  profileName: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    lineHeight: 24,
    color: PlutoTheme.colors.textPrimary,
  },
  profileSubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.caption.fontSize,
    lineHeight: PlutoTheme.typography.caption.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
  backupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PlutoTheme.spacing.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: PlutoTheme.colors.green,
  },
  statusDotWarn: {
    backgroundColor: PlutoTheme.colors.amber,
  },
  backupText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: PlutoTheme.typography.caption.fontSize,
    lineHeight: PlutoTheme.typography.caption.lineHeight,
    color: PlutoTheme.colors.textSecondary,
  },
});
