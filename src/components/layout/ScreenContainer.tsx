import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { AddButton } from '@/components/layout/AddButton';
import { PlutoTheme } from '@/theme/tokens';

interface ScreenContainerProps {
  children: React.ReactNode;
  edges?: Edge[];
  style?: ViewStyle;
  showFloatingAdd?: boolean;
  onAddPress?: (actionId: string) => void;
}

export function ScreenContainer({
  children,
  edges = ['top'],
  style,
  showFloatingAdd = false,
  onAddPress,
}: ScreenContainerProps) {
  return (
    <SafeAreaView edges={edges} style={[styles.root, style]}>
      <View style={styles.inner}>
        {children}
        {showFloatingAdd ? <AddButton floating onPress={onAddPress} /> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PlutoTheme.colors.canvas,
  },
  inner: {
    flex: 1,
  },
});
