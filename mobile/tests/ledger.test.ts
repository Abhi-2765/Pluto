import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMonthGrid,
  clampDay,
  computeCategorySlices,
  dateKeyToMonthKey,
  formatGroupLabel,
  formatMonthLabel,
  groupLabelToSortKey,
  mapTxTypeToCategoryType,
  pad2,
  parseDateKey,
  parseDateLabelToKey,
  removeTxFromDayActivities,
  removeTxFromMonths,
  TODAY_DATE_KEY,
  toDateKey,
  upsertTxInDayActivities,
  upsertTxInMonths,
  YESTERDAY_DATE_KEY,
} from '@/utils/ledger';
import { makeInitials } from '@/utils/lending';
import {
  computeDebtFreeLabel,
  computeMonthlyEquivalentEmi,
  getFrequencyUnit,
} from '@/utils/loans';
import { getLimitLeftColor } from '@/theme/visuals';
import { formatOrdinalDay } from '@/utils/creditCards';
import type {
  ActivityTransaction,
  DayActivity,
  LoanItem,
  MonthTransactions,
} from '@/types/finance';

test('date helpers: pad2, toDateKey, parseDateKey, clampDay', () => {
  assert.equal(pad2(4), '04');
  assert.equal(pad2(12), '12');

  const d = parseDateKey('2026-12-04');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 11);
  assert.equal(d.getDate(), 4);
  assert.equal(toDateKey(d), '2026-12-04');

  assert.equal(clampDay('0', 15), 15);
  assert.equal(clampDay('-5', 15), 15);
  assert.equal(clampDay('45', 15), 31);
  assert.equal(clampDay('abc', 10), 10);
  assert.equal(clampDay('18', 10), 18);
});

test('date label parsing & group sorting', () => {
  assert.equal(parseDateLabelToKey('2026-11-05'), '2026-11-05');
  assert.equal(parseDateLabelToKey('Today, 04 Dec'), TODAY_DATE_KEY);
  assert.equal(parseDateLabelToKey('Yesterday'), YESTERDAY_DATE_KEY);
  assert.equal(parseDateLabelToKey('04 Dec 2026'), '2026-12-04');
  assert.equal(dateKeyToMonthKey('2026-12-04'), '2026-12');
  assert.equal(formatMonthLabel('2026-12'), 'December 2026');
  assert.equal(formatGroupLabel(TODAY_DATE_KEY), 'TODAY');
  assert.equal(formatGroupLabel(YESTERDAY_DATE_KEY), 'YESTERDAY');
  assert.equal(formatGroupLabel('2026-10-09'), '09 OCT');
  assert.equal(groupLabelToSortKey('09 OCT', '2026-10'), '2026-10-09');
});

test('buildMonthGrid builds 7-column Monday-first calendar rows', () => {
  const { cells, rows } = buildMonthGrid(2026, 11); // Dec 2026 (starts Tuesday)
  assert.equal(cells.length % 7, 0);
  assert.equal(rows[0].length, 7);
  assert.equal(cells[0], null); // Mon
  assert.equal(cells[1], 1); // Tue
  assert.equal(cells.filter((c) => c !== null).length, 31);
});

test('mapTxTypeToCategoryType maps Lent/Borrowed to Lending', () => {
  assert.equal(mapTxTypeToCategoryType('Lent'), 'Lending');
  assert.equal(mapTxTypeToCategoryType('Borrowed'), 'Lending');
  assert.equal(mapTxTypeToCategoryType('Expense'), 'Expense');
  assert.equal(mapTxTypeToCategoryType('Income'), 'Income');
  assert.equal(mapTxTypeToCategoryType('Investment'), 'Investment');
  assert.equal(mapTxTypeToCategoryType('Transfer'), 'Transfer');
});

test('upsertTxInMonths & removeTxFromMonths: expense, income, transfer, and duplicate sourceRef', () => {
  let months: MonthTransactions[] = [];

  const expense: ActivityTransaction = {
    id: 'tx-1',
    sourceRef: 'exp:1',
    title: 'Groceries',
    meta: 'Expense · HDFC',
    amount: -450.55,
    tone: 'expense',
    kind: 'expense',
    categoryName: 'Food',
    categoryColor: '#EF4444',
    dateKey: '2026-12-05',
    accountId: '1',
  };

  const income: ActivityTransaction = {
    id: 'tx-2',
    sourceRef: 'inc:1',
    title: 'Salary',
    meta: 'Income · HDFC',
    amount: 50000,
    tone: 'income',
    kind: 'income',
    categoryName: 'Salary',
    categoryColor: '#10B981',
    dateKey: '2026-12-01',
    accountId: '1',
  };

  const transfer: ActivityTransaction = {
    id: 'tx-3',
    sourceRef: 'trf:1',
    title: 'HDFC → SBI',
    meta: 'Self Transfer · HDFC',
    amount: 5000,
    tone: 'transfer',
    kind: 'transfer',
    dateKey: '2026-12-05',
    accountId: '1',
  };

  months = upsertTxInMonths(months, expense);
  months = upsertTxInMonths(months, income);
  months = upsertTxInMonths(months, transfer);

  assert.equal(months.length, 1);
  assert.equal(months[0].key, '2026-12');
  assert.equal(months[0].spent, 450.55);
  assert.equal(months[0].income, 50000); // transfer must NOT count as income

  // Upserting with same sourceRef replaces instead of duplicating
  const updatedExpense: ActivityTransaction = {
    ...expense,
    id: 'tx-1-new',
    amount: -600.25,
  };
  months = upsertTxInMonths(months, updatedExpense);
  const allItems = months[0].groups.flatMap((g) => g.items);
  assert.equal(allItems.filter((i) => i.sourceRef === 'exp:1').length, 1);
  assert.equal(months[0].spent, 600.25);

  // Moving to another month via upsert with same sourceRef removes from old month
  months = upsertTxInMonths(months, { ...updatedExpense, dateKey: '2026-11-20' });
  assert.equal(months.length, 2);
  const nov = months.find((m) => m.key === '2026-11')!;
  const dec = months.find((m) => m.key === '2026-12')!;
  assert.equal(nov.spent, 600.25);
  assert.equal(dec.spent, 0);

  // Removing by sourceRef cleans up totals
  months = removeTxFromMonths(months, 'inc:1', true);
  assert.equal(months.find((m) => m.key === '2026-12')!.income, 0);
});

