import type React from 'react';
import {
  BarChart3,
  Coins,
  Flame,
  Landmark,
  Layers,
  Shield,
  TrendingUp,
  Zap,
} from 'lucide-react-native';

import { PlutoTheme } from '@/theme/tokens';
import type { InvestmentCategory } from '@/types/investments';
import type { CategoryIconName } from '@/types/transactions';

export const SYSTEM_TX_META = {
  expense: { emoji: '💸', color: PlutoTheme.colors.red },
  income: { emoji: '💰', color: PlutoTheme.colors.green },
  transfer: { emoji: '🔁', color: PlutoTheme.colors.blue },
  adjust: { emoji: '⚖️', color: PlutoTheme.colors.amber },
  emi: { emoji: '🏦', color: PlutoTheme.colors.red },
  cardPay: { emoji: '💳', color: PlutoTheme.colors.amber },
  lent: { emoji: '🤝', color: '#A5B4FC' },
  borrowed: { emoji: '📥', color: PlutoTheme.colors.red },
  settled: { emoji: '✅', color: PlutoTheme.colors.green },
  split: { emoji: '🧾', color: '#818CF8' },
} as const;

export const INVESTMENT_CATEGORY_EMOJI: Record<
  InvestmentCategory,
  { emoji: string; color: string; icon: CategoryIconName; categoryId: string }
> = {
  'Mutual Funds': {
    emoji: '📊',
    color: PlutoTheme.colors.blue,
    icon: 'mutual-funds',
    categoryId: 'inv-mf',
  },
  Stocks: {
    emoji: '📈',
    color: PlutoTheme.colors.green,
    icon: 'candlestick',
    categoryId: 'inv-stocks',
  },
  ETFs: {
    emoji: '🧺',
    color: '#14B8A6',
    icon: 'layers',
    categoryId: 'inv-etfs',
  },
  Bonds: {
    emoji: '🏛️',
    color: '#A5B4FC',
    icon: 'landmark',
    categoryId: 'inv-bonds',
  },
  Gold: {
    emoji: '🪙',
    color: PlutoTheme.colors.gold,
    icon: 'gold-bar',
    categoryId: 'inv-gold',
  },
  Silver: {
    emoji: '🥈',
    color: '#C0C0C8',
    icon: 'silver-coin',
    categoryId: 'inv-silver',
  },
  'F&O': {
    emoji: '⚡',
    color: PlutoTheme.colors.amber,
    icon: 'zap',
    categoryId: 'inv-fno',
  },
  Commodities: {
    emoji: '🛢️',
    color: '#F97316',
    icon: 'wheat',
    categoryId: 'inv-commodities',
  },
};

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
  { category: 'Mutual Funds', color: PlutoTheme.colors.blue, Icon: BarChart3 },
  { category: 'Stocks', color: PlutoTheme.colors.green, Icon: TrendingUp },
  { category: 'ETFs', color: '#14B8A6', Icon: Layers },
  { category: 'Bonds', color: '#A5B4FC', Icon: Landmark },
  { category: 'Gold', color: PlutoTheme.colors.gold, Icon: Coins },
  { category: 'Silver', color: '#C0C0C8', Icon: Shield },
  { category: 'F&O', color: PlutoTheme.colors.amber, Icon: Zap },
  { category: 'Commodities', color: '#F97316', Icon: Flame },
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

export function getLimitLeftColor(ratioUsed: number): string {
  if (ratioUsed >= 0.9) return PlutoTheme.colors.red;
  if (ratioUsed >= 0.7) return PlutoTheme.colors.amber;
  return PlutoTheme.colors.green;
}
