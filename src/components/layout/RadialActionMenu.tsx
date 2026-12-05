import React, { useEffect } from 'react';
import {
  BackHandler,
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Image, type ImageSource } from 'expo-image';
import Svg, { Line, Path } from 'react-native-svg';

import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { PlutoTheme } from '@/theme/tokens';
import type { CategoryIconName } from '@/types/finance';

export function getArcMetrics(count: number) {
  'worklet';
  const isPlan = count <= 2;
  const arcRadius = isPlan ? 128 : 146;
  const nodeRadius = 28;
  // Arrow stops 6px before the node icon circle so it never crosses icons or circumference
  const maxArrowLength = arcRadius - nodeRadius - 6;
  const minSelectDistance = maxArrowLength * 0.5;
  return { arcRadius, nodeRadius, maxArrowLength, minSelectDistance };
}

const AnimatedLine = Animated.createAnimatedComponent(Line);

export interface RadialOption {
  id: string;
  label: string;
  color: string;
  emoji?: string;
  image?: ImageSource;
  iconName?: CategoryIconName;
  Icon?: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

export interface NodePosition {
  x: number;
  y: number;
  angleDeg: number;
}

export function getRadialNodePositions(
  count: number,
  originX: number,
  originY: number
): NodePosition[] {
  'worklet';
  if (count === 0) return [];
  const { arcRadius } = getArcMetrics(count);
  const startDeg = count <= 2 ? -125 : -168;
  const endDeg = count <= 2 ? -55 : -12;
  const step = count > 1 ? (endDeg - startDeg) / (count - 1) : 0;

  const result: NodePosition[] = [];
  for (let i = 0; i < count; i++) {
    const angleDeg = startDeg + step * i;
    const rad = (angleDeg * Math.PI) / 180;
    result.push({
      x: originX + arcRadius * Math.cos(rad),
      y: originY + arcRadius * Math.sin(rad),
      angleDeg,
    });
  }
  return result;
}

interface RadialActionMenuProps {
  visible: boolean;
  options: RadialOption[];
  originX: number;
  originY: number;
  openProgress: SharedValue<number>;
  isOpenSv: SharedValue<number>;
  activeIndexSv: SharedValue<number>;
  fingerX: SharedValue<number>;
  fingerY: SharedValue<number>;
  hasPointer: SharedValue<boolean>;
  onSelect: (optionId: string) => void;
  onClose: () => void;
}

export function RadialActionMenu({
  visible,
  options,
  originX,
  originY,
  openProgress,
  isOpenSv,
  activeIndexSv,
  fingerX,
  fingerY,
  hasPointer,
  onSelect,
  onClose,
}: RadialActionMenuProps) {
  const { width, height } = Dimensions.get('window');
  const { nodeRadius, maxArrowLength } = getArcMetrics(options.length);

  const positions = getRadialNodePositions(options.length, originX, originY);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  const containerAnimStyle = useAnimatedStyle(() => ({
    opacity: openProgress.value,
  }));

  const arrowTip = useDerivedValue(() => {
    if (!hasPointer.value || isOpenSv.value === 0) {
      return { x: originX, y: originY, len: 0, angle: 0 };
    }
    const dx = fingerX.value - originX;
    const dy = Math.min(fingerY.value - originY, 0);
    const rawLen = Math.hypot(dx, dy);
    const clampedLen = Math.min(rawLen, maxArrowLength);
    if (rawLen < 1) {
      return { x: originX, y: originY, len: 0, angle: 0 };
    }
    const ux = dx / rawLen;
    const uy = dy / rawLen;
    return {
      x: originX + ux * clampedLen,
      y: originY + uy * clampedLen,
      len: clampedLen,
      angle: Math.atan2(uy, ux),
    };
  });

  const lineProps = useAnimatedProps(() => {
    const { x, y, len } = arrowTip.value;
    return {
      x2: x,
      y2: y,
      opacity: len > 10 ? 1 : 0,
    };
  });

  const arrowHeadStyle = useAnimatedStyle(() => {
    const { x, y, len, angle } = arrowTip.value;
    return {
      opacity: len > 16 ? 1 : 0,
      transform: [
        { translateX: x - 14 },
        { translateY: y - 14 },
        { rotate: `${angle}rad` },
      ],
    };
  });

  if (options.length === 0) {
    return null;
  }

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[StyleSheet.absoluteFill, styles.container, containerAnimStyle]}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel="Close action menu"
      />

