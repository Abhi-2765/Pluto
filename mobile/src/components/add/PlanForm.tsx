import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import {
  Landmark,
  Pencil,
  Repeat,
  Search,
  Tag,
  Target,
  TrendingUp,
  X,
} from 'lucide-react-native';

import {
  ErrorBanner,
  parseAmountNumber,
  sanitizeAmountText,
} from '@/components/add/AddFormPrimitives';
import {
  CompactGlossyFooter,
  type DropdownItem,
  GlossDarkBox,
  GlossyDropdown,
  VerticalDateRoller,
} from '@/components/add/GlossyAddPrimitives';
import { formatCalendarDate } from '@/components/ui/DatePickerField';
import { useAccounts } from '@/hooks/useAccounts';
import { useInvestments } from '@/hooks/useInvestments';
import { usePlan } from '@/hooks/usePlan';
import { formatINR, PlutoTheme } from '@/theme/tokens';
import type { BudgetRecurrence } from '@/types/finance';
import { getTodayDate } from '@/utils/ledger';

type PlanMode = 'budget' | 'goal';

const PLAN_BUDGET_PNG = require('../../../assets/icons/plan-budget.png');
const PLAN_GOAL_PNG = require('../../../assets/icons/plan-goal.png');

const PLAN_MODES: readonly DropdownItem<PlanMode>[] = [
  { value: 'budget', label: 'Budget' },
  { value: 'goal', label: 'Goal' },
];

const RECURRENCES: readonly DropdownItem<BudgetRecurrence>[] = [
  { value: 'Monthly', label: 'Monthly' },
  { value: 'Weekly', label: 'Weekly' },
  { value: 'Quarterly', label: 'Quarterly' },
  { value: 'Yearly', label: 'Yearly' },
  { value: 'One-time', label: 'One-time' },
];

interface SavingLocationOption {
  id: string;
  label: string;
  kind: 'Account' | 'Investment';
  sublabel: string;
}

