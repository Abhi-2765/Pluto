import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { PlutoTheme } from '@/theme/tokens';

interface PlutoLogoProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function PlutoLogo({ size = 26, style }: PlutoLogoProps) {
  const uid = useId().replace(/:/g, '');
  const metalId = `plutoMetal-${uid}`;
  const bgId = `plutoBg-${uid}`;

  return (
    <View
      accessibilityLabel="Pluto logo"
      style={[
        styles.wrapper,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={bgId} cx="50%" cy="38%" r="60%">
            <Stop offset="0%" stopColor="#16161A" />
            <Stop offset="100%" stopColor="#080808" />
          </RadialGradient>
          <LinearGradient id={metalId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="28%" stopColor="#D4D8E0" />
            <Stop offset="55%" stopColor="#949BA7" />
            <Stop offset="80%" stopColor="#E4E7ED" />
            <Stop offset="100%" stopColor="#A6ADB9" />
          </LinearGradient>
        </Defs>

        {/* Deep dark disc */}
        <Circle cx={50} cy={50} r={49} fill={`url(#${bgId})`} />

        {/* Outer metallic ring */}
        <Circle
          cx={50}
          cy={50}
          r={43.5}
          fill="none"
          stroke={`url(#${metalId})`}
          strokeWidth={4}
        />

        {/* Left & right crossbar bridges into P and O */}
        <Line
          x1={6.5}
          y1={50}
          x2={18}
          y2={50}
          stroke={`url(#${metalId})`}
          strokeWidth={4}
          strokeLinecap="butt"
        />
        <Line
          x1={82}
          y1={50}
          x2={93.5}
          y2={50}
          stroke={`url(#${metalId})`}
          strokeWidth={4}
          strokeLinecap="butt"
        />

        {/* Centered PLUTO wordmark */}
        <SvgText
          x={50}
          y={57}
          fill={`url(#${metalId})`}
          fontFamily={PlutoTheme.typography.fontFamily.bold}
          fontWeight="bold"
          fontSize={19.5}
          letterSpacing={1.2}
          textAnchor="middle"
        >
          PLUTO
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    backgroundColor: PlutoTheme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
