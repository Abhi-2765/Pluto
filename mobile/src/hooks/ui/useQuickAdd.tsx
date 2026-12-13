import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import { Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  type SharedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RadialOption } from '@/types/ui';

type QuickAddHandler = (optionId?: string) => void;

interface QuickAddContextValue {
  isRadialOpen: boolean;
  radialOptions: RadialOption[];
  isOpenSv: SharedValue<number>;
  openProgress: SharedValue<number>;
  fingerX: SharedValue<number>;
  fingerY: SharedValue<number>;
  hasPointer: SharedValue<boolean>;
  activeIndexSv: SharedValue<number>;
  originX: number;
  originY: number;
  registerHandler: (actionId: string, handler: QuickAddHandler) => () => void;
  triggerAction: (actionId: string, optionId?: string) => void;
  prepareRadial: (actionId: string | null, options: RadialOption[]) => void;
  setRadialVisible: (visible: boolean) => void;
  closeRadial: () => void;
  selectRadialOption: (optionId: string) => void;
  hapticTick: () => void;
  finishRadialDrag: (chosenIndex: number, wasDrag: boolean) => void;
}

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const handlersRef = useRef<Record<string, QuickAddHandler>>({});
  const insets = useSafeAreaInsets();
  const { width, height } = Dimensions.get('window');

  const originX = width / 2;
  const originY = height - Math.max(insets.bottom, 8) - 37;

  const isOpenSv = useSharedValue(0);
  const openProgress = useSharedValue(0);
  const fingerX = useSharedValue(originX);
  const fingerY = useSharedValue(originY);
  const hasPointer = useSharedValue(false);
  const activeIndexSv = useSharedValue(-1);

  const [radialActionId, setRadialActionId] = useState<string | null>(null);
  const [radialOptions, setRadialOptions] = useState<RadialOption[]>([]);
  const [radialVisible, setRadialVisibleState] = useState(false);

  const registerHandler = useCallback(
    (actionId: string, handler: QuickAddHandler) => {
      handlersRef.current[actionId] = handler;
      return () => {
        delete handlersRef.current[actionId];
      };
    },
    []
  );

  const triggerAction = useCallback((actionId: string, optionId?: string) => {
    handlersRef.current[actionId]?.(optionId);
  }, []);

  // Pre-mounts the current screen's radial options while closed so touch-down has 0 mount cost
  const prepareRadial = useCallback(
    (actionId: string | null, options: RadialOption[]) => {
      setRadialActionId(actionId);
      setRadialOptions(options);
    },
    []
  );

  const setRadialVisible = useCallback((visible: boolean) => {
    setRadialVisibleState(visible);
  }, []);

  const closeRadial = useCallback(() => {
    isOpenSv.value = 0;
    openProgress.value = withTiming(0, { duration: 100 });
    hasPointer.value = false;
    activeIndexSv.value = -1;
    setRadialVisibleState(false);
  }, [isOpenSv, openProgress, hasPointer, activeIndexSv]);

  const hapticTick = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const finishRadialDrag = useCallback(
    (chosenIndex: number, wasDrag: boolean) => {
      hasPointer.value = false;
      if (
        chosenIndex >= 0 &&
        radialActionId &&
        radialOptions[chosenIndex]
      ) {
        const chosenId = radialOptions[chosenIndex].id;
        const actionId = radialActionId;
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        closeRadial();
        handlersRef.current[actionId]?.(chosenId);
        return;
      }

      if (wasDrag) {
        closeRadial();
      }
    },
    [radialActionId, radialOptions, closeRadial, hasPointer]
  );

  const selectRadialOption = useCallback(
    (optionId: string) => {
      const actionId = radialActionId;
      closeRadial();
      if (actionId) {
        handlersRef.current[actionId]?.(optionId);
      }
    },
    [radialActionId, closeRadial]
  );

  return (
    <QuickAddContext.Provider
      value={{
        isRadialOpen: radialVisible,
        radialOptions,
        isOpenSv,
        openProgress,
        fingerX,
        fingerY,
        hasPointer,
        activeIndexSv,
        originX,
        originY,
        registerHandler,
        triggerAction,
        prepareRadial,
        setRadialVisible,
        closeRadial,
        selectRadialOption,
        hapticTick,
        finishRadialDrag,
      }}
    >
      {children}
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const ctx = useContext(QuickAddContext);
  if (!ctx) {
    throw new Error('useQuickAdd must be used inside QuickAddProvider');
  }
  return ctx;
}
