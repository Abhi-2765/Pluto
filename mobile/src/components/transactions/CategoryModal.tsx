import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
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
  CategoryBadge,
  CategoryIcon,
  EMOJI_TO_ICON_NAME,
  getAccentContrastColor,
  getCategoryAccentColor,
  withHexAlpha,
} from '@/components/ui/CategoryIcon';
import { Divider } from '@/components/ui/Divider';
import { ExpandableSheet } from '@/components/ui/ExpandableSheet';
import {
  CATEGORY_COLOR_PALETTE,
  CATEGORY_PRESET_GROUPS,
} from '@/data/mockCategories';
import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryIconName,
  CategoryItem,
  CategoryType,
  TxModalType,
} from '@/types/finance';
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
  const [editMode, setEditMode] = useState(false);
  const [focusedEditId, setFocusedEditId] = useState<string | null>(null);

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
      setEditMode(false);
      setFocusedEditId(null);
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
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>
      <Divider />
    </>
  );

  const subHeaderNode =
    viewMode === 'presets' || (viewMode === 'form' && !editingItemId) ? (
      <>
        <View style={styles.modeSwitchRow}>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setViewMode('presets');
              setActiveGroup('All');
            }}
            style={[
              styles.modePill,
              viewMode === 'presets' && {
                borderColor: accentColor,
                backgroundColor: accentTint,
              },
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                viewMode === 'presets' && {
                  fontFamily: PlutoTheme.typography.fontFamily.semiBold,
                  color: accentColor,
                },
              ]}
            >
              From presets
            </Text>
          </Pressable>

          <Pressable
            onPress={openCreateForm}
            style={[
              styles.modePill,
              viewMode === 'form' && {
                borderColor: accentColor,
                backgroundColor: accentTint,
              },
            ]}
          >
            <Text
              style={[
                styles.modePillText,
                viewMode === 'form' && {
                  fontFamily: PlutoTheme.typography.fontFamily.semiBold,
                  color: accentColor,
                },
              ]}
            >
              Create custom
            </Text>
          </Pressable>
        </View>
        <Divider />
      </>
    ) : null;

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
              Tap a category to reorder or edit, or tap × to remove
            </Text>
          )}
        </View>
      </>
    ) : viewMode === 'presets' ? (
      <>
        <Divider />
        <View style={styles.presetsFooter}>
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setViewMode('grid');
              setActiveGroup('All');
              setSearchQuery('');
            }}
            style={[styles.donePresetsBtn, { backgroundColor: accentColor }]}
          >
            <Text style={[styles.donePresetsBtnText, { color: contrastColor }]}>
              Done
            </Text>
          </Pressable>
        </View>
      </>
    ) : null;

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
        if (viewMode === 'grid') {
          return (
            <ScrollView
              style={styles.bodyScroll}
              contentContainerStyle={styles.gridScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              onScroll={onContentScroll}
              scrollEventThrottle={16}
            >
              {renderSearchAndGroups(snapToFullScreen)}

              <View style={styles.squareGrid}>
                {filteredGridCategories.map((cat) => {
                  const isSelected = !editMode && selectedId === cat.id;
                  const isFocused = editMode && focusedEditId === cat.id;
                  const tileColor = cat.color || accentColor;

                  return (
                    <View
                      key={cat.id}
                      style={{ width: tileWidth, height: tileHeight }}
                    >
                      <Pressable
                        onPress={() => {
                          void Haptics.selectionAsync();
                          if (editMode) {
                            setFocusedEditId((prev) =>
                              prev === cat.id ? null : cat.id
                            );
                          } else {
                            onSelect(cat);
                          }
                        }}
                        onLongPress={() => {
                          void Haptics.impactAsync(
                            Haptics.ImpactFeedbackStyle.Light
                          );
                          setEditMode(true);
                          setFocusedEditId(cat.id);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={cat.name}
                        style={({ pressed }) => [
                          styles.squareTile,
                          isSelected && {
                            borderColor: tileColor,
                            backgroundColor: withHexAlpha(tileColor, 0.16),
                          },
                          isFocused && styles.squareTileFocused,
                          pressed && styles.pressed,
                        ]}
                      >
                        <CategoryBadge
                          icon={cat.icon}
                          emoji={cat.emoji}
                          color={tileColor}
                          size={48}
                          emojiSize={26}
                        />
                        <Text
                          numberOfLines={2}
                          style={[
                            styles.squareLabel,
                            isSelected && { color: PlutoTheme.colors.textPrimary },
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </Pressable>

                      {editMode ? (
                        <Pressable
                          onPress={() => handleDeleteCategory(cat.id)}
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
                    </View>
                  );
                })}

                {/* Trailing "+" Tile */}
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
                  accessibilityLabel="Add category from presets or create new"
                  style={({ pressed }) => [
                    styles.addSquareTile,
                    {
                      width: tileWidth,
                      height: tileHeight,
                      borderColor: withHexAlpha(accentColor, 0.5),
                      backgroundColor: withHexAlpha(accentColor, 0.06),
                    },
                    pressed && styles.pressed,
                  ]}
                >
                  <Plus size={28} color={accentColor} strokeWidth={2} />
                  <Text style={[styles.addSquareLabel, { color: accentColor }]}>
                    Add more
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          );
        }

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

              <Text style={styles.presetsSubtitle}>
                Tap any category to add or remove it from your {lowerType} grid.
              </Text>

              {filteredPresetGroups.map((group) => (
                <View key={group.groupName} style={styles.presetGroup}>
                  <Text style={styles.presetGroupLabel}>{group.groupName}</Text>
                  <View style={styles.squareGrid}>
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
                          style={{ width: tileWidth, height: tileHeight }}
                        >
                          <Pressable
                            onPress={() => handleTogglePreset(presetItem)}
                            accessibilityRole="button"
                            accessibilityLabel={`${added ? 'Remove' : 'Add'} ${presetItem.name}`}
                            style={({ pressed }) => [
                              styles.squareTile,
                              added && {
                                borderColor: presetItem.color,
                                backgroundColor: withHexAlpha(
                                  presetItem.color,
                                  0.15
                                ),
                              },
                              pressed && styles.pressed,
                            ]}
                          >
                            <CategoryBadge
                              icon={presetItem.icon}
                              emoji={presetItem.emoji}
                              color={presetItem.color}
                              size={48}
                              emojiSize={26}
                            />
                            <Text
                              numberOfLines={2}
                              style={styles.squareLabel}
                            >
                              {presetItem.name}
                            </Text>
                          </Pressable>

                          {added ? (
                            <View
                              style={[
                                styles.addedBadge,
                                { backgroundColor: presetItem.color },
                              ]}
                              pointerEvents="none"
                            >
                              <Check
                                size={11}
                                color={PlutoTheme.colors.textOnGreen}
                                strokeWidth={2.75}
                              />
                            </View>
                          ) : null}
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
    borderWidth: 1,
    borderColor: PlutoTheme.colors.hairline,
    backgroundColor: '#0E0E10',
    paddingHorizontal: 8,
    paddingVertical: 10,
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
