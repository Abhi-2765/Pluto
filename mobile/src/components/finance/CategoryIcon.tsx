import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import {
  Activity,
  Armchair,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Award,
  Baby,
  BadgePercent,
  Banknote,
  BanknoteArrowDown,
  BanknoteArrowUp,
  BarChart3,
  BedDouble,
  Bitcoin,
  BookCheck,
  BookOpen,
  Briefcase,
  BriefcaseBusiness,
  Building,
  Building2,
  BuildingComplex,
  CalendarCheck2,
  CalendarSync,
  Camera,
  CarFront,
  CarTaxiFront,
  CircleCheck,
  CircleDot,
  CircleParking,
  CirclePlus,
  Clock,
  Clover,
  CodeXml,
  Coins,
  Compass,
  Cookie,
  CreditCard,
  CreditCardPlus,
  Crown,
  CupSoda,
  Droplet,
  Droplets,
  Dumbbell,
  FileBadge,
  FileX,
  Film,
  Flag,
  Flame,
  Fuel,
  Gamepad2,
  Gauge,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  HandHeart,
  HeartHandshake,
  Home,
  HouseArrowRight,
  HouseHeart,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  LifeBuoy,
  Lightbulb,
  LockKeyhole,
  Luggage,
  MailCheck,
  MapPin,
  MopSparkles,
  Motorbike,
  OctagonAlert,
  Package,
  Palette,
  PartyPopper,
  PawPrint,
  PencilRuler,
  Percent,
  PercentCircle,
  PieChart,
  PiggyBank,
  Pill,
  Plane,
  Printer,
  Receipt,
  Repeat,
  Rocket,
  RotateCcw,
  Scale,
  Scissors,
  ScrollText,
  SearchX,
  ShieldCheck,
  ShieldHalf,
  ShieldPlus,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Sofa,
  Sparkles,
  Split,
  Stamp,
  Stethoscope,
  Store,
  Tag,
  Ticket,
  TrainFront,
  TreePalm,
  TrendingUp,
  Trophy,
  Umbrella,
  UserRound,
  UsersRound,
  Utensils,
  UtensilsCrossed,
  Vault,
  Wallet,
  Watch,
  Wheat,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react-native';

import {
  CUSTOM_CATEGORY_ICONS,
  MutualFundsIcon,
  type SvgIconProps,
} from '@/components/finance/CustomCategoryIcons';
import {
  CATEGORY_PNG_ICONS,
  ICON_NAME_PNG_FALLBACK,
} from '@/theme/categoryPngIcons';
import { FLATICON_GLYPHS } from '@/theme/flaticonGlyphs';
import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryIconName,
  CategoryType,
  TxModalType,
} from '@/types/finance';

const ICON_COMPONENTS: Record<
  CategoryIconName,
  React.ComponentType<SvgIconProps>
