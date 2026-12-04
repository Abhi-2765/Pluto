import React, {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
} from 'lucide-react-native';

import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { Divider } from '@/components/ui/Divider';
import { CATEGORY_ICONS } from '@/data/mockCategories';
import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryIconName,
  CategoryItem,
  CategoryType,
  TxModalType,
} from '@/types/finance';

const BASE_TYPES: CategoryType[] = ['Expense', 'Income', 'Investment'];

function mapTxTypeToCategoryType(txType: TxModalType): CategoryType {
  if (txType === 'Income') return 'Income';
  if (txType === 'Investment') return 'Investment';
  return 'Expense';
}

interface CategoryModalProps {
  visible: boolean;
  txType: TxModalType;
  categories: CategoryItem[];
  selectedId?: string;
  onSelect: (category: CategoryItem) => void;
  onCreateCategory: (
    category: CategoryItem,
    parentId?: string
  ) => void;
  onClose: () => void;
}

export function CategoryModal({
  visible,
  txType,
  categories,
  selectedId,
  onSelect,
  onCreateCategory,
  onClose,
}: CategoryModalProps) {
  const initialCatType = mapTxTypeToCategoryType(txType);

  const orderedTabs = useMemo(() => {
    return [
      initialCatType,
      ...BASE_TYPES.filter((t) => t !== initialCatType),
    ];
  }, [initialCatType]);

  const [activeTab, setActiveTab] = useState<CategoryType>(initialCatType);
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [creating, setCreating] = useState(false);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<CategoryType>(initialCatType);
  const [isSub, setIsSub] = useState(false);
  const [parentId, setParentId] = useState<string>('');
  const [newIcon, setNewIcon] = useState<CategoryIconName>('utensils');

  useEffect(() => {
    if (visible) {
      setActiveTab(initialCatType);
      setNewType(initialCatType);
      setSearch('');
      setCreating(false);
    }
  }, [visible, initialCatType]);

  const filteredCategories = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return categories
      .filter((c) => c.type === activeTab)
      .filter((c) => {
        if (!q) return true;
        const matchMain = c.name.toLowerCase().includes(q);
        const matchSub = c.subCategories?.some((s) =>
          s.name.toLowerCase().includes(q)
        );
        return matchMain || matchSub;
      });
  }, [categories, activeTab, deferredSearch]);

  const parentCandidates = useMemo(
    () => categories.filter((c) => c.type === newType),
    [categories, newType]
  );

  useEffect(() => {
    if (isSub && !parentId && parentCandidates.length > 0) {
      setParentId(parentCandidates[0].id);
    }
  }, [isSub, parentId, parentCandidates]);

  const toggleExpand = (id: string) => {
    void Haptics.selectionAsync();
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveNew = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const created: CategoryItem = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      type: newType,
      icon: newIcon,
    };

    onCreateCategory(created, isSub ? parentId : undefined);
    setNewName('');
    setIsSub(false);
    setCreating(false);
    onSelect(created);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={creating ? () => setCreating(false) : onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <Pressable style={styles.scrim} onPress={onClose} />

        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              onPress={creating ? () => setCreating(false) : onClose}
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
            <Text style={styles.headerTitle}>
              {creating ? 'Create category' : 'Category'}
            </Text>
          </View>
          <Divider />

          {!creating ? (
            <>
              {/* Search */}
              <View style={styles.searchWrap}>
                <Search
                  size={16}
                  color="#9A9A9A"
                  strokeWidth={1.75}
                />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search categories"
                  placeholderTextColor="#9A9A9A"
                  style={styles.searchInput}
                />
              </View>
              <Divider />

              {/* Segmented Text Tabs */}
              <View style={styles.tabsRow}>
                {orderedTabs.map((tab) => {
                  const active = tab === activeTab;
                  return (
                    <Pressable
                      key={tab}
                      onPress={() => {
                        void Haptics.selectionAsync();
                        setActiveTab(tab);
                      }}
                      style={[styles.tabBtn, active && styles.tabBtnActive]}
                    >
                      <Text
                        style={[styles.tabText, active && styles.tabTextActive]}
                      >
                        {tab}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Divider />

              {/* Category List */}
              <ScrollView
                style={styles.list}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {filteredCategories.map((cat) => {
                  const hasSubs = (cat.subCategories?.length ?? 0) > 0;
                  const isExpanded =
                    !!expandedIds[cat.id] || deferredSearch.trim().length > 0;
                  const isSelected = selectedId === cat.id;

                  return (
                    <View key={cat.id}>
                      <View style={styles.catRow}>
                        <Pressable
                          onPress={() => {
                            void Haptics.selectionAsync();
                            onSelect(cat);
                          }}
                          style={styles.catMainPress}
                        >
                          <CategoryIcon
                            name={cat.icon}
                            size={18}
                            color={
                              isSelected
                                ? PlutoTheme.colors.green
                                : PlutoTheme.colors.textPrimary
                            }
                          />
                          <Text
                            style={[
                              styles.catName,
                              isSelected && styles.catNameSelected,
                            ]}
                          >
                            {cat.name}
                          </Text>
                        </Pressable>

                        {hasSubs ? (
                          <Pressable
                            onPress={() => toggleExpand(cat.id)}
                            accessibilityLabel={`Expand ${cat.name}`}
                            style={styles.expandBtn}
                          >
                            {isExpanded ? (
                              <ChevronDown
                                size={18}
                                color="#9A9A9A"
                                strokeWidth={1.75}
                              />
                            ) : (
                              <ChevronRight
                                size={18}
                                color="#9A9A9A"
                                strokeWidth={1.75}
                              />
                            )}
                          </Pressable>
                        ) : null}
                      </View>
                      <Divider />

                      {hasSubs && isExpanded
                        ? cat.subCategories!.map((sub) => {
                            const subSelected = selectedId === sub.id;
                            return (
                              <View key={sub.id}>
                                <Pressable
                                  onPress={() => {
                                    void Haptics.selectionAsync();
                                    onSelect(sub);
                                  }}
                                  style={styles.subRow}
                                >
                                  <CategoryIcon
                                    name={sub.icon}
                                    size={16}
                                    color={
                                      subSelected
                                        ? PlutoTheme.colors.green
                                        : '#9A9A9A'
                                    }
                                  />
                                  <Text
                                    style={[
                                      styles.subName,
                                      subSelected && styles.catNameSelected,
                                    ]}
                                  >
                                    {sub.name}
                                  </Text>
                                </Pressable>
                                <Divider />
                              </View>
                            );
                          })
                        : null}
                    </View>
                  );
                })}
              </ScrollView>

              <Divider />
              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  setNewType(activeTab);
                  setCreating(true);
                }}
                style={({ pressed }) => [
                  styles.createRow,
                  pressed && styles.pressed,
                ]}
              >
                <Plus
                  size={18}
                  color={PlutoTheme.colors.green}
                  strokeWidth={2}
                />
                <Text style={styles.createText}>Create category</Text>
              </Pressable>
            </>
          ) : (
            <ScrollView
              contentContainerStyle={styles.createBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Name */}
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Name</Text>
                <TextInput
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Category name"
                  placeholderTextColor="#9A9A9A"
                  style={styles.ruleInput}
                />
              </View>
              <Divider />

              {/* Type */}
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Type</Text>
                <View style={styles.inlineChoices}>
                  {BASE_TYPES.map((t) => {
                    const active = newType === t;
                    return (
                      <Pressable
                        key={t}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setNewType(t);
                          setParentId('');
                        }}
                        style={[styles.choiceBtn, active && styles.choiceActive]}
                      >
                        <Text
                          style={[
                            styles.choiceText,
                            active && styles.choiceTextActive,
                          ]}
                        >
                          {t}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <Divider />

              {/* Main or Sub */}
              <View style={styles.ruleRow}>
                <Text style={styles.ruleLabel}>Level</Text>
                <View style={styles.inlineChoices}>
                  {[
                    { label: 'Main category', val: false },
                    { label: 'Sub-category', val: true },
                  ].map((opt) => {
                    const active = isSub === opt.val;
                    return (
                      <Pressable
                        key={opt.label}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setIsSub(opt.val);
                        }}
                        style={[styles.choiceBtn, active && styles.choiceActive]}
                      >
                        <Text
                          style={[
                            styles.choiceText,
                            active && styles.choiceTextActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <Divider />

              {/* Parent Picker if Sub-category */}
              {isSub ? (
                <>
                  <View style={styles.parentBlock}>
                    <Text style={styles.ruleLabel}>Parent</Text>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.parentScroll}
                    >
                      {parentCandidates.map((p) => {
                        const active = p.id === parentId;
                        return (
                          <Pressable
                            key={p.id}
                            onPress={() => {
                              void Haptics.selectionAsync();
                              setParentId(p.id);
                            }}
                            style={[
                              styles.choiceBtn,
                              active && styles.choiceActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.choiceText,
                                active && styles.choiceTextActive,
                              ]}
                            >
                              {p.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                  <Divider />
                </>
              ) : null}

              {/* 24-Icon Grid (5 columns) */}
              <View style={styles.iconSection}>
                <Text style={styles.ruleLabel}>Icon</Text>
                <View style={styles.iconGrid}>
                  {CATEGORY_ICONS.map((iconName) => {
                    const selected = newIcon === iconName;
                    return (
                      <Pressable
                        key={iconName}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          setNewIcon(iconName);
                        }}
                        style={[
                          styles.iconCell,
                          selected && styles.iconCellSelected,
                        ]}
                      >
                        <CategoryIcon
                          name={iconName}
                          size={20}
                          color={
                            selected
                              ? PlutoTheme.colors.green
                              : PlutoTheme.colors.textPrimary
                          }
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                onPress={handleSaveNew}
                disabled={!newName.trim()}
                style={[
                  styles.saveBtn,
                  !newName.trim() && styles.saveBtnDisabled,
                ]}
              >
                <Text style={styles.saveBtnText}>Save category</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  sheet: {
    backgroundColor: '#161618',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderTopWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    height: '82%',
  },
  header: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    width: 44,
    height: 44,
    marginLeft: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 16,
    color: PlutoTheme.colors.textPrimary,
  },
  searchWrap: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#080808',
  },
  searchInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  tabBtn: {
    paddingVertical: 12,
    paddingRight: 20,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: PlutoTheme.colors.green,
  },
  tabText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: '#9A9A9A',
  },
  tabTextActive: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    color: PlutoTheme.colors.green,
  },
  list: {
    flex: 1,
  },
  catRow: {
    minHeight: 48,
    paddingLeft: 16,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catMainPress: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  catName: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  catNameSelected: {
    color: PlutoTheme.colors.green,
  },
  expandBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRow: {
    minHeight: 44,
    paddingLeft: 48,
    paddingRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#121214',
  },
  subName: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 14,
    color: PlutoTheme.colors.textPrimary,
  },
  createRow: {
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  createText: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    color: PlutoTheme.colors.green,
  },
  pressed: {
    opacity: 0.7,
  },
  createBody: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  ruleRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  ruleLabel: {
    width: 104,
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: '#9A9A9A',
  },
  ruleInput: {
    flex: 1,
    minHeight: 44,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: PlutoTheme.colors.textPrimary,
  },
  inlineChoices: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    backgroundColor: '#080808',
  },
  choiceActive: {
    borderColor: PlutoTheme.colors.green,
  },
  choiceText: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: '#9A9A9A',
  },
  choiceTextActive: {
    color: PlutoTheme.colors.green,
  },
  parentBlock: {
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  parentScroll: {
    gap: 6,
  },
  iconSection: {
    paddingTop: 14,
    gap: 12,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconCell: {
    width: '18%',
    aspectRatio: 1,
    minHeight: 44,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    backgroundColor: '#080808',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCellSelected: {
    borderColor: PlutoTheme.colors.green,
  },
  saveBtn: {
    marginTop: 20,
    height: 52,
    borderRadius: 6,
    backgroundColor: PlutoTheme.colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.35,
  },
  saveBtnText: {
    fontFamily: PlutoTheme.typography.fontFamily.bold,
    fontSize: 15,
    color: PlutoTheme.colors.textOnGreen,
  },
});
