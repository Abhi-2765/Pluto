import React, { useCallback } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlutoTheme } from '@/theme/tokens';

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

const NOOP = () => {};

/**
 * Full-screen modal shell (replaces partial bottom-sheet expansion).
 */
export function ExpandableSheet({
  visible,
  onClose,
  onRequestClose,
  backgroundColor = PlutoTheme.colors.canvas,
  header,
  subHeader,
  footer,
  overlayModal,
  children,
}: ExpandableSheetProps) {
  const insets = useSafeAreaInsets();
  const onContentScroll = useCallback(
    (_event: NativeSyntheticEvent<NativeScrollEvent>) => {},
    []
  );

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onRequestClose ?? onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[
            styles.screen,
            {
              backgroundColor,
              paddingTop: insets.top,
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          {header}
          {subHeader}

          <View style={styles.body}>
            {children({
              onContentScroll,
              snapToFullScreen: NOOP,
              collapseToInitial: NOOP,
            })}
          </View>

          {footer}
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
  screen: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
});