> = {
  ...CUSTOM_CATEGORY_ICONS,
  utensils: Utensils,
  'shopping-cart': ShoppingCart,
  cookie: Cookie,
  'cup-soda': CupSoda,
  'utensils-crossed': UtensilsCrossed,
  'car-taxi-front': CarTaxiFront,
  'train-front': TrainFront,
  motorbike: Motorbike,
  fuel: Fuel,
  'circle-parking': CircleParking,
  plane: Plane,
  wrench: Wrench,
  home: Home,
  hammer: Hammer,
  building: Building,
  sofa: Sofa,
  'mop-sparkles': MopSparkles,
  zap: Zap,
  droplets: Droplets,
  flame: Flame,
  wifi: Wifi,
  smartphone: Smartphone,
  repeat: Repeat,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  watch: Watch,
  sparkles: Sparkles,
  laptop: Laptop,
  'pencil-ruler': PencilRuler,
  pill: Pill,
  stethoscope: Stethoscope,
  dumbbell: Dumbbell,
  scissors: Scissors,
  film: Film,
  'gamepad-2': Gamepad2,
  ticket: Ticket,
  trophy: Trophy,
  compass: Compass,
  'book-open': BookOpen,
  'graduation-cap': GraduationCap,
  award: Award,
  printer: Printer,
  'bed-double': BedDouble,
  stamp: Stamp,
  camera: Camera,
  luggage: Luggage,
  'tree-palm': TreePalm,
  gift: Gift,
  'paw-print': PawPrint,
  baby: Baby,
  'house-heart': HouseHeart,
  'party-popper': PartyPopper,
  'hand-heart': HandHeart,
  'shield-check': ShieldCheck,
  receipt: Receipt,
  'octagon-alert': OctagonAlert,
  scale: Scale,
  package: Package,
  'search-x': SearchX,
  'circle-dot': CircleDot,
  briefcase: Briefcase,
  clock: Clock,
  'code-xml': CodeXml,
  'scroll-text': ScrollText,
  'badge-percent': BadgePercent,
  store: Store,
  crown: Crown,
  coins: Coins,
  'pie-chart': PieChart,
  percent: Percent,
  'trending-up': TrendingUp,
  'key-round': KeyRound,
  armchair: Armchair,
  'heart-handshake': HeartHandshake,
  clover: Clover,
  'rotate-ccw': RotateCcw,
  'banknote-arrow-up': BanknoteArrowUp,
  tag: Tag,
  'circle-plus': CirclePlus,
  landmark: Landmark,
  wallet: Wallet,
  'credit-card': CreditCard,
  'banknote-arrow-down': BanknoteArrowDown,
  banknote: Banknote,
  globe: Globe,
  'arrow-left-right': ArrowLeftRight,
  vault: Vault,
  'sliders-horizontal': SlidersHorizontal,
  flag: Flag,
  'arrow-up-right': ArrowUpRight,
  'arrow-down-left': ArrowDownLeft,
  split: Split,
  'user-round': UserRound,
  'house-arrow-right': HouseArrowRight,
  'car-front': CarFront,
  'book-check': BookCheck,
  'briefcase-business': BriefcaseBusiness,
  gauge: Gauge,
  'credit-card-plus': CreditCardPlus,
  'shield-plus': ShieldPlus,
  'calendar-check-2': CalendarCheck2,
  'percent-circle': PercentCircle,
  'circle-check': CircleCheck,
  'file-x': FileX,
  rocket: Rocket,
  'bar-chart-3': BarChart3,
  activity: Activity,
  bitcoin: Bitcoin,
  lightbulb: Lightbulb,
  'users-round': UsersRound,
  layers: Layers,
  'calendar-sync': CalendarSync,
  'shield-half': ShieldHalf,
  droplet: Droplet,
  wheat: Wheat,
  'lock-keyhole': LockKeyhole,
  'piggy-bank': PiggyBank,
  'file-badge': FileBadge,
  'building-2': Building2,
  umbrella: Umbrella,
  'mail-check': MailCheck,
  'map-pin': MapPin,
  'building-complex': BuildingComplex,
  palette: Palette,
  'life-buoy': LifeBuoy,
  'mutual-funds': MutualFundsIcon,
};

const TYPE_ACCENT_COLORS: Record<CategoryType, string> = {
  Expense: PlutoTheme.colors.red,
  Income: PlutoTheme.colors.green,
  Transfer: PlutoTheme.colors.blue,
  Lending: PlutoTheme.colors.amber,
  Investment: PlutoTheme.colors.gold,
};

/** Maps a transaction or category type to its symbolic Pluto accent color. */
export function getCategoryAccentColor(type: CategoryType | TxModalType): string {
  if (type === 'Lent' || type === 'Borrowed') {
    return TYPE_ACCENT_COLORS.Lending;
  }
  return TYPE_ACCENT_COLORS[type] ?? PlutoTheme.colors.green;
}

