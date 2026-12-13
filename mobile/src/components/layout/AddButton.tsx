import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { usePathname } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Plus } from 'lucide-react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
  TextPath,
} from 'react-native-svg';

import {
  getArcMetrics,
  getRadialNodePositions,
  type RadialOption,
} from '@/components/layout/RadialActionMenu';
import { useQuickAdd } from '@/hooks/useQuickAdd';
import { PlutoTheme } from '@/theme/tokens';

export const BAR_HEIGHT = 56;
export const ADD_BUTTON_DIAMETER = 68;
export const ADD_BUTTON_RING = 4;

const HOME_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: '/bank-accounts',
    label: 'Accounts',
    color: '#14B8A6',
    image: require('../../../assets/icons/accounts-bank.png'),
  },
  {
    id: '/credit-cards',
    label: 'Cards',
    color: PlutoTheme.colors.amber,
    image: require('../../../assets/icons/credit-cards.png'),
  },
  {
    id: 'Expense',
    label: 'Expense',
    color: PlutoTheme.colors.red,
    image: require('../../../assets/icons/expense-wallet.png'),
  },
  {
    id: '/lending',
    label: 'Splits',
    color: '#A5B4FC',
    image: require('../../../assets/icons/splits-people.png'),
  },
  {
    id: '/profile',
    label: 'Profile',
    color: PlutoTheme.colors.gold,
    image: require('../../../assets/icons/profile-user.png'),
  },
];

const TX_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: 'Transfer',
    label: 'Transfer',
    color: PlutoTheme.colors.blue,
    image: require('../../../assets/icons/transfer-arrows.png'),
  },
  {
    id: 'Expense',
    label: 'Expense',
    color: PlutoTheme.colors.red,
    image: require('../../../assets/icons/expense-wallet.png'),
  },
  {
    id: 'Income',
    label: 'Income',
    color: PlutoTheme.colors.green,
    image: require('../../../assets/icons/income-hand.png'),
  },
];

const PLAN_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: 'budget',
    label: 'Budget',
    color: PlutoTheme.colors.green,
    image: require('../../../assets/icons/plan-budget.png'),
  },
  {
    id: 'goal',
    label: 'Goal',
    color: PlutoTheme.colors.gold,
    image: require('../../../assets/icons/plan-goal.png'),
  },
];

const LOANS_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: 'add-loan',
    label: 'New Loan',
    color: PlutoTheme.colors.red,
    image: require('../../../assets/icons/loan-new.png'),
  },
  {
    id: 'pay-installment',
    label: 'Pay EMI',
    color: PlutoTheme.colors.green,
    image: require('../../../assets/icons/loan-pay-emi.png'),
  },
];

const LENDING_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: 'group-split',
    label: 'Group split',
    color: '#818CF8',
    image: require('../../../assets/icons/lending-group.png'),
  },
  {
    id: 'individual-split',
    label: 'Individual split',
    color: '#A5B4FC',
    image: require('../../../assets/icons/splits-people.png'),
  },
];

const INVEST_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: 'SIP',
    label: 'SIP',
    color: PlutoTheme.colors.blue,
    image: require('../../../assets/icons/sip-recurring.png'),
  },
  {
    id: 'Buy',
    label: 'Buy',
    color: PlutoTheme.colors.gold,
    image: require('../../../assets/icons/buy-bull.png'),
  },
  {
    id: 'Sell',
    label: 'Sell',
    color: PlutoTheme.colors.red,
    image: require('../../../assets/icons/sell-bear.png'),
  },
];

const CREDIT_CARD_RADIAL_OPTIONS: RadialOption[] = [
  {
    id: 'add-card',
    label: 'Add Card',
    color: PlutoTheme.colors.amber,
    image: require('../../../assets/icons/credit-cards.png'),
  },
  {
    id: 'pay-bill',
    label: 'Pay Bill',
    color: PlutoTheme.colors.green,
    image: require('../../../assets/icons/card-pay-bill.png'),
  },
];

