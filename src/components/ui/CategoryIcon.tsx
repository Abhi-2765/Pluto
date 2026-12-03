import React from 'react';
import {
  BookOpen,
  Briefcase,
  Car,
  CircleDot,
  Coffee,
  Dumbbell,
  Film,
  Fuel,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  Music,
  Percent,
  Plane,
  Receipt,
  Shirt,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react-native';

import { PlutoTheme } from '@/theme/tokens';
import type { CategoryIconName } from '@/types/finance';

const ICON_COMPONENTS: Record<
  CategoryIconName,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  utensils: Utensils,
  car: Car,
  'shopping-bag': ShoppingBag,
  receipt: Receipt,
  'heart-pulse': HeartPulse,
  film: Film,
  'graduation-cap': GraduationCap,
  home: Home,
  briefcase: Briefcase,
  percent: Percent,
  gift: Gift,
  'circle-dot': CircleDot,
  coffee: Coffee,
  fuel: Fuel,
  smartphone: Smartphone,
  zap: Zap,
  plane: Plane,
  dumbbell: Dumbbell,
  music: Music,
  'book-open': BookOpen,
  shirt: Shirt,
  laptop: Laptop,
  landmark: Landmark,
  'trending-up': TrendingUp,
};

interface CategoryIconProps {
  name: CategoryIconName;
  size?: number;
  color?: string;
}

export function CategoryIcon({
  name,
  size = 18,
  color = PlutoTheme.colors.textPrimary,
}: CategoryIconProps) {
  const Icon = ICON_COMPONENTS[name] ?? CircleDot;
  return <Icon size={size} color={color} strokeWidth={1.75} />;
}