/** Returns readable foreground text color on a symbolic accent background. */
export function getAccentContrastColor(type: CategoryType | TxModalType): string {
  if (type === 'Expense' || type === 'Transfer') {
    return PlutoTheme.colors.textPrimary;
  }
  return PlutoTheme.colors.textOnGreen;
}

/** Converts a 6-digit hex color to an rgba string with the requested alpha. */
export function withHexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const EMOJI_TO_ICON_NAME: Record<string, CategoryIconName> = {
  // Food & Drink
  '🍽️': 'utensils',
  '🛒': 'shopping-cart',
  '🍪': 'cookie',
  '☕': 'cup-soda',
  '🥡': 'delivery-box',
  '🛵': 'delivery-box',
  '🍱': 'utensils-crossed',
  '🍕': 'utensils',
  '🍔': 'utensils',
  '🍜': 'utensils',
  '🍺': 'cup-soda',
  '🎂': 'party-popper',
  // Transport
  '🚕': 'car-taxi-front',
  '🚇': 'train-front',
  '🚌': 'train-front',
  '🏍️': 'motorbike',
  '🚲': 'motorbike',
  '⛽': 'fuel',
  '🅿️': 'circle-parking',
  '🛣️': 'toll-gate',
  '✈️': 'plane',
  '🔧': 'wrench',
  // Housing & Utilities
  '🏠': 'home',
  '🔨': 'hammer',
  '🏢': 'building',
  '🛋️': 'sofa',
  '🧹': 'mop-sparkles',
  '⚡': 'zap',
  '💡': 'lightbulb',
  '💧': 'droplets',
  '🔥': 'flame',
  '📶': 'wifi',
  '📱': 'smartphone',
  '📺': 'repeat',
  // Shopping
  '🛍️': 'shopping-bag',
  '👕': 'shirt',
  '⌚': 'watch',
  '✨': 'sparkles',
  '💻': 'laptop',
  '🎧': 'laptop',
  '👟': 'shopping-bag',
  '✏️': 'pencil-ruler',
  // Health & Personal Care
  '💊': 'pill',
  '🩺': 'stethoscope',
  '🧪': 'lab-flask',
  '🏋️': 'dumbbell',
  '💇': 'scissors',
  '🧺': 'mutual-funds',
  // Entertainment & Education
  '🎬': 'film',
  '🎵': 'film',
  '🎮': 'gamepad-2',
  '🎟️': 'ticket',
  '🏆': 'trophy',
  '🧭': 'compass',
  '📚': 'book-open',
  '🎓': 'graduation-cap',
  '🏅': 'award',
  '🖨️': 'printer',
  // Travel & Family
  '🏨': 'bed-double',
  '🛂': 'stamp',
  '📸': 'camera',
  '🧳': 'luggage',
  '🏝️': 'tree-palm',
  '🎁': 'gift',
  '🐾': 'paw-print',
  '👶': 'baby',
  '🏡': 'house-heart',
  '🎉': 'party-popper',
  '🤲': 'hand-heart',
  // Insurance, Taxes & Misc
  '🛡️': 'shield-check',
  '🧾': 'tax-doc',
  '📑': 'receipt',
  '🚨': 'octagon-alert',
  '🏛️': 'scale',
  '📦': 'package',
  '🔎': 'search-x',
  '🔖': 'circle-dot',
  // Income
  '💼': 'briefcase',
  '⏱️': 'clock',
  '🧑‍💻': 'code-xml',
  '📜': 'scroll-text',
  '🏪': 'store',
  '👑': 'crown',
  '🪙': 'coins',
  '💹': 'trending-up',
  '🏦': 'landmark',
  '📈': 'candlestick',
  '🔑': 'key-round',
  '🪑': 'armchair',
  '🍀': 'clover',
  '↩️': 'rotate-ccw',
  '💸': 'receipt',
  '🏷️': 'tag',
  '💰': 'banknote-arrow-up',
  // Transfers & Lending
  '👛': 'wallet',
  '💳': 'credit-card',
  '🏧': 'banknote-arrow-down',
  '💵': 'banknote',
  '🌍': 'globe',
  '🔄': 'arrow-left-right',
  '🔐': 'vault',
  '⚖️': 'sliders-horizontal',
  '🏁': 'flag',
  '📤': 'arrow-up-right',
  '🤝': 'split',
  '🔁': 'calendar-sync',
  '✅': 'circle-check',
  '🚗': 'car-front',
  '📉': 'gauge',
  '％': 'percent-circle',
  '🗑️': 'file-x',
  // Investments
  '🚀': 'rocket',
  '🌐': 'globe',
  '📊': 'mutual-funds',
  '₿': 'bitcoin',
  '👥': 'users-round',
  '🥇': 'gold-bar',
  '⚪': 'silver-coin',
  '🥈': 'silver-coin',
  '🌾': 'wheat',
  '🔒': 'lock-keyhole',
  '🐷': 'piggy-bank',
  '☂️': 'umbrella',
  '🌱': 'sukanya-sprout',
  '📮': 'mail-check',
  '🏘️': 'map-pin',
  '🏙️': 'building-complex',
  '🎨': 'palette',
  '🛟': 'life-buoy',
};

