import React, {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';

import {
  CompactGlossyFooter,
  GlossDarkBox,
} from '@/components/ui/GlossyPrimitives';
import {
  CategoryBadge,
  CategoryIcon,
  EMOJI_TO_ICON_NAME,
  getAccentContrastColor,
  getCategoryAccentColor,
  withHexAlpha,
} from '@/components/finance/CategoryIcon';
import { Divider } from '@/components/ui/Divider';
import { ExpandableSheet } from '@/components/ui/ExpandableSheet';
import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryIconName,
  CategoryItem,
  CategoryType,
  TxModalType,
} from '@/types/finance';
import {
  CATEGORY_COLOR_PALETTE,
  CATEGORY_PRESET_GROUPS,
} from '@/utils/categories';
import { mapTxTypeToCategoryType } from '@/utils/ledger';

const PICKER_ICON_OPTIONS: readonly CategoryIconName[] = [
  'utensils',
  'shopping-cart',
  'cup-soda',
  'delivery-box',
  'car-taxi-front',
  'train-front',
  'fuel',
  'plane',
  'home',
  'zap',
  'droplets',
  'wifi',
  'smartphone',
  'shopping-bag',
  'shirt',
  'laptop',
  'pill',
  'stethoscope',
  'dumbbell',
  'film',
  'gamepad-2',
  'ticket',
  'book-open',
  'graduation-cap',
  'gift',
  'paw-print',
  'party-popper',
  'shield-check',
  'receipt',
  'briefcase',
  'code-xml',
  'store',
  'coins',
  'trending-up',
  'landmark',
  'candlestick',
  'wallet',
  'credit-card',
  'arrow-left-right',
  'split',
  'mutual-funds',
  'globe',
  'gold-bar',
  'silver-coin',
  'wheat',
  'piggy-bank',
  'sparkles',
  'tag',
];

const GRID_HORIZONTAL_PADDING = 16;
const GRID_GAP = 10;
const GRID_COLUMNS = 3;

type ModalViewMode = 'grid' | 'presets' | 'form';

function moveCategoryInType(
  categories: CategoryItem[],
  type: CategoryType,
  id: string,
  delta: -1 | 1
): CategoryItem[] {
  const indices: number[] = [];
  categories.forEach((item, idx) => {
    if (item.type === type) indices.push(idx);
  });
  const posInType = indices.findIndex((idx) => categories[idx].id === id);
  const nextPos = posInType + delta;
  if (posInType < 0 || nextPos < 0 || nextPos >= indices.length) {
    return categories;
  }
  const next = [...categories];
  const fromIdx = indices[posInType];
  const toIdx = indices[nextPos];
  [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
  return next;
}

function reorderCategoryInType(
  categories: CategoryItem[],
  type: CategoryType,
  fromIndex: number,
  toIndex: number
): CategoryItem[] {
  const indices: number[] = [];
  categories.forEach((item, idx) => {
    if (item.type === type) indices.push(idx);
  });
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= indices.length ||
    toIndex >= indices.length ||
    fromIndex === toIndex
  ) {
    return categories;
  }
  const typeItems = indices.map((idx) => categories[idx]);
  const [moved] = typeItems.splice(fromIndex, 1);
  typeItems.splice(toIndex, 0, moved);
  const next = [...categories];
  indices.forEach((idx, pos) => {
    next[idx] = typeItems[pos];
  });
  return next;
}

const FOUR_COL_COUNT = 4;
const FOUR_COL_GAP = 12;
const LABEL_LINE_OFFSET = 20; // 6px tileOuter gap + 14px single-line label

interface DraggableCategoryTileProps {
  cat: CategoryItem;
  index: number;
  totalCount: number;
  tileSize: number;
  colStride: number;
  rowStride: number;
  editMode: boolean;
  isSelected: boolean;
  isFocused: boolean;
  accentColor: string;
  activeIndexSv: SharedValue<number>;
  hoverIndexSv: SharedValue<number>;
  translationXSv: SharedValue<number>;
  translationYSv: SharedValue<number>;
  onTap: (cat: CategoryItem) => void;
  onLongPressEnterEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onDragStart: () => void;
  onHapticTick: () => void;
  onDragEnd: (fromIndex: number, toIndex: number) => void;
}