test('upsertTxInMonths: log-only investment does not add to spent/income', () => {
  let months: MonthTransactions[] = [];
  const logOnlyInv: ActivityTransaction = {
    id: 'inv-log-1',
    sourceRef: 'inv:1:1',
    title: 'Nifty 50 Index',
    meta: 'Mutual Funds · Log only',
    amount: 2500,
    tone: 'investment',
    kind: 'investment',
    dateKey: '2026-12-03',
  };
  months = upsertTxInMonths(months, logOnlyInv);
  assert.equal(months[0].spent, 0);
  assert.equal(months[0].income, 0);
  assert.equal(months[0].categories.length, 0); // excluded from expense chart
});

test('upsertTxInDayActivities & removeTxFromDayActivities: totals and cleanup', () => {
  let days: Record<string, DayActivity> = {};
  const tx: ActivityTransaction = {
    id: 'd-1',
    sourceRef: 'src:d-1',
    title: 'Coffee',
    meta: 'Expense',
    amount: -120,
    tone: 'expense',
    kind: 'expense',
    dateKey: '2026-12-10',
    accountId: '1',
  };
  days = upsertTxInDayActivities(days, tx);
  assert.equal(days['2026-12-10'].spent, 120);
  assert.equal(days['2026-12-10'].items.length, 1);

  days = upsertTxInDayActivities(days, { ...tx, amount: -200 });
  assert.equal(days['2026-12-10'].spent, 200);
  assert.equal(days['2026-12-10'].items.length, 1);

  days = removeTxFromDayActivities(days, 'src:d-1', true);
  assert.equal(days['2026-12-10'], undefined);
});

test('computeCategorySlices: expense uses personalShare for lending and percentages sum to 100', () => {
  const groups = [
    {
      label: 'TODAY',
      items: [
        {
          id: '1',
          title: 'Dinner Split',
          meta: 'Split',
          amount: -1200,
          personalShare: 400,
          tone: 'expense' as const,
          kind: 'lending' as const,
          categoryName: 'Food',
          categoryColor: '#EF4444',
        },
        {
          id: '2',
          title: 'Cab',
          meta: 'Expense',
          amount: -600,
          tone: 'expense' as const,
          kind: 'expense' as const,
          categoryName: 'Transport',
          categoryColor: '#3B82F6',
        },
      ],
    },
  ];

  const slices = computeCategorySlices(groups, 'expense');
  assert.equal(slices.length, 2);
  assert.equal(slices[0].label, 'Transport');
  assert.equal(slices[0].amount, 600);
  assert.equal(slices[1].label, 'Food');
  assert.equal(slices[1].amount, 400);
  assert.equal(
    slices.reduce((s, c) => s + c.pct, 0),
    100
  );
});

test('lending, loans, and creditCard utility functions', () => {
  assert.equal(makeInitials('Abhiram Nair'), 'AN');
  assert.equal(makeInitials('Rohan'), 'RO');
  assert.equal(makeInitials('   '), '??');

  assert.equal(getFrequencyUnit('Weekly'), 'wk');
  assert.equal(getFrequencyUnit('Monthly'), 'mo');
  assert.equal(getFrequencyUnit('Quarterly'), 'qtr');
  assert.equal(getFrequencyUnit('Half-Yearly'), '6m');
  assert.equal(getFrequencyUnit('Yearly'), 'yr');

  const loans: LoanItem[] = [
    {
      id: '1',
      name: 'Home Loan',
      outstanding: 100000,
      emiAmount: 10000,
      interestRate: 8.5,
      interestPeriod: 'Yearly',
      repaymentFrequency: 'Monthly',
      dueDay: 5,
      paidInstallments: 2,
      totalInstallments: 12,
      isCurrentPeriodPaid: false,
    },
    {
      id: '2',
      name: 'Bike Loan',
      outstanding: 12000,
      emiAmount: 3000,
      interestRate: 10,
      interestPeriod: 'Yearly',
      repaymentFrequency: 'Quarterly',
      dueDay: 10,
      paidInstallments: 4,
      totalInstallments: 4,
      isCurrentPeriodPaid: true,
    },
  ];
  assert.equal(computeMonthlyEquivalentEmi(loans), 11000);
  assert.notEqual(computeDebtFreeLabel(loans), 'Debt free');
  assert.equal(computeDebtFreeLabel([loans[1]]), 'Debt free');

  assert.equal(formatOrdinalDay(1), '1st');
  assert.equal(formatOrdinalDay(2), '2nd');
  assert.equal(formatOrdinalDay(3), '3rd');
  assert.equal(formatOrdinalDay(11), '11th');
  assert.equal(formatOrdinalDay(22), '22nd');

  assert.equal(getLimitLeftColor(0.95), getLimitLeftColor(0.9));
  assert.notEqual(getLimitLeftColor(0.75), getLimitLeftColor(0.5));
});