interface ActionConfig {
  id: string;
  label: string;
  ringWord: string;
  ringCount: 2 | 3 | 4;
  colors: [string, string, string];
  glowColor: string;
  iconColor: string;
  radialOptions?: RadialOption[];
}

const DEFAULT_ACTION: ActionConfig = {
  id: 'expense',
  label: 'Add transaction',
  ringWord: 'TRANSACTION',
  ringCount: 2,
  colors: ['#34FF9D', '#00E57A', '#00B862'],
  glowColor: PlutoTheme.colors.green,
  iconColor: PlutoTheme.colors.textOnGreen,
  radialOptions: TX_RADIAL_OPTIONS,
};

const HOME_ACTION: ActionConfig = {
  id: 'home',
  label: 'Quick actions',
  ringWord: 'PLUTO',
  ringCount: 4,
  colors: ['#34FF9D', '#00E57A', '#00B862'],
  glowColor: PlutoTheme.colors.gold,
  iconColor: PlutoTheme.colors.textOnGreen,
  radialOptions: HOME_RADIAL_OPTIONS,
};

const ROUTE_ACTIONS: Record<string, ActionConfig> = {
  '/': HOME_ACTION,
  '/index': HOME_ACTION,
  '/invest': {
    id: 'invest',
    label: 'Investment actions',
    ringWord: 'INVEST',
    ringCount: 3,
    colors: ['#F7DF9C', '#E8C468', '#C49A38'],
    glowColor: PlutoTheme.colors.gold,
    iconColor: PlutoTheme.colors.textOnGreen,
    radialOptions: INVEST_RADIAL_OPTIONS,
  },
  '/plan': {
    id: 'plan',
    label: 'Add budget or goal',
    ringWord: 'PLAN',
    ringCount: 4,
    colors: ['#93C5FD', '#60A5FA', '#3B82F6'],
    glowColor: '#60A5FA',
    iconColor: PlutoTheme.colors.textOnGreen,
    radialOptions: PLAN_RADIAL_OPTIONS,
  },
  '/bank-accounts': {
    id: 'bank-account',
    label: 'Add bank account',
    ringWord: 'ACCOUNT',
    ringCount: 2,
    colors: ['#67E8F9', '#22D3EE', '#06B6D4'],
    glowColor: '#22D3EE',
    iconColor: PlutoTheme.colors.textOnGreen,
  },
  '/credit-cards': {
    id: 'credit-card',
    label: 'Credit card actions',
    ringWord: 'CARD',
    ringCount: 4,
    colors: ['#FDBA74', '#FB923C', '#EA580C'],
    glowColor: '#FB923C',
    iconColor: PlutoTheme.colors.textOnGreen,
    radialOptions: CREDIT_CARD_RADIAL_OPTIONS,
  },
  '/loans': {
    id: 'loan',
    label: 'Loan actions',
    ringWord: 'LOAN',
    ringCount: 4,
    colors: ['#FCA5A5', '#F87171', '#EF4444'],
    glowColor: '#F87171',
    iconColor: PlutoTheme.colors.textOnGreen,
    radialOptions: LOANS_RADIAL_OPTIONS,
  },
  '/lending': {
    id: 'lending',
    label: 'Add lending or split',
    ringWord: 'SPLIT',
    ringCount: 4,
    colors: ['#E9D5FF', '#C084FC', '#A855F7'],
    glowColor: '#C084FC',
    iconColor: PlutoTheme.colors.textOnGreen,
    radialOptions: LENDING_RADIAL_OPTIONS,
  },
};

interface AddButtonProps {
  floating?: boolean;
}