export function PlanForm({
  initialMode = 'budget',
  onSuccess,
}: {
  initialMode?: PlanMode;
  onSuccess: () => void;
}) {
  const { accounts, categories } = useAccounts();
  const { investments } = useInvestments();
  const { createBudget, createGoal } = usePlan();

  const [mode, setMode] = useState<PlanMode>(initialMode);
  const [amountText, setAmountText] = useState('');
  const [name, setName] = useState('');
  const [recurrence, setRecurrence] = useState<BudgetRecurrence>('Monthly');
  const [whereSaving, setWhereSaving] = useState('');
  const [savingTrayOpen, setSavingTrayOpen] = useState(false);
  const [savedText, setSavedText] = useState('');
  const [targetDate, setTargetDate] = useState<Date>(() => {
    const d = getTodayDate();
    d.setMonth(d.getMonth() + 6);
    return d;
  });
  const [error, setError] = useState<string | null>(null);

  const accentColor = mode === 'budget' ? '#22C55E' : PlutoTheme.colors.gold;

  const expenseCategoryOptions = useMemo<DropdownItem<string>[]>(
    () =>
      categories
        .filter((c) => c.type === 'Expense')
        .map((c) => ({
          value: c.name,
          label: c.name,
        })),
    [categories]
  );

  const allSavingLocations = useMemo<SavingLocationOption[]>(() => {
    const accs: SavingLocationOption[] = accounts.map((a) => ({
      id: `acc-${a.id}`,
      label: a.name,
      kind: 'Account',
      sublabel: formatINR(a.balance),
    }));
    const invs: SavingLocationOption[] = investments.map((inv) => ({
      id: `inv-${inv.id}`,
      label: inv.name,
      kind: 'Investment',
      sublabel: `${inv.category} · ${formatINR(inv.invested)}`,
    }));
    return [...accs, ...invs];
  }, [accounts, investments]);

  const filteredSavingLocations = useMemo(() => {
    const q = whereSaving.trim().toLowerCase();
    if (!q) return allSavingLocations;
    return allSavingLocations.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.kind.toLowerCase().includes(q)
    );
  }, [allSavingLocations, whereSaving]);

  const handleSubmit = () => {
    const amount = parseAmountNumber(amountText);
    if (amount <= 0) {
      setError(
        mode === 'budget'
          ? 'Enter a valid budget limit.'
          : 'Enter a valid target amount.'
      );
      return;
    }
    if (!name.trim()) {
      setError(
        mode === 'budget'
          ? 'Enter a budget name or pick a category.'
          : 'Enter a goal name (e.g. Emergency Fund).'
      );
      return;
    }

    if (mode === 'budget') {
      createBudget({
        name: name.trim(),
        recurrence,
        periodLabel:
          recurrence === 'One-time' ? 'One-time' : `${recurrence} cycle`,
        spent: 0,
        limit: amount,
      });
      onSuccess();
      return;
    }

    const saved = Math.max(0, Number(savedText) || 0);
    createGoal({
      name: name.trim(),
      saved,
      target: amount,
      whereSaving: whereSaving.trim() || 'Savings Account',
      targetDate: formatCalendarDate(targetDate),
    });
    onSuccess();
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Amount Row with distinct Budget / Goal 3D PNG */}
        <View style={styles.amountRow}>
          <GlossDarkBox borderRadius={20} style={styles.iconSquare}>
            <Image
              source={mode === 'budget' ? PLAN_BUDGET_PNG : PLAN_GOAL_PNG}
              style={styles.heroPng}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
            />
          </GlossDarkBox>

          <View style={styles.amountInputWrap}>
            <TextInput
              value={amountText ? `₹${amountText}` : ''}
              onChangeText={(t) => {
                setAmountText(sanitizeAmountText(t));
                if (error) setError(null);
              }}
              placeholder="₹0"
              placeholderTextColor="#6B6B70"
              keyboardType="decimal-pad"
              accessibilityLabel={
                mode === 'budget' ? 'Budget limit' : 'Goal target amount'
              }
              selectionColor={accentColor}
              style={styles.amountInput}
            />
          </View>
        </View>

        <View style={styles.errorWrap}>
          <ErrorBanner message={error} />
        </View>

        {mode === 'goal' ? (
          <View style={styles.dateSection}>
            <VerticalDateRoller
              value={targetDate}
              onChange={setTargetDate}
              accentColor={accentColor}
            />
          </View>
        ) : null}

        {/* 50/50 Dropdown Row */}
        <View style={styles.dropdownPairRow}>
          <GlossyDropdown
            title="Plan Type"
            options={PLAN_MODES}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setSavingTrayOpen(false);
              setError(null);
            }}
            accentColor={accentColor}
            variant="pill"
            icon={<Target size={16} color={accentColor} strokeWidth={1.75} />}
          />

          {mode === 'budget' ? (
            <GlossyDropdown
              title="Cycle"
              options={RECURRENCES}
              value={recurrence}
              onChange={setRecurrence}
              accentColor={accentColor}
              variant="pill"
              icon={<Repeat size={16} color="#F2F2F2" strokeWidth={1.75} />}
            />
          ) : (
            <GlossyDropdown
              title="Category Hint"
              options={expenseCategoryOptions}
              value={name || null}
              placeholder="Preset"
              onChange={(catName) => {
                setName(catName);
                if (error) setError(null);
              }}
              accentColor={accentColor}
              variant="pill"
              icon={<Tag size={16} color="#F2F2F2" strokeWidth={1.75} />}
            />
          )}
        </View>

        {/* Hairline Detail Rows */}
        <View style={styles.inputRows}>
          {mode === 'budget' ? (
            <>
              <GlossyDropdown
                title="Category"
                options={expenseCategoryOptions}
                value={name || null}
                placeholder="Pick category (optional)"
                onChange={(catName) => {
                  setName(catName);
                  if (error) setError(null);
                }}
                accentColor={accentColor}
                variant="row"
                icon={<Tag size={18} color="#8A8A8F" strokeWidth={1.75} />}
              />

              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={name}
                    onChangeText={(t) => {
                      setName(t);
                      if (error) setError(null);
                    }}
                    placeholder="Budget name (e.g. Dining Out)"
                    placeholderTextColor="#6B6B70"
                    maxLength={28}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={[styles.inputRow, styles.firstRow]}>
                <View style={styles.inputRowLeft}>
                  <Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={name}
                    onChangeText={(t) => {
                      setName(t);
                      if (error) setError(null);
                    }}
                    placeholder="Goal name (e.g. Emergency Fund)"
                    placeholderTextColor="#6B6B70"
                    maxLength={32}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>

              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Target size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={savedText}
                    onChangeText={(t) => setSavedText(sanitizeAmountText(t))}
                    placeholder="Already saved (₹)"
                    placeholderTextColor="#6B6B70"
                    keyboardType="decimal-pad"
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
              </View>

              {/* Searchable Saving Location (Accounts + Investments + Custom) */}
              <View style={styles.inputRow}>
                <View style={styles.inputRowLeft}>
                  <Search size={18} color="#8A8A8F" strokeWidth={1.75} />
                  <TextInput
                    value={whereSaving}
                    onChangeText={(t) => {
                      setWhereSaving(t);
                      if (!savingTrayOpen) setSavingTrayOpen(true);
                    }}
                    onFocus={() => setSavingTrayOpen(true)}
                    placeholder="Where saving (search account, investment, or type)"
                    placeholderTextColor="#6B6B70"
                    maxLength={40}
                    selectionColor={accentColor}
                    style={styles.textInput}
                  />
                </View>
                {whereSaving.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      setWhereSaving('');
                      setSavingTrayOpen(true);
                    }}
                    hitSlop={8}
                    accessibilityLabel="Clear saving location"
                  >
                    <X size={16} color="#8A8A8F" strokeWidth={1.75} />
                  </Pressable>
                ) : null}
              </View>

              {savingTrayOpen && filteredSavingLocations.length > 0 ? (
                <View style={styles.suggestionsWrap}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={styles.suggestionsContent}
                  >
                    {filteredSavingLocations.map((loc) => {
                      const active =
                        whereSaving.trim().toLowerCase() ===
                        loc.label.toLowerCase();
                      return (
                        <Pressable
                          key={loc.id}
                          onPress={() => {
                            void Haptics.selectionAsync();
                            setWhereSaving(loc.label);
                            setSavingTrayOpen(false);
                          }}
                          style={({ pressed }) => [
                            styles.suggestionChip,
                            active && {
                              borderColor: accentColor,
                              backgroundColor: `${accentColor}18`,
                            },
                            pressed && styles.pressed,
                          ]}
                        >
                          {loc.kind === 'Account' ? (
                            <Landmark
                              size={14}
                              color={active ? accentColor : '#8A8A8F'}
                              strokeWidth={1.75}
                            />
                          ) : (
                            <TrendingUp
                              size={14}
                              color={active ? accentColor : '#8A8A8F'}
                              strokeWidth={1.75}
                            />
                          )}
                          <View>
                            <Text
                              style={[
                                styles.suggestionTitle,
                                active && { color: '#F2F2F2' },
                              ]}
                            >
                              {loc.label}
                            </Text>
                            <Text style={styles.suggestionSub}>
                              {loc.kind} · {loc.sublabel}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>

      <CompactGlossyFooter
        label={mode === 'budget' ? 'Create Budget' : 'Create Goal'}
        onPress={handleSubmit}
        accentColor={accentColor}
        textColor="#0A0A0B"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 6,
    paddingBottom: 24,
  },
  amountRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 24,
  },
  iconSquare: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPng: {
    width: '100%',
    height: '100%',
  },
  amountInputWrap: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amountInput: {
    width: '100%',
    textAlign: 'right',
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  errorWrap: {
    paddingHorizontal: 20,
  },
  dateSection: {
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  dropdownPairRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 22,
  },
  inputRows: {
    marginTop: 2,
  },
  firstRow: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
  },
  inputRow: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  inputRowLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  textInput: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#F2F2F2',
    paddingVertical: 0,
  },
  suggestionsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
    paddingVertical: 10,
  },
  suggestionsContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A2A2E',
    backgroundColor: '#161618',
  },
  suggestionTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 13,
    color: '#F2F2F2',
  },
  suggestionSub: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 11,
    color: '#8A8A8F',
  },
  pressed: {
    opacity: 0.76,
  },
});
