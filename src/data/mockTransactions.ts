import { PlutoTheme } from '@/theme/tokens';
import type { MonthTransactions } from '@/types/finance';

export const MOCK_MONTH_TRANSACTIONS: MonthTransactions[] = [
  {
    key: '2026-11',
    label: 'November 2026',
    spent: 26850,
    income: 58000,
    categories: [
      { label: 'Food', pct: 42, amount: 11277, color: PlutoTheme.colors.red },
      { label: 'Groceries', pct: 28, amount: 7518, color: PlutoTheme.colors.gold },
      { label: 'Transport', pct: 18, amount: 4833, color: PlutoTheme.colors.blue },
      { label: 'Shopping', pct: 12, amount: 3222, color: PlutoTheme.colors.textSecondary },
    ],
    groups: [
      {
        label: '30 NOV',
        items: [
          {
            id: 'nov-1',
            title: 'Blue Tokai',
            meta: 'UPI · HDFC',
            amount: -380,
            tone: 'expense',
            icon: 'coffee',
            kind: 'expense',
            accountId: 'hdfc',
          },
          {
            id: 'nov-2',
            title: 'TechCorp India',
            meta: 'Salary · ICICI',
            amount: 58000,
            tone: 'income',
            showSign: true,
            icon: 'income',
            kind: 'income',
            accountId: 'icici',
          },
        ],
      },
    ],
  },
  {
    key: '2026-12',
    label: 'December 2026',
    spent: 32400,
    income: 58000,
    categories: [
      { label: 'Food', pct: 38, amount: 12312, color: PlutoTheme.colors.red },
      { label: 'Groceries', pct: 24, amount: 7776, color: PlutoTheme.colors.gold },
      { label: 'Transport', pct: 22, amount: 7128, color: PlutoTheme.colors.blue },
      { label: 'Shopping', pct: 16, amount: 5184, color: PlutoTheme.colors.textSecondary },
    ],
    groups: [
      {
        label: 'TODAY',
        items: [
          {
            id: 'dec-1',
            title: 'Swiggy',
            meta: 'UPI · HDFC',
            amount: -485,
            tone: 'expense',
            icon: 'coffee',
            kind: 'expense',
            accountId: 'hdfc',
          },
          {
            id: 'dec-2',
            title: 'Zepto',
            meta: 'UPI · HDFC',
            amount: -1240,
            tone: 'expense',
            icon: 'bag',
            badge: 'Split',
            kind: 'lending',
            accountId: 'hdfc',
          },
          {
            id: 'dec-3',
            title: 'HDFC → Zerodha',
            meta: 'Bank transfer',
            amount: 15000,
            tone: 'transfer',
            icon: 'transfer',
            kind: 'transfer',
            accountId: 'hdfc',
          },
        ],
      },
      {
        label: 'YESTERDAY',
        items: [
          {
            id: 'dec-4',
            title: 'TechCorp India',
            meta: 'Salary · HDFC',
            amount: 58000,
            tone: 'income',
            showSign: true,
            icon: 'income',
            kind: 'income',
            accountId: 'hdfc',
          },
          {
            id: 'dec-5',
            title: 'Shell Fuel',
            meta: 'Credit · ICICI',
            amount: -2100,
            tone: 'expense',
            icon: 'fuel',
            kind: 'expense',
            accountId: 'icici',
          },
        ],
      },
    ],
  },
  {
    key: '2027-01',
    label: 'January 2027',
    spent: 0,
    income: 0,
    categories: [],
    groups: [],
  },
];