export function AddButton({ floating = false }: AddButtonProps) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const {
    isOpenSv,
    openProgress,
    fingerX,
    fingerY,
    hasPointer,
    activeIndexSv,
    originX,
    originY,
    prepareRadial,
    setRadialVisible,
    triggerAction,
    hapticTick,
    finishRadialDrag,
  } = useQuickAdd();

  const closingOnBegin = useSharedValue(0);

  const iconRotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${openProgress.value * 45}deg` }],
  }));

  const isHome = pathname === '/' || pathname === '/index';
  const config = ROUTE_ACTIONS[pathname] ?? DEFAULT_ACTION;
  const {
    colors,
    glowColor,
    iconColor,
    id,
    label,
    radialOptions,
    ringCount,
    ringWord,
  } = config;
  const gradId = `addGrad-${id}`;
  const ringPathId = `addRing-${id}`;
  const ringRadius = 23.5;
  const ringFontSize = 7.2;
  const dotRadius = ringRadius + ringFontSize * 0.36;
  const ringCenter = ADD_BUTTON_DIAMETER / 2;
  const ringRotationDeg = 180 / ringCount;
  const optionCount = radialOptions?.length ?? 0;

  useEffect(() => {
    if (radialOptions) {
      prepareRadial(id, radialOptions);
    }
  }, [id, radialOptions, prepareRadial]);

  if (pathname === '/profile') {
    return null;
  }

  const handleNonRadialPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    triggerAction(id);
  };

  const panGesture = Gesture.Pan()
    .minDistance(0)
    .onBegin(() => {
      'worklet';
      if (optionCount === 0) {
        runOnJS(handleNonRadialPress)();
        return;
      }

      if (isOpenSv.value === 1) {
        closingOnBegin.value = 1;
        isOpenSv.value = 0;
        openProgress.value = withTiming(0, { duration: 100 });
        hasPointer.value = false;
        activeIndexSv.value = -1;
        runOnJS(setRadialVisible)(false);
      } else {
        closingOnBegin.value = 0;
        isOpenSv.value = 1;
        fingerX.value = originX;
        fingerY.value = originY;
        hasPointer.value = false;
        activeIndexSv.value = -1;
        openProgress.value = withTiming(1, {
          duration: 75,
          easing: Easing.out(Easing.cubic),
        });
        runOnJS(setRadialVisible)(true);
      }
    })
    .onUpdate((e) => {
      'worklet';
      if (optionCount === 0 || closingOnBegin.value === 1) return;

      fingerX.value = e.absoluteX;
      fingerY.value = e.absoluteY;
      hasPointer.value = true;

      const dist = Math.hypot(e.absoluteX - originX, e.absoluteY - originY);
      const { minSelectDistance } = getArcMetrics(optionCount);
      if (dist < minSelectDistance) {
        if (activeIndexSv.value !== -1) {
          activeIndexSv.value = -1;
        }
        return;
      }

      const positions = getRadialNodePositions(optionCount, originX, originY);
      const clampedY = Math.min(e.absoluteY, originY);
      const fingerDeg =
        (Math.atan2(clampedY - originY, e.absoluteX - originX) * 180) / Math.PI;

      let bestIdx = -1;
      let bestDiff = 9999;
      for (let i = 0; i < positions.length; i++) {
        const diff = Math.abs(fingerDeg - positions[i].angleDeg);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestIdx = i;
        }
      }

      const currentIdx = activeIndexSv.value;
      if (bestIdx >= 0 && currentIdx >= 0 && bestIdx !== currentIdx) {
        const currentDiff = Math.abs(
          fingerDeg - positions[currentIdx].angleDeg
        );
        if (currentDiff < bestDiff * 1.1) {
          return;
        }
      }

      if (bestIdx !== currentIdx) {
        activeIndexSv.value = bestIdx;
        if (bestIdx >= 0) {
          runOnJS(hapticTick)();
        }
      }
    })
    .onEnd((e) => {
      'worklet';
      if (optionCount === 0 || closingOnBegin.value === 1) {
        closingOnBegin.value = 0;
        return;
      }
      const moved = Math.hypot(e.translationX, e.translationY);
      const wasDrag = moved >= 8;
      runOnJS(finishRadialDrag)(activeIndexSv.value, wasDrag);
    });

  const button = (
    <View style={styles.cutout}>
      <GestureDetector gesture={panGesture}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          style={({ pressed }) => [
            styles.button,
            { shadowColor: isHome ? '#E8C468' : glowColor },
            pressed && styles.pressed,
          ]}
        >
          {isHome ? (
            <Image
              source={require('../../../assets/images/pluto-logo.png')}
              style={styles.planetImage}
              contentFit="cover"
            />
          ) : (
            <>
              <Svg
                width={ADD_BUTTON_DIAMETER}
                height={ADD_BUTTON_DIAMETER}
                style={StyleSheet.absoluteFill}
              >
                <Defs>
                  <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={colors[0]} />
                    <Stop offset="55%" stopColor={colors[1]} />
                    <Stop offset="100%" stopColor={colors[2]} />
                  </LinearGradient>
                </Defs>
                <Rect
                  width={ADD_BUTTON_DIAMETER}
                  height={ADD_BUTTON_DIAMETER}
                  rx={ADD_BUTTON_DIAMETER / 2}
                  fill={`url(#${gradId})`}
                />
              </Svg>
              <View
                style={[
                  StyleSheet.absoluteFill,
                  { transform: [{ rotate: `${ringRotationDeg}deg` }] },
                ]}
                pointerEvents="none"
              >
                <Svg
                  width={ADD_BUTTON_DIAMETER}
                  height={ADD_BUTTON_DIAMETER}
                >
                  <Defs>
                    <Path
                      id={ringPathId}
                      d={`M ${ringCenter}, ${ringCenter - ringRadius} A ${ringRadius},${ringRadius} 0 1,1 ${ringCenter - 0.01},${ringCenter - ringRadius}`}
                    />
                  </Defs>
                  {Array.from({ length: ringCount }).map((_, idx) => {
                    const wordOffsetPct = ((idx + 0.5) / ringCount) * 100;
                    const dotAngleRad =
                      (idx / ringCount) * 2 * Math.PI - Math.PI / 2;
                    const dotX = ringCenter + dotRadius * Math.cos(dotAngleRad);
                    const dotY = ringCenter + dotRadius * Math.sin(dotAngleRad);
                    return (
                      <React.Fragment key={idx}>
                        <SvgText
                          fill={iconColor}
                          fillOpacity={0.94}
                          fontFamily={PlutoTheme.typography.fontFamily.bold}
                          fontWeight="bold"
                          fontSize={ringFontSize}
                          letterSpacing={0.9}
                          textAnchor="middle"
                        >
                          <TextPath
                            href={`#${ringPathId}`}
                            startOffset={`${wordOffsetPct}%`}
                          >
                            {ringWord}
                          </TextPath>
                        </SvgText>
                        <Circle
                          cx={dotX}
                          cy={dotY}
                          r={1.65}
                          fill={iconColor}
                          fillOpacity={0.92}
                        />
                      </React.Fragment>
                    );
                  })}
                </Svg>
              </View>
              <Animated.View style={iconRotateStyle}>
                <Plus size={22} color={iconColor} strokeWidth={2.8} />
              </Animated.View>
            </>
          )}
          <View
            style={[StyleSheet.absoluteFill, styles.innerHighlight]}
            pointerEvents="none"
          />
        </Pressable>
      </GestureDetector>
    </View>
  );

  if (!floating) {
    return button;
  }

  return (
    <View
      style={[
        styles.dockedBar,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={styles.dockedRow}>
        <View style={styles.raised}>{button}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockedBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: PlutoTheme.colors.surfaceRaised,
    borderTopWidth: 1,
    borderTopColor: PlutoTheme.colors.hairline,
    zIndex: 20,
  },
  dockedRow: {
    height: BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raised: {
    marginTop: -18,
  },
  cutout: {
    width: ADD_BUTTON_DIAMETER + ADD_BUTTON_RING * 2,
    height: ADD_BUTTON_DIAMETER + ADD_BUTTON_RING * 2,
    borderRadius: PlutoTheme.radii.full,
    backgroundColor: PlutoTheme.colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    width: ADD_BUTTON_DIAMETER,
    height: ADD_BUTTON_DIAMETER,
    borderRadius: PlutoTheme.radii.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PlutoTheme.colors.canvas,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  planetImage: {
    width: ADD_BUTTON_DIAMETER,
    height: ADD_BUTTON_DIAMETER,
  },
  innerHighlight: {
    borderRadius: PlutoTheme.radii.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
});
