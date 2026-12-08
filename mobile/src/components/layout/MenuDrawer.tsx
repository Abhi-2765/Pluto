import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { type Href, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Calendar,
  ChevronRight,
  CreditCard,
  Landmark,
  User,
  UserCheck,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Divider } from '@/components/ui/Divider';
import { useMenuDrawer } from '@/hooks/useMenuDrawer';
import { PlutoTheme } from '@/theme/tokens';

const DRAWER_WIDTH = Math.round(Dimensions.get('window').width * 0.78);

interface DrawerItem {
  label: string;
  route: Href;
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

const ACCOUNT_ITEMS: DrawerItem[] = [
  { label: 'Bank accounts', route: '/bank-accounts', Icon: Landmark },
  { label: 'Credit cards', route: '/credit-cards', Icon: CreditCard },
  { label: 'Loans & installments', route: '/loans', Icon: Calendar },
  { label: 'Lending & splits', route: '/lending', Icon: UserCheck },
];

const PREFERENCE_ITEMS: DrawerItem[] = [
  { label: 'Profile', route: '/profile', Icon: User },
];

export function MenuDrawer() {
  const { isOpen, closeMenu } = useMenuDrawer();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(DRAWER_WIDTH)).current;

  useEffect(() => {
    if (isOpen) {
      slideAnim.setValue(DRAWER_WIDTH);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [isOpen, slideAnim]);

  const handleNavigate = (route: Href) => {
    void Haptics.selectionAsync();
    closeMenu();
    router.push(route);
  };

  const renderRow = (item: DrawerItem) => {
    const { Icon, label, route } = item;
    return (
      <Pressable
        key={label}
        onPress={() => handleNavigate(route)}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.rowLeft}>
          <Icon
            size={20}
            color={PlutoTheme.colors.textSecondary}
            strokeWidth={1.75}
          />
          <Text style={styles.rowLabel} numberOfLines={1}>
            {label}
          </Text>
        </View>
        <ChevronRight
          size={16}
          color={PlutoTheme.colors.textSecondary}
          strokeWidth={1.75}
        />
      </Pressable>
    );
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeMenu}
    >
      <View style={styles.overlay}>
        <Pressable
          style={[StyleSheet.absoluteFill, styles.scrim]}
          onPress={closeMenu}
          accessibilityLabel="Close menu"
        >
          <BlurView
            intensity={28}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        </Pressable>

        <Animated.View
          style={[
            styles.drawer,
            {
              width: DRAWER_WIDTH,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <BlurView
            intensity={50}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.drawerInner, { paddingTop: insets.top }]}>
            {/* Header — Close button only, no app name */}
            <View style={styles.header}>
              <Pressable
                onPress={closeMenu}
                accessibilityRole="button"
                accessibilityLabel="Close menu"
                style={({ pressed }) => [
                  styles.closeBtn,
                  pressed && styles.pressed,
                ]}
              >
                <X
                  size={20}
                  color={PlutoTheme.colors.textSecondary}
                  strokeWidth={1.75}
                />
              </Pressable>
            </View>
            <Divider />

            {/* Body */}
            <ScrollView
              style={styles.body}
              contentContainerStyle={[
                styles.bodyContent,
                { paddingBottom: Math.max(insets.bottom, 24) },
              ]}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>ACCOUNTS &amp; LIABILITIES</Text>
                {ACCOUNT_ITEMS.map((item) => (
                  <View key={item.label}>
                    {renderRow(item)}
                    <Divider />
                  </View>
                ))}
              </View>

              <View style={styles.section}>
                <Text style={styles.sectionLabel}>PREFERENCES</Text>
                {PREFERENCE_ITEMS.map((item) => (
                  <View key={item.label}>
                    {renderRow(item)}
                    <Divider />
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  scrim: {
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
  },
  drawer: {
    height: '100%',
    backgroundColor: 'rgba(16, 16, 18, 0.90)',
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.10)',
    overflow: 'hidden',
  },
  drawerInner: {
    flex: 1,
  },
  header: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: PlutoTheme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  closeBtn: {
    width: PlutoTheme.spacing.minTouchTarget,
    height: PlutoTheme.spacing.minTouchTarget,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    paddingHorizontal: PlutoTheme.spacing.screenPadding,
    paddingVertical: PlutoTheme.spacing.lg,
    gap: PlutoTheme.spacing.lg,
  },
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
  pressed: {
    opacity: 0.7,
  },
});
