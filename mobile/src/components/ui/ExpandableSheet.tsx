import React, { useCallback, useEffect, useRef } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SPRING_CONFIG = {
  damping: 26,
  stiffness: 280,
  mass: 0.9,
} as const;

export interface ExpandableSheetRenderProps {
  onContentScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  snapToFullScreen: () => void;
  collapseToInitial: () => void;
}

interface ExpandableSheetProps {
  visible: boolean;
  onClose: () => void;
  onRequestClose?: () => void;
  initialRatio?: number;
  backgroundColor?: string;
  header: React.ReactNode;
  subHeader?: React.ReactNode;
  footer?: React.ReactNode;
  overlayModal?: React.ReactNode;
  children: (props: ExpandableSheetRenderProps) => React.ReactNode;
}

/**
 * Bottom sheet that opens at ~75% height and smoothly snaps to full screen
 * when scrolled or dragged upward, behaving like a full screen at the top.
 */
export function ExpandableSheet({
  visible,
  onClose,
  onRequestClose,
  initialRatio = 0.74,
  backgroundColor = '#161618',
  header,
  subHeader,
  footer,
  overlayModal,
  children,
}: ExpandableSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();

  const initialHeight = Math.round(windowHeight * initialRatio);
  const maxHeight = windowHeight;

  const heightSv = useSharedValue(initialHeight);
  const startHeightSv = useSharedValue(initialHeight);
  const isFullRef = useRef(false);

  const setIsFull = useCallback((val: boolean) => {
    isFullRef.current = val;
  }, []);

  useEffect(() => {
    if (visible) {
      isFullRef.current = false;
      heightSv.value = initialHeight;
    }
  }, [visible, initialHeight, heightSv]);

  const snapToFullScreen = useCallback(() => {
    if (isFullRef.current) return;
    isFullRef.current = true;
    heightSv.value = withSpring(maxHeight, SPRING_CONFIG);
  }, [heightSv, maxHeight]);

  const collapseToInitial = useCallback(() => {
    isFullRef.current = false;
    heightSv.value = withSpring(initialHeight, SPRING_CONFIG);
  }, [heightSv, initialHeight]);

  const onContentScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      if (y > 14 && !isFullRef.current) {
        snapToFullScreen();
      }
    },
    [snapToFullScreen]
  );

  const panGesture = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onStart(() => {
      startHeightSv.value = heightSv.value;
    })
    .onUpdate((e) => {
      const next = startHeightSv.value - e.translationY;
      heightSv.value = Math.max(
        Math.round(initialHeight * 0.45),
        Math.min(maxHeight, next)
      );
    })
    .onEnd((e) => {
      const current = heightSv.value;
      const midExpand = initialHeight + (maxHeight - initialHeight) * 0.32;

      if (e.velocityY < -500 || current >= midExpand) {
        heightSv.value = withSpring(maxHeight, SPRING_CONFIG);
        runOnJS(setIsFull)(true);
        return;
      }

      if (
        startHeightSv.value <= initialHeight + 24 &&
        (e.velocityY > 700 || current < initialHeight * 0.72)
      ) {
        runOnJS(onClose)();
        return;
      }

      heightSv.value = withSpring(initialHeight, SPRING_CONFIG);
      runOnJS(setIsFull)(false);
    });

  const animatedSheetStyle = useAnimatedStyle(() => {
    const radius = interpolate(
      heightSv.value,
      [initialHeight, maxHeight],
      [20, 0],
      Extrapolation.CLAMP
    );
    const topInset = interpolate(
      heightSv.value,
      [initialHeight, maxHeight],
      [0, insets.top],
      Extrapolation.CLAMP
    );

    return {
      height: heightSv.value,
      borderTopLeftRadius: radius,
      borderTopRightRadius: radius,
      paddingTop: topInset,
    };
  });

  const animatedHandleStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      heightSv.value,
      [initialHeight, maxHeight - 24],
      [1, 0.35],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onRequestClose ?? onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.overlay}
        >
          <Pressable style={styles.scrim} onPress={onClose} />

          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor,
                paddingBottom: Math.max(insets.bottom, 12),
              },
              animatedSheetStyle,
            ]}
          >
            <GestureDetector gesture={panGesture}>
              <View>
                <Animated.View style={[styles.handleWrap, animatedHandleStyle]}>
                  <View style={styles.handle} />
                </Animated.View>
                {header}
              </View>
            </GestureDetector>

            {subHeader}

            <View style={styles.body}>
              {children({
                onContentScroll,
                snapToFullScreen,
                collapseToInitial,
              })}
            </View>

            {footer}
          </Animated.View>
        </KeyboardAvoidingView>

        {overlayModal}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  sheet: {
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    overflow: 'hidden',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 2,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  body: {
    flex: 1,
  },
});
