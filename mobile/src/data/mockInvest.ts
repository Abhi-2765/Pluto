import type React from 'react';
import {
  Activity,
  Globe,
  ScrollText,
  Wheat,
} from 'lucide-react-native';

import {
  CandlestickIcon,
  GoldBarIcon,
  MutualFundsIcon,
  SilverCoinIcon,
} from '@/components/ui/CustomCategoryIcons';

import { PlutoTheme } from '@/theme/tokens';
import type { InvestmentCategory, InvestmentItem } from '@/types/finance';

export interface InvestmentCategoryMeta {
  category: InvestmentCategory;
  color: string;
  Icon: React.ComponentType<{
    size?: number;
    color?: string;
    strokeWidth?: number;
  }>;
}

export const INVESTMENT_CATEGORIES: readonly InvestmentCategoryMeta[] = [
  {
    category: 'Mutual Funds',
    color: PlutoTheme.colors.green,
    Icon: MutualFundsIcon,
  },
  {
    category: 'Stocks',
    color: PlutoTheme.colors.blue,
    Icon: CandlestickIcon,
  },
  {
    category: 'ETFs',
    color: '#60A5FA',
    Icon: Globe,
  },
  {
    category: 'Bonds',
    color: PlutoTheme.colors.gold,
    Icon: ScrollText,
  },
  {
    category: 'Gold',
    color: PlutoTheme.colors.amber,
    Icon: GoldBarIcon,
  },
  {
    category: 'Silver',
    color: '#D4D4D8',
    Icon: SilverCoinIcon,
  },
  {
    category: 'F&O',
    color: PlutoTheme.colors.red,
    Icon: Activity,
  },
  {
    category: 'Commodities',
    color: PlutoTheme.colors.textSecondary,
    Icon: Wheat,
  },
];

export const CATEGORY_META_MAP: Record<
  InvestmentCategory,
  InvestmentCategoryMeta
> = INVESTMENT_CATEGORIES.reduce(
  (acc, item) => {
    acc[item.category] = item;
    return acc;
  },
  {} as Record<InvestmentCategory, InvestmentCategoryMeta>
);

export const MOCK_INVESTMENTS: InvestmentItem[] = [
  {
    id: 'inv-ppfas',
    name: 'Parag Parikh Flexi Cap',
    category: 'Mutual Funds',
    invested: 290000,
    isSip: true,
    sipAmount: 15000,
    sipStatus: 'Active',
    sipFrequency: 'Monthly',
    nextSipLabel: 'Due in 2 days',
    transactions: [
      { id: 'ht-1', dateLabel: '06 Nov 2026', type: 'SIP', amount: 15000, note: 'Monthly SIP' },
      { id: 'ht-2', dateLabel: '06 Oct 2026', type: 'SIP', amount: 15000, note: 'Monthly SIP' },
      { id: 'ht-3', dateLabel: '14 Aug 2026', type: 'Buy', amount: 260000, note: 'Core lumpsum' },
    ],
  },
  {
    id: 'inv-nifty',
    name: 'Nifty 50 Index Direct',
    category: 'Mutual Funds',
    invested: 135000,
    isSip: true,
    sipAmount: 10000,
    sipStatus: 'Active',
    sipFrequency: 'Monthly',
    nextSipLabel: 'Due 10 Dec',
    transactions: [
      { id: 'ht-4', dateLabel: '10 Nov 2026', type: 'SIP', amount: 10000, note: 'Monthly SIP' },
      { id: 'ht-5', dateLabel: '10 Oct 2026', type: 'SIP', amount: 10000, note: 'Monthly SIP' },
      { id: 'ht-6', dateLabel: '02 Jun 2026', type: 'Buy', amount: 115000, note: 'Initial allocation' },
    ],
  },
  {
    id: 'inv-hdfc',
    name: 'HDFC Bank Ltd',
    category: 'Stocks',
    invested: 115000,
    transactions: [
      { id: 'ht-7', dateLabel: '18 Nov 2026', type: 'Buy', amount: 45000, note: '25 shares' },
      { id: 'ht-8', dateLabel: '12 Jul 2026', type: 'Buy', amount: 70000, note: '40 shares' },
    ],
  },
  {
    id: 'inv-tcs',
    name: 'TCS Ltd',
    category: 'Stocks',
    invested: 65000,
    transactions: [
      { id: 'ht-9', dateLabel: '22 Sep 2026', type: 'Buy', amount: 65000, note: '16 shares' },
    ],
  },
  {
    id: 'inv-etf',
    name: 'Nifty BeES ETF',
    category: 'ETFs',
    invested: 72000,
    isSip: true,
    sipAmount: 5000,
    sipStatus: 'Skipped',
    sipFrequency: 'Monthly',
    nextSipLabel: 'Next skipped',
    transactions: [
      { id: 'ht-10', dateLabel: '05 Oct 2026', type: 'SIP', amount: 5000 },
      { id: 'ht-11', dateLabel: '15 May 2026', type: 'Buy', amount: 67000 },
    ],
  },
  {
    id: 'inv-bond',
    name: 'RBI Floating Rate Bond',
    category: 'Bonds',
    invested: 80000,
    transactions: [
      { id: 'ht-12', dateLabel: '01 Apr 2026', type: 'Buy', amount: 80000, note: '7-yr tenure' },
    ],
  },
  {
    id: 'inv-gold',
    name: 'Sovereign Gold Bond',
    category: 'Gold',
    invested: 74000,
    transactions: [
      { id: 'ht-13', dateLabel: '11 Feb 2026', type: 'Buy', amount: 74000, note: '10g tranche' },
    ],
  },
  {
    id: 'inv-silver',
    name: 'Silver BeES',
    category: 'Silver',
    invested: 34000,
    transactions: [
      { id: 'ht-14', dateLabel: '29 Aug 2026', type: 'Buy', amount: 34000 },
    ],
  },
  {
    id: 'inv-fo',
    name: 'Nifty Call Spread',
    category: 'F&O',
    invested: 28000,
    transactions: [
      { id: 'ht-15', dateLabel: '28 Nov 2026', type: 'Buy', amount: 28000, note: 'Dec expiry margin' },
    ],
  },
  {
    id: 'inv-comm',
    name: 'MCX Crude Mini',
    category: 'Commodities',
    invested: 22000,
    transactions: [
      { id: 'ht-16', dateLabel: '21 Nov 2026', type: 'Buy', amount: 22000 },
    ],
  },
];
