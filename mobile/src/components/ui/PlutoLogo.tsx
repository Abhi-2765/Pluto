import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';

import { PlutoTheme } from '@/theme/tokens';

interface PlutoLogoProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function PlutoLogo({ size = 26, style }: PlutoLogoProps) {
  return (
    <View
      style={[
        styles.wrapper,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      <Image
        source={require('../../../assets/images/pluto-logo.png')}
        style={{ width: size, height: size }}
        contentFit="cover"
        accessibilityLabel="Pluto logo"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.canvas,
  },
});