interface CategoryIconProps {
  categoryId?: string;
  name?: CategoryIconName;
  emoji?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

/** Renders a Flaticon PNG if bundled for categoryId, otherwise a flat Flaticon UIcon glyph / Lucide icon. */
export function CategoryIcon({
  categoryId,
  name,
  emoji,
  size = 18,
  color = PlutoTheme.colors.textPrimary,
  strokeWidth = 1.85,
}: CategoryIconProps) {
  const resolvedName = name ?? (emoji ? EMOJI_TO_ICON_NAME[emoji] : undefined);
  const pngSource =
    (categoryId ? CATEGORY_PNG_ICONS[categoryId] : undefined) ??
    (resolvedName ? ICON_NAME_PNG_FALLBACK[resolvedName] : undefined);
  if (pngSource) {
    return (
      <Image
        source={pngSource}
        style={{ width: size, height: size }}
        contentFit="contain"
        cachePolicy="memory-disk"
        transition={0}
      />
    );
  }
  const glyph = resolvedName ? FLATICON_GLYPHS[resolvedName] : undefined;
  if (glyph) {
    return (
      <Text
        style={{
          fontFamily: 'FlaticonRR',
          fontSize: size,
          lineHeight: Math.round(size * 1.15),
          color,
        }}
      >
        {glyph}
      </Text>
    );
  }
  const Icon = (resolvedName ? ICON_COMPONENTS[resolvedName] : undefined) ?? CircleDot;
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}

interface CategoryBadgeProps {
  categoryId?: string;
  icon?: CategoryIconName;
  emoji?: string;
  color?: string;
  size?: number;
  emojiSize?: number;
  style?: ViewStyle;
}

/** Rounded flat-icon badge with a soft color-tinted fill and hairline border. */
export function CategoryBadge({
  categoryId,
  icon,
  emoji,
  color = PlutoTheme.colors.textSecondary,
  size = 42,
  emojiSize = 20,
  style,
}: CategoryBadgeProps) {
  const radius = Math.round(size * 0.32);
  const resolvedName = icon ?? (emoji ? EMOJI_TO_ICON_NAME[emoji] : undefined);
  const hasPng = Boolean(categoryId && CATEGORY_PNG_ICONS[categoryId]);
  return (
    <View
      style={[
        badgeStyles.badge,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: hasPng ? 'transparent' : withHexAlpha(color, 0.14),
          borderColor: hasPng ? 'transparent' : withHexAlpha(color, 0.28),
        },
        style,
      ]}
    >
      <CategoryIcon
        categoryId={categoryId}
        name={resolvedName}
        emoji={emoji}
        size={hasPng ? size : emojiSize}
        color={color}
        strokeWidth={1.85}
      />
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