function DraggableCategoryTile({
  cat,
  index,
  totalCount,
  tileSize,
  colStride,
  rowStride,
  editMode,
  isSelected,
  isFocused,
  accentColor,
  activeIndexSv,
  hoverIndexSv,
  translationXSv,
  translationYSv,
  onTap,
  onLongPressEnterEdit,
  onDelete,
  onDragStart,
  onHapticTick,
  onDragEnd,
}: DraggableCategoryTileProps) {
  const canReorder = editMode && totalCount > 1;
  const tileColor = cat.color || accentColor;

  const panGesture = Gesture.Pan()
    .enabled(canReorder)
    .activateAfterLongPress(120)
    .onStart(() => {
      activeIndexSv.value = index;
      hoverIndexSv.value = index;
      translationXSv.value = 0;
      translationYSv.value = 0;
      runOnJS(onDragStart)();
    })
    .onUpdate((e) => {
      translationXSv.value = e.translationX;
      translationYSv.value = e.translationY;
      const curCol = index % FOUR_COL_COUNT;
      const curRow = Math.floor(index / FOUR_COL_COUNT);
      const maxRow = Math.floor((totalCount - 1) / FOUR_COL_COUNT);
      const targetCol = Math.max(
        0,
        Math.min(
          FOUR_COL_COUNT - 1,
          Math.round((curCol * colStride + e.translationX) / colStride)
        )
      );
      const targetRow = Math.max(
        0,
        Math.min(
          maxRow,
          Math.round((curRow * rowStride + e.translationY) / rowStride)
        )
      );
      const clampedHover = Math.max(
        0,
        Math.min(totalCount - 1, targetRow * FOUR_COL_COUNT + targetCol)
      );
      if (clampedHover !== hoverIndexSv.value) {
        hoverIndexSv.value = clampedHover;
        runOnJS(onHapticTick)();
      }
    })
    .onFinalize(() => {
      const from = activeIndexSv.value;
      const to = hoverIndexSv.value;
      if (from === -1) return;
      activeIndexSv.value = -1;
      hoverIndexSv.value = -1;
      translationXSv.value = 0;
      translationYSv.value = 0;
      runOnJS(onDragEnd)(from, to);
    });

  const tapGesture = Gesture.Tap().onEnd((_e, success) => {
    if (success && activeIndexSv.value === -1) {
      runOnJS(onTap)(cat);
    }
  });

  const longPressGesture = Gesture.LongPress()
    .enabled(!editMode)
    .minDuration(350)
    .onStart(() => {
      runOnJS(onLongPressEnterEdit)(cat.id);
    });

  const composedGesture = editMode
    ? Gesture.Exclusive(panGesture, tapGesture)
    : Gesture.Exclusive(longPressGesture, tapGesture);

  const animatedStyle = useAnimatedStyle(() => {
    const activeIdx = activeIndexSv.value;
    const hoverIdx = hoverIndexSv.value;

    if (activeIdx === index) {
      return {
        zIndex: 100,
        transform: [
          { translateX: translationXSv.value },
          { translateY: translationYSv.value },
          { scale: withSpring(1.06, { damping: 20, stiffness: 300 }) },
        ],
      };
    }

    if (activeIdx === -1) {
      return {
        zIndex: 1,
        transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }],
      };
    }

    let targetSlot = index;
    if (activeIdx < hoverIdx && index > activeIdx && index <= hoverIdx) {
      targetSlot = index - 1;
    } else if (activeIdx > hoverIdx && index >= hoverIdx && index < activeIdx) {
      targetSlot = index + 1;
    }

    const dx =
      ((targetSlot % FOUR_COL_COUNT) - (index % FOUR_COL_COUNT)) * colStride;
    const dy =
      (Math.floor(targetSlot / FOUR_COL_COUNT) -
        Math.floor(index / FOUR_COL_COUNT)) *
      rowStride;

    return {
      zIndex: 1,
      transform: [
        { translateX: withSpring(dx, { damping: 22, stiffness: 280 }) },
        { translateY: withSpring(dy, { damping: 22, stiffness: 280 }) },
        { scale: 1 },
      ],
    };
  });

  return (
    <Animated.View
      style={[{ width: tileSize, alignItems: 'center' }, animatedStyle]}
    >
      <GestureDetector gesture={composedGesture}>
        <View
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={cat.name}
          style={styles.tileOuter}
        >
          <View style={styles.squircleWrap}>
            <GlossDarkBox
              borderRadius={18}
              style={[
                styles.squircleBox,
                {
                  width: tileSize,
                  height: tileSize,
                },
                isSelected && styles.squircleSelected,
                isFocused && styles.squareTileFocused,
              ]}
            >
              <View style={styles.calmIconWrap}>
                <CategoryIcon
                  categoryId={cat.id}
                  name={cat.icon}
                  emoji={cat.emoji}
                  color={tileColor}
                  size={50}
                />
              </View>
            </GlossDarkBox>

            {isSelected ? (
              <View style={styles.emeraldCheckBadge}>
                <Check size={11} color="#0A0A0B" strokeWidth={3} />
              </View>
            ) : null}
          </View>

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            style={[
              styles.squircleLabel,
              { width: tileSize },
              isSelected && styles.squircleLabelSelected,
            ]}
          >
            {cat.name}
          </Text>
        </View>
      </GestureDetector>

      {editMode ? (
        <Pressable
          onPress={() => onDelete(cat.id)}
          hitSlop={6}
          accessibilityLabel={`Remove ${cat.name}`}
          style={styles.removeBadge}
        >
          <X
            size={12}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={2.5}
          />
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

interface CategoryModalProps {
  visible: boolean;
  txType: TxModalType;
  categories: CategoryItem[];
  selectedId?: string;
  onSelect: (category: CategoryItem) => void;
  onChangeCategories: (next: CategoryItem[]) => void;
  onClose: () => void;
}

/** Cashew-style expandable category selector with search, group chips, and emoji+color tiles. */
export function CategoryModal({
  visible,
  txType,
  categories,
  selectedId,
  onSelect,
  onChangeCategories,
  onClose,
}: CategoryModalProps) {
  const { width: windowWidth } = useWindowDimensions();
  const fourColTileSize = useMemo(() => {
    const usable = windowWidth - 40 - 12 * 3;
    return Math.floor(usable / 4);
  }, [windowWidth]);

  const tileWidth = useMemo(() => {
    const usable =
      windowWidth - GRID_HORIZONTAL_PADDING * 2 - GRID_GAP * (GRID_COLUMNS - 1);
    return Math.max(92, Math.floor(usable / GRID_COLUMNS));
  }, [windowWidth]);
  const tileHeight = Math.max(104, Math.round(tileWidth * 0.96));

  const categoryType = mapTxTypeToCategoryType(txType);
  const accentColor = getCategoryAccentColor(categoryType);
  const contrastColor = getAccentContrastColor(categoryType);
  const accentTint = withHexAlpha(accentColor, 0.14);

  const [viewMode, setViewMode] = useState<ModalViewMode>('grid');
  const [pendingId, setPendingId] = useState<string | undefined>(selectedId);
  const [gridSearchOpen, setGridSearchOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [focusedEditId, setFocusedEditId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeIndexSv = useSharedValue(-1);
  const hoverIndexSv = useSharedValue(-1);
  const translationXSv = useSharedValue(0);
  const translationYSv = useSharedValue(0);

  const colStride = fourColTileSize + FOUR_COL_GAP;
  const rowStride = fourColTileSize + LABEL_LINE_OFFSET + FOUR_COL_GAP;

  // Search & group navigation
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [activeGroup, setActiveGroup] = useState<string>('All');

  // Create / Edit form state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmoji, setFormEmoji] = useState('🍽️');
  const [formIcon, setFormIcon] = useState<CategoryIconName>('utensils');
  const [formColor, setFormColor] = useState<string>(CATEGORY_COLOR_PALETTE[0]);

  useEffect(() => {
    if (visible) {
      setViewMode('grid');
      setGridSearchOpen(false);
      setPendingId(selectedId);
      setEditMode(false);
      setFocusedEditId(null);
      setIsDragging(false);
      activeIndexSv.value = -1;
      hoverIndexSv.value = -1;
      setEditingItemId(null);
      setSearchQuery('');
      setActiveGroup('All');
    }
  }, [visible, categoryType]);

  const tabCategories = useMemo(
    () => categories.filter((c) => c.type === categoryType),
    [categories, categoryType]
  );

  const availableGroups = useMemo(() => {
    const presetGroups = CATEGORY_PRESET_GROUPS[categoryType].map(
      (g) => g.groupName
    );
    const activeSet = new Set(
      tabCategories.map((c) => c.groupName).filter(Boolean)
    );
    const list =
      viewMode === 'presets'
        ? presetGroups
        : presetGroups.filter((g) => activeSet.has(g));
    return ['All', ...list];
  }, [categoryType, tabCategories, viewMode]);

  useEffect(() => {
    if (!availableGroups.includes(activeGroup)) {
      setActiveGroup('All');
    }
  }, [availableGroups, activeGroup]);

  const filteredGridCategories = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return tabCategories.filter((cat) => {
      if (activeGroup !== 'All' && cat.groupName !== activeGroup) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        (cat.groupName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [tabCategories, activeGroup, deferredSearch]);

  const filteredPresetGroups = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return CATEGORY_PRESET_GROUPS[categoryType]
      .filter((g) => activeGroup === 'All' || g.groupName === activeGroup)
      .map((g) => ({
        ...g,
        items: !q
          ? g.items
          : g.items.filter(
              (item) =>
                item.name.toLowerCase().includes(q) ||
                g.groupName.toLowerCase().includes(q)
            ),
      }))
      .filter((g) => g.items.length > 0);
  }, [categoryType, activeGroup, deferredSearch]);

  const focusedIndex = useMemo(
    () => tabCategories.findIndex((c) => c.id === focusedEditId),
    [tabCategories, focusedEditId]
  );

  const focusedItem =
    focusedIndex >= 0 ? tabCategories[focusedIndex] : null;

  const openCreateForm = () => {
    void Haptics.selectionAsync();
    const firstPreset = CATEGORY_PRESET_GROUPS[categoryType][0]?.items[0];
    setEditingItemId(null);
    setFormName('');
    setFormEmoji(firstPreset?.emoji ?? '✨');
    setFormIcon(
      firstPreset?.icon ??
        (firstPreset?.emoji ? EMOJI_TO_ICON_NAME[firstPreset.emoji] : undefined) ??
        'sparkles'
    );
    setFormColor(firstPreset?.color ?? accentColor);
    setViewMode('form');
  };

  const openEditForm = (item: CategoryItem) => {
    void Haptics.selectionAsync();
    setEditingItemId(item.id);
    setFormName(item.name);
    setFormEmoji(item.emoji);
    setFormIcon(item.icon ?? EMOJI_TO_ICON_NAME[item.emoji] ?? 'circle-dot');
    setFormColor(item.color);
    setViewMode('form');
  };

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const handleHapticTick = useCallback(() => {
    void Haptics.selectionAsync();
  }, []);

  const handleDragEnd = useCallback(
    (fromIndex: number, toIndex: number) => {
      setIsDragging(false);
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
      onChangeCategories(
        reorderCategoryInType(categories, categoryType, fromIndex, toIndex)
      );
    },
    [categories, categoryType, onChangeCategories]
  );

  const handleTileTap = useCallback(
    (cat: CategoryItem) => {
      void Haptics.selectionAsync();
      if (editMode) {
        setFocusedEditId((prev) => (prev === cat.id ? null : cat.id));
      } else {
        setPendingId(cat.id);
      }
    },
    [editMode]
  );

  const handleLongPressEnterEdit = useCallback((id: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setGridSearchOpen(false);
    setSearchQuery('');
    setEditMode(true);
    setFocusedEditId(id);
  }, []);

  const handleDeleteCategory = (id: string) => {
    void Haptics.selectionAsync();
    onChangeCategories(categories.filter((c) => c.id !== id));
    if (focusedEditId === id) setFocusedEditId(null);
  };

  const handleTogglePreset = (presetItem: CategoryItem) => {
    void Haptics.selectionAsync();
    const exists = categories.some(
      (c) =>
        c.id === presetItem.id ||
        (c.type === presetItem.type &&
          c.name.toLowerCase() === presetItem.name.toLowerCase())
    );
    if (exists) {
      onChangeCategories(
        categories.filter(
          (c) =>
            c.id !== presetItem.id &&
            !(
              c.type === presetItem.type &&
              c.name.toLowerCase() === presetItem.name.toLowerCase()
            )
        )
      );
      return;
    }
    onChangeCategories([...categories, presetItem]);
  };

  const handleSaveForm = () => {
    const trimmed = formName.trim();
    if (!trimmed) return;

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (editingItemId) {
      const updated = categories.map((c) =>
        c.id === editingItemId
          ? {
              ...c,
              name: trimmed,
              emoji: formEmoji,
              icon: formIcon,
              color: formColor,
            }
          : c
      );
      onChangeCategories(updated);
      setEditingItemId(null);
      setViewMode('grid');
      return;
    }

    const created: CategoryItem = {
      id: `cat-custom-${Date.now()}`,
      name: trimmed,
      type: categoryType,
      emoji: formEmoji,
      icon: formIcon,
      color: formColor,
      groupName: 'Custom',
    };
    onChangeCategories([...categories, created]);
    setViewMode('grid');
    onSelect(created);
  };

  const handleBack = () => {
    if (viewMode === 'form') {
      setViewMode(editingItemId ? 'grid' : 'presets');
      setEditingItemId(null);
      return;
    }
    if (viewMode === 'presets') {
      setViewMode('grid');
      setActiveGroup('All');
      setSearchQuery('');
      return;
    }
    onClose();
  };

  const lowerType = categoryType.toLowerCase();
  const headerTitle =
    viewMode === 'form'
      ? editingItemId
        ? `Edit ${lowerType} category`
        : `Create ${lowerType} category`
      : viewMode === 'presets'
        ? `Add ${lowerType} category`
        : `Select ${lowerType} category`;

  const headerNode = (
    <>
      <View style={styles.header}>
        <Pressable
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={styles.backBtn}
        >
          <ArrowLeft
            size={20}
            color={PlutoTheme.colors.textPrimary}
            strokeWidth={1.75}
          />
        </Pressable>

        <Text style={styles.headerTitle}>{headerTitle}</Text>

        {viewMode === 'grid' ? (
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setEditMode((prev) => !prev);
              setFocusedEditId(null);
            }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={editMode ? 'Done editing' : 'Edit grid'}
            style={styles.headerActionBtn}
          >
            <Text
              style={[
                styles.headerActionText,
                editMode && {
                  fontFamily: PlutoTheme.typography.fontFamily.semiBold,
                  color: accentColor,
                },
              ]}
            >
              {editMode ? 'Done' : 'Edit'}
            </Text>
          </Pressable>
        ) : viewMode === 'presets' ? (
          <Pressable
            onPress={openCreateForm}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Create custom category"
            style={({ pressed }) => [
              styles.headerPlusCircle,
              pressed && styles.pressed,
            ]}
          >
            <Plus size={18} color="#F2F2F2" strokeWidth={2} />
          </Pressable>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>
      <Divider />
    </>
  );

  const subHeaderNode = null;

  const renderSearchAndGroups = (snapToFullScreen: () => void) => (
    <View style={styles.filterHeader}>
      <View style={styles.searchBar}>
        <Search
          size={16}
          color={PlutoTheme.colors.textSecondary}
          strokeWidth={1.75}
        />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFocus={snapToFullScreen}
          placeholder={`Search ${lowerType} categories...`}
          placeholderTextColor={PlutoTheme.colors.textSecondary}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => setSearchQuery('')}
            hitSlop={8}
            accessibilityLabel="Clear search"
          >
            <X size={16} color={PlutoTheme.colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {availableGroups.length > 2 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.groupChipsRow}
        >
          {availableGroups.map((group) => {
            const active = activeGroup === group;
            return (
              <Pressable
                key={group}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setActiveGroup(group);
                }}
                style={[
                  styles.groupChip,
                  active && {
                    borderColor: accentColor,
                    backgroundColor: accentTint,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.groupChipText,
                    active && {
                      color: accentColor,
                      fontFamily: PlutoTheme.typography.fontFamily.semiBold,
                    },
                  ]}
                >
                  {group}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  const footerNode =
    viewMode === 'grid' && editMode ? (
      <>
        <Divider />
        <View style={styles.editDock}>
          {focusedItem ? (
            <>
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  onChangeCategories(
                    moveCategoryInType(
                      categories,
                      categoryType,
                      focusedItem.id,
                      -1
                    )
                  );
                }}
                disabled={focusedIndex <= 0}
                style={[
                  styles.dockBtn,
                  focusedIndex <= 0 && styles.dockBtnDisabled,
                ]}
              >
                <ArrowLeft
                  size={16}
                  color={PlutoTheme.colors.textPrimary}
                  strokeWidth={1.75}
                />
              </Pressable>

              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  onChangeCategories(
                    moveCategoryInType(
                      categories,
                      categoryType,
                      focusedItem.id,
                      1
                    )
                  );
                }}
                disabled={focusedIndex >= tabCategories.length - 1}
                style={[
                  styles.dockBtn,
                  focusedIndex >= tabCategories.length - 1 &&
                    styles.dockBtnDisabled,
                ]}
              >
                <ArrowRight
                  size={16}
                  color={PlutoTheme.colors.textPrimary}
                  strokeWidth={1.75}
                />
              </Pressable>

              <Pressable
                onPress={() => openEditForm(focusedItem)}
                style={styles.dockBtnWide}
              >
                <Pencil
                  size={15}
                  color={PlutoTheme.colors.textPrimary}
                  strokeWidth={1.75}
                />
                <Text style={styles.dockBtnText}>Edit</Text>
              </Pressable>

              <Pressable
                onPress={() => handleDeleteCategory(focusedItem.id)}
                style={[styles.dockBtnWide, styles.dockDeleteBtn]}
              >
                <Trash2
                  size={15}
                  color={PlutoTheme.colors.red}
                  strokeWidth={1.75}
                />
                <Text style={styles.dockDeleteText}>Remove</Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.editHint}>
              Drag tiles to reorder, or tap a tile to edit / remove
            </Text>
          )}
        </View>
      </>
    ) : viewMode === 'presets' ? (
      <CompactGlossyFooter
        label="Done"
        onPress={() => {
          setViewMode('grid');
          setActiveGroup('All');
          setSearchQuery('');
        }}
        accentColor="#22C55E"
        textColor="#0A0A0B"
      />
    ) : null;

  if (viewMode === 'grid') {
    const q = deferredSearch.trim().toLowerCase();
    const visibleCategories = q
      ? tabCategories.filter((c) => c.name.toLowerCase().includes(q))
      : tabCategories;
    const activePendingCat =
      tabCategories.find((c) => c.id === pendingId) ?? tabCategories[0];

    return (
      <Modal
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={handleBack}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <View style={styles.compactBackdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
            <View style={styles.compactCard}>
              <View style={styles.sheetTopEdge} pointerEvents="none" />
              <View style={styles.dragHandleWrap}>
                <View style={styles.dragHandle} />
              </View>

              <View style={styles.sheetHeader}>
                <Text style={styles.sheetHeaderTitle}>
                  {editMode ? 'Reorder categories' : 'Select category'}
                </Text>
                <View style={styles.sheetHeaderActions}>
                  <Pressable
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setEditMode((prev) => {
                        const next = !prev;
                        if (next) {
                          setGridSearchOpen(false);
                          setSearchQuery('');
                        }
                        return next;
                      });
                      setFocusedEditId(null);
                      setIsDragging(false);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      editMode ? 'Done reordering' : 'Edit categories'
                    }
                    style={({ pressed }) => [pressed && styles.pressed]}
                  >
                    <GlossDarkBox
                      borderRadius={12}
                      style={[
                        styles.headerEditBtn,
                        editMode && styles.headerEditBtnActive,
                      ]}
                    >
                      {editMode ? (
                        <Text style={styles.headerDoneText}>Done</Text>
                      ) : (
                        <>
                          <Pencil
                            size={14}
                            color="#F2F2F2"
                            strokeWidth={1.75}
                          />
                          <Text style={styles.headerEditText}>Edit</Text>
                        </>
                      )}
                    </GlossDarkBox>
                  </Pressable>

                  {!editMode ? (
                    <Pressable
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setGridSearchOpen((prev) => {
                          if (prev) setSearchQuery('');
                          return !prev;
                        });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Search categories"
                      style={({ pressed }) => [pressed && styles.pressed]}
                    >
                      <GlossDarkBox
                        borderRadius={12}
                        style={styles.searchSquareBtn}
                      >
                        <Search
                          size={18}
                          color="#F2F2F2"
                          strokeWidth={1.75}
                        />
                      </GlossDarkBox>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              {gridSearchOpen && !editMode ? (
                <View style={styles.inlineSearchWrap}>
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search categories..."
                    placeholderTextColor="#8A8A8F"
                    autoFocus
                    style={styles.inlineSearchInput}
                  />
                </View>
              ) : null}

              <ScrollView
                style={styles.compactScroll}
                contentContainerStyle={styles.fourColScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                scrollEnabled={!isDragging}
              >
                <View style={styles.fourColGrid}>
                  {visibleCategories.map((cat, idx) => {
                    const isSelected =
                      !editMode && activePendingCat?.id === cat.id;
                    const isFocused = editMode && focusedEditId === cat.id;

                    return (
                      <DraggableCategoryTile
                        key={cat.id}
                        cat={cat}
                        index={idx}
                        totalCount={visibleCategories.length}
                        tileSize={fourColTileSize}
                        colStride={colStride}
                        rowStride={rowStride}
                        editMode={editMode}
                        isSelected={isSelected}
                        isFocused={isFocused}
                        accentColor={accentColor}
                        activeIndexSv={activeIndexSv}
                        hoverIndexSv={hoverIndexSv}
                        translationXSv={translationXSv}
                        translationYSv={translationYSv}
                        onTap={handleTileTap}
                        onLongPressEnterEdit={handleLongPressEnterEdit}
                        onDelete={handleDeleteCategory}
                        onDragStart={handleDragStart}
                        onHapticTick={handleHapticTick}
                        onDragEnd={handleDragEnd}
                      />
                    );
                  })}

                  {!editMode ? (
                    <View
                      style={{ width: fourColTileSize, alignItems: 'center' }}
                    >
                      <Pressable
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setEditMode(false);
                          setFocusedEditId(null);
                          setActiveGroup('All');
                          setSearchQuery('');
                          setViewMode('presets');
                        }}
                        accessibilityRole="button"
                        accessibilityLabel="Add new category"
                        style={({ pressed }) => [
                          styles.tileOuter,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View
                          style={[
                            styles.newDashedBox,
                            {
                              width: fourColTileSize,
                              height: fourColTileSize,
                            },
                          ]}
                        >
                          <Plus size={24} color="#8A8A8F" strokeWidth={1.6} />
                        </View>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.squircleLabel,
                            { width: fourColTileSize },
                          ]}
                        >
                          New
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              </ScrollView>

              {editMode ? (
                footerNode
              ) : (
                <CompactGlossyFooter
                  label="Confirm"
                  onPress={() => {
                    if (activePendingCat) {
                      onSelect(activePendingCat);
                    } else {
                      onClose();
                    }
                  }}
                  accentColor="#22C55E"
                  textColor="#0A0A0B"
                />
              )}
            </View>
          </View>
        </GestureHandlerRootView>
      </Modal>
    );
  }

  return (
    <ExpandableSheet
      visible={visible}
      onClose={onClose}
      onRequestClose={handleBack}
      initialRatio={0.76}
      header={headerNode}
      subHeader={subHeaderNode}
      footer={footerNode}
    >
      {({ onContentScroll, snapToFullScreen }) => {
        if (viewMode === 'presets') {
          return (
            <ScrollView
              style={styles.bodyScroll}
              contentContainerStyle={styles.presetsContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onScroll={onContentScroll}
              scrollEventThrottle={16}
            >
              {renderSearchAndGroups(snapToFullScreen)}

              {filteredPresetGroups.map((group) => (
                <View key={group.groupName} style={styles.presetGroup}>
                  <Text style={styles.presetGroupLabel}>{group.groupName}</Text>
                  <View style={styles.fourColGrid}>
                    {group.items.map((presetItem) => {
                      const added = categories.some(
                        (c) =>
                          c.id === presetItem.id ||
                          (c.type === presetItem.type &&
                            c.name.toLowerCase() ===
                              presetItem.name.toLowerCase())
                      );
                      return (
                        <View
                          key={presetItem.id}
                          style={{ width: fourColTileSize, alignItems: 'center' }}
                        >
                          <Pressable
                            onPress={() => handleTogglePreset(presetItem)}
                            accessibilityRole="button"
                            accessibilityLabel={`${added ? 'Remove' : 'Add'} ${presetItem.name}`}
                            style={({ pressed }) => [
                              styles.tileOuter,
                              pressed && styles.pressed,
                            ]}
                          >
                            <View style={styles.squircleWrap}>
                              <GlossDarkBox
                                borderRadius={18}
                                style={[
                                  styles.squircleBox,
                                  {
                                    width: fourColTileSize,
                                    height: fourColTileSize,
                                  },
                                  added && styles.squircleSelected,
                                ]}
                              >
                                <View style={styles.calmIconWrap}>
                                  <CategoryIcon
                                    categoryId={presetItem.id}
                                    name={presetItem.icon}
                                    emoji={presetItem.emoji}
                                    color={presetItem.color}
                                    size={50}
                                  />
                                </View>
                              </GlossDarkBox>

                              {added ? (
                                <View
                                  style={styles.emeraldCheckBadge}
                                  pointerEvents="none"
                                >
                                  <Check size={11} color="#0A0A0B" strokeWidth={3} />
                                </View>
                              ) : null}
                            </View>

                            <Text
                              numberOfLines={1}
                              adjustsFontSizeToFit
                              minimumFontScale={0.76}
                              style={[
                                styles.squircleLabel,
                                { width: fourColTileSize },
                                added && styles.squircleLabelSelected,
                              ]}
                            >
                              {presetItem.name}
                            </Text>
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
          );
        }

        // Create / Edit Form
        return (
          <ScrollView
            contentContainerStyle={styles.createBody}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={onContentScroll}
            scrollEventThrottle={16}
          >
            <View style={styles.previewRow}>
              <CategoryBadge
                icon={formIcon}
                emoji={formEmoji}
                color={formColor}
                size={64}
                emojiSize={34}
              />
              <View style={styles.previewInputWrap}>
                <Text style={styles.previewHint}>CATEGORY NAME</Text>
                <TextInput
                  value={formName}
                  onChangeText={setFormName}
                  placeholder="e.g. Street Food"
                  placeholderTextColor="#7A7A80"
                  style={styles.ruleInput}
                />
              </View>
            </View>
            <Divider />

            <View style={styles.iconSection}>
              <Text style={styles.sectionCaps}>BADGE COLOR</Text>
              <View style={styles.colorRow}>
                {CATEGORY_COLOR_PALETTE.map((hex) => {
                  const selected = formColor === hex;
                  return (
                    <Pressable
                      key={hex}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setFormColor(hex);
                      }}
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: hex },
                        selected && styles.colorSwatchSelected,
                      ]}
                    >
                      {selected ? (
                        <Check
                          size={14}
                          color={PlutoTheme.colors.textOnGreen}
                          strokeWidth={3}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.iconSection}>
              <Text style={styles.sectionCaps}>PICK ICON</Text>
              <View style={styles.iconGrid}>
                {PICKER_ICON_OPTIONS.map((iconName) => {
                  const selected = formIcon === iconName;
                  return (
                    <Pressable
                      key={iconName}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setFormIcon(iconName);
                      }}
                      style={[
                        styles.iconCell,
                        selected && {
                          borderColor: formColor,
                          backgroundColor: withHexAlpha(formColor, 0.18),
                        },
                      ]}
                    >
                      <CategoryIcon
                        name={iconName}
                        size={22}
                        color={
                          selected
                            ? formColor
                            : PlutoTheme.colors.textPrimary
                        }
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleSaveForm}
              disabled={!formName.trim()}
              style={[
                styles.saveBtn,
                { backgroundColor: formColor },
                !formName.trim() && styles.saveBtnDisabled,
              ]}
            >
              <Text style={[styles.saveBtnText, { color: PlutoTheme.colors.textOnGreen }]}>
                {editingItemId ? 'Save changes' : 'Save category'}
              </Text>
            </Pressable>
          </ScrollView>
        );
      }}
    </ExpandableSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 17,
    color: PlutoTheme.colors.textPrimary,
    marginLeft: 4,
  },
  headerActionBtn: {
    minWidth: 48,
    height: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  headerActionText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: PlutoTheme.colors.textSecondary,
  },
  headerPlusCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2A2A2E',
    backgroundColor: '#161618',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 48,
  },
  modeSwitchRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  modePill: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modePillText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  bodyScroll: {
    flex: 1,
  },
  filterHeader: {
    gap: 10,
    marginBottom: 14,
  },
  searchBar: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 0,
  },
  groupChipsRow: {
    gap: 8,
    paddingRight: 8,
  },
  groupChip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupChipText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: PlutoTheme.colors.textSecondary,
  },
  compactBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'flex-end',
  },
  compactCard: {
    width: '100%',
    backgroundColor: '#121214',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: '#2A2A2E',
    maxHeight: '75%',
    overflow: 'hidden',
  },
  sheetTopEdge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  dragHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 14,
  },
  sheetHeaderTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 20,
    color: '#F2F2F2',
    letterSpacing: -0.3,
  },
  searchSquareBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerEditBtn: {
    height: 44,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  headerEditBtnActive: {
    borderColor: 'rgba(34, 197, 94, 0.45)',
  },
  headerEditText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: '#F2F2F2',
  },
  headerDoneText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
    color: '#22C55E',
  },
  inlineSearchWrap: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  inlineSearchInput: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2E',
    backgroundColor: '#161618',
    paddingHorizontal: 14,
    color: '#F2F2F2',
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
  },
  compactScroll: {
    flexGrow: 0,
  },
  fourColScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  fourColGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tileOuter: {
    alignItems: 'center',
    gap: 6,
  },
  squircleWrap: {
    position: 'relative',
  },
  squircleBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  squircleSelected: {
    borderWidth: 2,
    borderColor: '#22C55E',
  },
  calmIconWrap: {
    opacity: 0.9,
  },
  emeraldCheckBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newDashedBox: {
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#3A3A40',
    backgroundColor: '#161618',
    alignItems: 'center',
    justifyContent: 'center',
  },
  squircleLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 11,
    lineHeight: 14,
    color: '#8A8A8F',
    textAlign: 'center',
  },
  squircleLabelSelected: {
    color: '#F2F2F2',
    fontFamily: PlutoTheme.typography.fontFamily.medium,
  },
  squareLabelCompact: {
    width: 78,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 11,
    lineHeight: 14,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
  gridScrollContent: {
    padding: GRID_HORIZONTAL_PADDING,
    paddingBottom: 28,
  },
  squareGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  squareTile: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  squareTileFocused: {
    borderColor: '#60A5FA',
    backgroundColor: 'rgba(96, 165, 250, 0.12)',
  },
  squareLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    lineHeight: 16,
    color: PlutoTheme.colors.textPrimary,
    textAlign: 'center',
  },
  removeBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#262629',
    borderWidth: 1,
    borderColor: PlutoTheme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSquareTile: {
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addSquareLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 13,
  },
  editDock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    minHeight: 56,
  },
  editHint: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
    textAlign: 'center',
  },
  dockBtn: {
    width: 44,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockBtnDisabled: {
    opacity: 0.35,
  },
  dockBtnWide: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dockBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.textPrimary,
  },
  dockDeleteBtn: {
    borderColor: 'rgba(255, 77, 77, 0.35)',
  },
  dockDeleteText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: PlutoTheme.colors.red,
  },
  presetsContent: {
    padding: GRID_HORIZONTAL_PADDING,
    gap: 16,
    paddingBottom: 28,
  },
  presetsSubtitle: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: PlutoTheme.colors.textSecondary,
  },
  presetGroup: {
    gap: 10,
  },
  presetGroupLabel: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  presetsFooter: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  donePresetsBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donePresetsBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  createBody: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 16,
  },
  previewInputWrap: {
    flex: 1,
    gap: 4,
  },
  previewHint: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  ruleInput: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 18,
    color: PlutoTheme.colors.textPrimary,
    paddingVertical: 4,
  },
  iconSection: {
    paddingTop: 18,
    gap: 10,
  },
  sectionCaps: {
    ...PlutoTheme.typography.sectionLabel,
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.textSecondary,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorSwatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchSelected: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconCell: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    backgroundColor: '#0E0E10',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiOption: {
    fontSize: 26,
  },
  saveBtn: {
    height: 50,
    marginTop: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.35,
  },
  saveBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.72,
  },
});
