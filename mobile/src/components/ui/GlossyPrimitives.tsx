import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import {
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Paperclip,
  Plus,
  Trash2,
  X,
} from 'lucide-react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { DatePickerField } from '@/components/ui/DatePickerField';
import { PlutoTheme } from '@/theme/tokens';
import { getTodayDate, MONTH_SHORT } from '@/utils/ledger';

/**
 * Subtle gloss dark surface matching:
 * background: linear-gradient(180deg, rgba(255,255,255,0.045) 0%, transparent 58%), #161618
 * border: 1px solid #2A2A2E; inset top highlight rgba(255,255,255,0.14)
 */
export function GlossDarkBox({
  children,
  style,
  borderRadius = 18,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}) {
  return (
    <View style={[styles.glossBox, { borderRadius }, style]}>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="glossDarkSheen" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.055" />
            <Stop offset="58%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#glossDarkSheen)" />
      </Svg>
      <View style={styles.glossTopEdge} pointerEvents="none" />
      {children}
    </View>
  );
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function diffDaysFromToday(date: Date): number {
  const today = startOfDay(getTodayDate()).getTime();
  const target = startOfDay(date).getTime();
  return Math.round((today - target) / 86_400_000);
}

function formatRollerDate(date: Date): { label: string; isToday: boolean } {
  const diff = diffDaysFromToday(date);
  if (diff === 0) return { label: 'Today', isToday: true };
  if (diff === 1) return { label: 'Yesterday', isToday: false };
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const day = date.getDate();
  const month = MONTH_SHORT[date.getMonth()];
  return { label: `${weekday}, ${day} ${month}`, isToday: false };
}

/**
 * Date capsule: <   Today   > + [Calendar]
 * Pulling down steps older (Today -> Yesterday -> 2 days ago -> ...);
 * pulling up or tapping > steps newer up to Today.
 */
export function VerticalDateRoller({
  value,
  onChange,
  accentColor = PlutoTheme.colors.red,
}: {
  value: Date;
  onChange: (next: Date) => void;
  accentColor?: string;
}) {
  const { label, isToday } = formatRollerDate(value);
  const translateY = useSharedValue(0);
  const lastStepRef = useRef(0);

  const stepDays = useCallback(
    (deltaOlder: number) => {
      const next = new Date(value);
      next.setDate(next.getDate() - deltaOlder);
      const today = startOfDay(getTodayDate());
      if (startOfDay(next).getTime() > today.getTime()) {
        onChange(today);
        return;
      }
      void Haptics.selectionAsync();
      onChange(next);
    },
    [value, onChange]
  );

  const handlePanUpdate = useCallback(
    (ty: number) => {
      const stepPx = 22;
      const stepIndex = Math.trunc(ty / stepPx);
      const delta = stepIndex - lastStepRef.current;
      if (delta !== 0) {
        lastStepRef.current = stepIndex;
        stepDays(delta);
      }
    },
    [stepDays]
  );

  const resetPan = useCallback(() => {
    lastStepRef.current = 0;
  }, []);

  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onBegin(() => {
      runOnJS(resetPan)();
    })
    .onUpdate((e) => {
      const clamped = Math.max(-14, Math.min(14, e.translationY * 0.22));
      translateY.value = clamped;
      runOnJS(handlePanUpdate)(e.translationY);
    })
    .onEnd(() => {
      translateY.value = withSpring(0, { damping: 18, stiffness: 260 });
      runOnJS(resetPan)();
    });

  const labelAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <View style={styles.dateRow}>
      <GlossDarkBox borderRadius={9999} style={styles.dateCapsule}>
        <Pressable
          onPress={() => stepDays(1)}
          accessibilityRole="button"
          accessibilityLabel="Previous day"
          style={({ pressed }) => [styles.arrowBtn, pressed && styles.pressed]}
        >
          <ChevronLeft size={18} color="#8E8E93" strokeWidth={1.8} />
        </Pressable>

        <GestureDetector gesture={pan}>
          <View
            style={styles.dateCenterHit}
            accessibilityLabel={`Selected date ${label}. Pull down for earlier dates.`}
          >
            <Animated.View style={labelAnimStyle}>
              <Text
                style={[styles.dateLabel, isToday && { color: accentColor }]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Animated.View>
          </View>
        </GestureDetector>

        <Pressable
          onPress={() => stepDays(-1)}
          disabled={isToday}
          accessibilityRole="button"
          accessibilityLabel="Next day"
          style={({ pressed }) => [
            styles.arrowBtn,
            isToday && styles.arrowDisabled,
            pressed && !isToday && styles.pressed,
          ]}
        >
          <ChevronRight size={18} color="#8E8E93" strokeWidth={1.8} />
        </Pressable>
      </GlossDarkBox>

      <DatePickerField
        label="Date"
        value={value}
        onChange={(d) => {
          if (d) onChange(d);
        }}
        renderTrigger={(openPicker) => (
          <Pressable
            onPress={openPicker}
            accessibilityRole="button"
            accessibilityLabel="Pick date from calendar"
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <GlossDarkBox borderRadius={16} style={styles.calendarBtn}>
              <Calendar size={20} color="#F2F2F2" strokeWidth={1.65} />
            </GlossDarkBox>
          </Pressable>
        )}
      />
    </View>
  );
}

export interface DropdownItem<T extends string> {
  value: T;
  label: string;
  sublabel?: string;
}

export function GlossyDropdown<T extends string>({
  title,
  options,
  value,
  placeholder = 'Select',
  onChange,
  accentColor = PlutoTheme.colors.red,
  variant = 'pill',
  rowLabel,
  icon,
  style,
  addNewLabel,
  onAddNew,
}: {
  title: string;
  options: readonly DropdownItem<T>[];
  value: T | null;
  placeholder?: string;
  onChange: (value: T) => void;
  accentColor?: string;
  variant?: 'pill' | 'row';
  rowLabel?: string;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  addNewLabel?: string;
  onAddNew?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value) ?? null;

  return (
    <>
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${title}: ${selected?.label ?? placeholder}`}
        style={({ pressed }) => [
          variant === 'pill' ? styles.dropdownPillWrap : styles.dropdownRowWrap,
          style,
          pressed && styles.pressed,
        ]}
      >
        {variant === 'pill' ? (
          <GlossDarkBox borderRadius={9999} style={styles.dropdownPillBox}>
            <View style={styles.dropdownPillLeft}>
              {icon}
              <Text style={styles.dropdownPillText} numberOfLines={1}>
                {selected?.label ?? placeholder}
              </Text>
            </View>
            <ChevronDown size={16} color="#8E8E93" strokeWidth={1.75} />
          </GlossDarkBox>
        ) : (
          <View style={styles.dropdownRowInner}>
            <View style={styles.dropdownRowLeft}>
              {icon}
              {rowLabel ? (
                <Text style={styles.dropdownRowLabel}>{rowLabel}</Text>
              ) : (
                <Text
                  style={[
                    styles.dropdownRowText,
                    selected && styles.dropdownRowValue,
                  ]}
                  numberOfLines={1}
                >
                  {selected ? selected.label : placeholder}
                </Text>
              )}
            </View>
            <View style={styles.dropdownRowRight}>
              {rowLabel ? (
                <Text
                  style={[
                    styles.dropdownRowRightText,
                    selected && styles.dropdownRowValue,
                  ]}
                  numberOfLines={1}
                >
                  {selected ? selected.label : placeholder}
                </Text>
              ) : null}
              <ChevronDown size={18} color="#6B6B70" strokeWidth={1.75} />
            </View>
          </View>
        )}
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
          />
          <View
            style={[
              styles.modalCardFullWidth,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{title}</Text>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={styles.modalCloseBtn}
              >
                <X size={20} color="#8E8E93" strokeWidth={1.75} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={false}
            >
              {options.length === 0 ? (
                <Text style={styles.emptyOptionText}>No options available</Text>
              ) : (
                options.map((opt, idx) => {
                  const active = opt.value === value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      style={({ pressed }) => [
                        styles.modalOption,
                        idx === 0 && styles.modalOptionFirst,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.modalOptionTextWrap}>
                        <Text
                          style={[
                            styles.modalOptionLabel,
                            active && { color: accentColor },
                          ]}
                        >
                          {opt.label}
                        </Text>
                        {opt.sublabel ? (
                          <Text style={styles.modalOptionSub}>{opt.sublabel}</Text>
                        ) : null}
                      </View>
                      {active ? (
                        <Check size={18} color={accentColor} strokeWidth={2.2} />
                      ) : null}
                    </Pressable>
                  );
                })
              )}

              {addNewLabel && onAddNew ? (
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setOpen(false);
                    onAddNew();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={addNewLabel}
                  style={({ pressed }) => [
                    styles.addNewRow,
                    options.length === 0 && styles.modalOptionFirst,
                    pressed && styles.pressed,
                  ]}
                >
                  <Plus size={18} color={accentColor} strokeWidth={2.2} />
                  <Text style={[styles.addNewLabel, { color: accentColor }]}>
                    {addNewLabel}
                  </Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

/**
 * Attachment row supporting Camera + Gallery only, with thumbnail & full-screen preview.
 */
export function AttachmentField({
  uri,
  onChange,
  accentColor = PlutoTheme.colors.red,
}: {
  uri: string | null;
  onChange: (nextUri: string | null) => void;
  accentColor?: string;
}) {
  const [sourceModalOpen, setSourceModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const pickFromCamera = async () => {
    setSourceModalOpen(false);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Camera permission needed',
        'Allow camera access in Settings to capture a receipt.'
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onChange(result.assets[0].uri);
    }
  };

  const pickFromGallery = async () => {
    setSourceModalOpen(false);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Gallery permission needed',
        'Allow photo library access in Settings to attach a receipt.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onChange(result.assets[0].uri);
    }
  };

  return (
    <>
      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          if (uri) setPreviewOpen(true);
          else setSourceModalOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={uri ? 'Preview receipt attachment' : 'Add receipt'}
        style={({ pressed }) => [styles.attachRow, pressed && styles.pressed]}
      >
        <View style={styles.attachLeft}>
          {uri ? (
            <Image
              source={{ uri }}
              style={styles.attachThumb}
              contentFit="cover"
            />
          ) : (
            <Paperclip size={18} color="#8A8A8F" strokeWidth={1.75} />
          )}
          <Text style={[styles.attachText, uri && styles.attachTextActive]}>
            {uri ? 'Receipt attached (tap to preview)' : 'Add receipt'}
          </Text>
        </View>

        {uri ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              void Haptics.selectionAsync();
              onChange(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Remove receipt"
            style={styles.removeAttachBtn}
          >
            <Trash2 size={17} color={PlutoTheme.colors.red} strokeWidth={1.75} />
          </Pressable>
        ) : null}
      </Pressable>

      {/* Camera / Gallery Chooser */}
      <Modal
        visible={sourceModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSourceModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSourceModalOpen(false)}
          />
          <View
            style={[
              styles.modalCardFullWidth,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Attach Receipt</Text>
              <Pressable
                onPress={() => setSourceModalOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                style={styles.modalCloseBtn}
              >
                <X size={20} color="#8E8E93" strokeWidth={1.75} />
              </Pressable>
            </View>

            <View style={styles.sourceActions}>
              <Pressable
                onPress={() => void pickFromCamera()}
                accessibilityRole="button"
                accessibilityLabel="Take photo with camera"
                style={({ pressed }) => [
                  styles.sourceBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Camera size={22} color={accentColor} strokeWidth={1.75} />
                <Text style={styles.sourceBtnText}>Camera</Text>
              </Pressable>

              <Pressable
                onPress={() => void pickFromGallery()}
                accessibilityRole="button"
                accessibilityLabel="Choose from gallery"
                style={({ pressed }) => [
                  styles.sourceBtn,
                  pressed && styles.pressed,
                ]}
              >
                <ImageIcon size={22} color={accentColor} strokeWidth={1.75} />
                <Text style={styles.sourceBtnText}>Gallery</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Full-Screen Image Preview */}
      <Modal
        visible={previewOpen && Boolean(uri)}
        transparent={false}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPreviewOpen(false)}
      >
        <View
          style={[
            styles.previewScreen,
            {
              paddingTop: insets.top,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
        >
          <View style={styles.previewHeader}>
            <Text style={styles.previewTitle}>Receipt Preview</Text>
            <Pressable
              onPress={() => setPreviewOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close preview"
              style={styles.modalCloseBtn}
            >
              <X size={24} color="#F2F2F2" strokeWidth={1.75} />
            </Pressable>
          </View>

          {uri ? (
            <Image
              source={{ uri }}
              style={styles.previewImage}
              contentFit="contain"
            />
          ) : null}

          <View style={styles.previewFooter}>
            <Pressable
              onPress={() => {
                setPreviewOpen(false);
                setSourceModalOpen(true);
              }}
              style={[styles.previewActionBtn, styles.previewReplaceBtn]}
            >
              <Text style={styles.previewReplaceText}>Replace</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onChange(null);
                setPreviewOpen(false);
              }}
              style={[styles.previewActionBtn, styles.previewDeleteBtn]}
            >
              <Trash2 size={18} color={PlutoTheme.colors.red} strokeWidth={1.8} />
              <Text style={styles.previewDeleteText}>Remove</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

/**
 * Compact glossy bottom CTA bar.
 */
export function CompactGlossyFooter({
  label,
  onPress,
  accentColor = '#EF4444',
  textColor = '#FFFFFF',
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  accentColor?: string;
  textColor?: string;
  disabled?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 16);

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.footerBtn,
        {
          backgroundColor: accentColor,
          minHeight: 64 + bottomPad,
          paddingBottom: bottomPad,
        },
        disabled && styles.footerDisabled,
        pressed && !disabled && styles.footerPressed,
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="ctaGloss" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <Stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#ctaGloss)" />
      </Svg>
      <View style={styles.footerTopEdge} pointerEvents="none" />
      <Text style={[styles.footerLabel, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glossBox: {
    backgroundColor: '#161618',
    borderWidth: 1,
    borderColor: '#2A2A2E',
    overflow: 'hidden',
  },
  glossTopEdge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dateCapsule: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  arrowBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowDisabled: {
    opacity: 0.25,
  },
  dateCenterHit: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  calendarBtn: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownPillWrap: {
    flex: 1,
  },
  dropdownPillBox: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  dropdownPillLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownPillText: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: '#F2F2F2',
  },
  dropdownRowWrap: {
    height: 58,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1F1F22',
    justifyContent: 'center',
  },
  dropdownRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  dropdownRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  dropdownRowText: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#6B6B70',
  },
  dropdownRowLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#8A8A8F',
  },
  dropdownRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '55%',
  },
  dropdownRowRightText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#6B6B70',
  },
  dropdownRowValue: {
    color: '#F2F2F2',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#161618',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#2A2A2E',
    marginHorizontal: 16,
    maxHeight: '65%',
    overflow: 'hidden',
  },
  modalCardFullWidth: {
    width: '100%',
    backgroundColor: '#161618',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: '#2A2A2E',
    maxHeight: '70%',
    overflow: 'hidden',
  },
  addNewRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#222226',
    paddingVertical: 12,
  },
  addNewLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#222226',
  },
  modalTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: '#F2F2F2',
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    paddingHorizontal: 18,
  },
  modalOption: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#222226',
    paddingVertical: 10,
  },
  modalOptionFirst: {
    borderTopWidth: 0,
  },
  modalOptionTextWrap: {
    flex: 1,
    gap: 2,
  },
  modalOptionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  modalOptionSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 12,
    color: '#8E8E93',
  },
  emptyOptionText: {
    paddingVertical: 24,
    textAlign: 'center',
    color: '#8E8E93',
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
  },
  attachRow: {
    minHeight: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  attachLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  attachThumb: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A2A2E',
  },
  attachText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#6B6B70',
  },
  attachTextActive: {
    color: '#F2F2F2',
  },
  removeAttachBtn: {
    width: 44,
    height: 44,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceActions: {
    flexDirection: 'row',
    padding: 18,
    gap: 12,
  },
  sourceBtn: {
    flex: 1,
    height: 76,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2A2A2E',
    backgroundColor: '#1D1D21',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sourceBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: '#F2F2F2',
  },
  previewScreen: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  previewTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    color: '#F2F2F2',
  },
  previewImage: {
    flex: 1,
    marginHorizontal: 16,
  },
  previewFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  previewActionBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
  },
  previewReplaceBtn: {
    backgroundColor: '#161618',
    borderColor: '#2A2A2E',
  },
  previewReplaceText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: '#F2F2F2',
  },
  previewDeleteBtn: {
    backgroundColor: 'rgba(255, 77, 77, 0.12)',
    borderColor: 'rgba(255, 77, 77, 0.35)',
  },
  previewDeleteText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.red,
  },
  footerBtn: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    minHeight: 80,
    paddingTop: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  footerTopEdge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  footerLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  footerDisabled: {
    opacity: 0.45,
  },
  footerPressed: {
    opacity: 0.9,
  },
  pressed: {
    opacity: 0.72,
  },
});
