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
import type { InvestmentCategory } from '@/types/finance';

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