      {/* Glowy Golden Line from Exact Center of Add Button */}
      <Svg
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <AnimatedLine
          x1={originX}
          y1={originY}
          x2={originX}
          y2={originY}
          stroke="#E8C468"
          strokeOpacity={0.18}
          strokeWidth={16}
          strokeLinecap="round"
          animatedProps={lineProps}
        />
        <AnimatedLine
          x1={originX}
          y1={originY}
          x2={originX}
          y2={originY}
          stroke="#E8C468"
          strokeOpacity={0.48}
          strokeWidth={6}
          strokeLinecap="round"
          animatedProps={lineProps}
        />
        <AnimatedLine
          x1={originX}
          y1={originY}
          x2={originX}
          y2={originY}
          stroke="#FFF6D6"
          strokeWidth={2.2}
          strokeLinecap="round"
          animatedProps={lineProps}
        />
      </Svg>

      {/* UI-thread Rotating Golden Arrowhead */}
      <Animated.View
        pointerEvents="none"
        style={[styles.arrowHeadWrap, arrowHeadStyle]}
      >
        <Svg width={28} height={28} viewBox="0 0 28 28">
          <Path
            d="M 5 7 L 16 14 L 5 21"
            fill="none"
            stroke="#E8C468"
            strokeOpacity={0.48}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M 5 7 L 16 14 L 5 21"
            fill="none"
            stroke="#FFF6D6"
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>

      {/* Pre-mounted Radial Nodes — zero mount lag on touch */}
      {options.map((opt, idx) => {
        const pos = positions[idx];
        return (
          <RadialNode
            key={opt.id}
            option={opt}
            index={idx}
            originX={originX}
            originY={originY}
            targetX={pos.x}
            targetY={pos.y}
            nodeSize={nodeRadius * 2}
            openProgress={openProgress}
            activeIndexSv={activeIndexSv}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onSelect(opt.id);
            }}
          />
        );
      })}
    </Animated.View>
  );
}

function RadialNode({
  option,
  index,
  originX,
  originY,
  targetX,
  targetY,
  nodeSize,
  openProgress,
  activeIndexSv,
  onPress,
}: {
  option: RadialOption;
  index: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  nodeSize: number;
  openProgress: SharedValue<number>;
  activeIndexSv: SharedValue<number>;
  onPress: () => void;
}) {
  const { emoji, color, label, image, iconName, Icon } = option;
  const tapScale = useSharedValue(1);
  const boxWidth = Math.max(72, nodeSize + 16);

  const animStyle = useAnimatedStyle(() => {
    const p = openProgress.value;
    const isAct = activeIndexSv.value === index;
    const isDimmed = activeIndexSv.value >= 0 && !isAct;
    const x = originX + (targetX - originX) * p;
    const y = originY + (targetY - originY) * p;
    const activeScale = isAct ? 1.14 : 1;
    return {
      transform: [
        { translateX: x - boxWidth / 2 },
        { translateY: y - nodeSize / 2 },
        { scale: (0.4 + 0.6 * p) * activeScale * tapScale.value },
      ],
      opacity: p * (isDimmed ? 0.4 : 1),
    };
  });

  const circleHighlightStyle = useAnimatedStyle(() => {
    const isAct = activeIndexSv.value === index;
    return {
      borderColor: isAct ? color : 'rgba(255, 255, 255, 0.22)',
      borderWidth: 1.5,
    };
  });

  const labelHighlightStyle = useAnimatedStyle(() => {
    const isAct = activeIndexSv.value === index;
    return {
      color: isAct ? '#FFFFFF' : '#9A9A9A',
    };
  });

  return (
    <Animated.View style={[styles.nodeWrap, { width: boxWidth }, animStyle]}>
      <Pressable
        onPressIn={() => {
          tapScale.value = withTiming(0.96, { duration: 60 });
        }}
        onPressOut={() => {
          tapScale.value = withTiming(1, { duration: 60 });
        }}
        onPress={onPress}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <Animated.View
          style={[
            styles.nodeCircle,
            {
              width: nodeSize,
              height: nodeSize,
              borderRadius: nodeSize / 2,
            },
            circleHighlightStyle,
          ]}
        >
          {image ? (
            <Image
              source={image}
              style={styles.nodeImage}
              contentFit="cover"
            />
          ) : iconName ? (
            <CategoryIcon name={iconName} size={24} color={color} />
          ) : Icon ? (
            <Icon size={28} color={color} strokeWidth={2.2} />
          ) : (
            <Text style={styles.nodeEmoji}>{emoji}</Text>
          )}
        </Animated.View>
      </Pressable>
      <Animated.Text
        style={[styles.nodeLabel, labelHighlightStyle]}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    zIndex: 100,
    elevation: 20,
  },
  arrowHeadWrap: {
    position: 'absolute',
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeWrap: {
    position: 'absolute',
    alignItems: 'center',
    gap: 6,
  },
  nodeCircle: {
    backgroundColor: '#161618',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  nodeEmoji: {
    fontSize: 22,
    lineHeight: 26,
  },
  nodeImage: {
    width: '100%',
    height: '100%',
  },
  nodeLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
});
