export type TransactionTone =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'investment'
  | 'neutral';

export type LedgerFilterOption =
  | 'All'
  | 'Expenses'
  | 'Income'
  | 'Investments'
  | 'Transfers'
  | 'Lent & Borrowed';

export type TransactionKind =
  | 'expense'
  | 'income'
  | 'investment'
  | 'transfer'
  | 'lending';

export interface ActivityTransaction {
  id: string;
  title: string;
  meta: string;
  amount: number;
  tone: TransactionTone;
  showSign?: boolean;
  emoji?: string;
  categoryId?: string;
  categoryName?: string;
  categoryColor?: string;
  note?: string;
  personalShare?: number; // Your personal expense share inside a split bill
  dateKey?: string; // YYYY-MM-DD
  sourceRef?: string; // Unique key for synced external items (investments, splits, adjustments)
  badge?: string;
  kind?: TransactionKind;
  accountId?: string;
}

export interface DayActivity {
  dateKey: string; // YYYY-MM-DD
  spent: number;
  income: number;
  items: ActivityTransaction[];
  more: ActivityTransaction[];
}

export interface CategorySlice {
  label: string;
  pct: number;
  amount: number;
  color: string;
  emoji?: string;
}

export interface TransactionGroup {
  label: string;
  items: ActivityTransaction[];
}

export interface MonthTransactions {
  key: string; // YYYY-MM
  label: string;
  spent: number;
  income: number;
  categories: CategorySlice[];
  groups: TransactionGroup[];
}

export type TxModalType =
  | 'Expense'
  | 'Income'
  | 'Lent'
  | 'Borrowed'
  | 'Investment'
  | 'Transfer';

export type CategoryType =
  | 'Expense'
  | 'Income'
  | 'Transfer'
  | 'Lending'
  | 'Investment';

export type CategoryIconName =
  // Custom SVGs (domain-specific)
  | 'delivery-box'
  | 'toll-gate'
  | 'lab-flask'
  | 'hanger-iron'
  | 'tax-doc'
  | 'upi-bolt'
  | 'gold-pledge'
  | 'candlestick'
  | 'gold-bar'
  | 'silver-coin'
  | 'ppf-shield'
  | 'sukanya-sprout'
  // Expense - Food & Drink
  | 'utensils'
  | 'shopping-cart'
  | 'cookie'
  | 'cup-soda'
  | 'utensils-crossed'
  // Expense - Transport
  | 'car-taxi-front'
  | 'train-front'
  | 'motorbike'
  | 'fuel'
  | 'circle-parking'
  | 'plane'
  | 'wrench'
  // Expense - Housing
  | 'home'
  | 'hammer'
  | 'building'
  | 'sofa'
  | 'mop-sparkles'
  // Expense - Utilities & Bills & Subscriptions
  | 'zap'
  | 'droplets'
  | 'flame'
  | 'wifi'
  | 'smartphone'
  | 'repeat'
  // Expense - Shopping
  | 'shopping-bag'
  | 'shirt'
  | 'watch'
  | 'sparkles'
  | 'laptop'
  | 'pencil-ruler'
  // Expense - Health & Personal Care
  | 'pill'
  | 'stethoscope'
  | 'dumbbell'
  | 'scissors'
  // Expense - Entertainment & Education
  | 'film'
  | 'gamepad-2'
  | 'ticket'
  | 'trophy'
  | 'compass'
  | 'book-open'
  | 'graduation-cap'
  | 'award'
  | 'printer'
  // Expense - Travel & Family & Social
  | 'bed-double'
  | 'stamp'
  | 'camera'
  | 'luggage'
  | 'tree-palm'
  | 'gift'
  | 'paw-print'
  | 'baby'
  | 'house-heart'
  | 'party-popper'
  | 'hand-heart'
  // Expense - Insurance, Fees, Misc
  | 'shield-check'
  | 'receipt'
  | 'octagon-alert'
  | 'scale'
  | 'package'
  | 'search-x'
  | 'circle-dot'
  // Income
  | 'briefcase'
  | 'clock'
  | 'code-xml'
  | 'scroll-text'
  | 'badge-percent'
  | 'store'
  | 'crown'
  | 'coins'
  | 'pie-chart'
  | 'percent'
  | 'trending-up'
  | 'key-round'
  | 'armchair'
  | 'heart-handshake'
  | 'clover'
  | 'rotate-ccw'
  | 'banknote-arrow-up'
  | 'tag'
  | 'circle-plus'
  // Transfer
  | 'landmark'
  | 'wallet'
  | 'credit-card'
  | 'banknote-arrow-down'
  | 'banknote'
  | 'globe'
  | 'arrow-left-right'
  | 'vault'
  | 'sliders-horizontal'
  | 'flag'
  // Lending & Borrowing
  | 'arrow-up-right'
  | 'arrow-down-left'
  | 'split'
  | 'user-round'
  | 'house-arrow-right'
  | 'car-front'
  | 'book-check'
  | 'briefcase-business'
  | 'gauge'
  | 'credit-card-plus'
  | 'shield-plus'
  | 'calendar-check-2'
  | 'percent-circle'
  | 'circle-check'
  | 'file-x'
  // Investments
  | 'rocket'
  | 'bar-chart-3'
  | 'activity'
  | 'bitcoin'
  | 'lightbulb'
  | 'users-round'
  | 'layers'
  | 'calendar-sync'
  | 'shield-half'
  | 'droplet'
  | 'wheat'
  | 'lock-keyhole'
  | 'piggy-bank'
  | 'file-badge'
  | 'building-2'
  | 'umbrella'
  | 'mail-check'
  | 'map-pin'
  | 'building-complex'
  | 'palette'
  | 'life-buoy'
  | 'mutual-funds';

export interface CategoryItem {
  id: string;
  name: string;
  type: CategoryType;
  emoji: string;
  color: string;
  groupName?: string;
  icon?: CategoryIconName;
  subCategories?: CategoryItem[];
}

export interface CategoryPresetGroup {
  groupName: string;
  items: CategoryItem[];
}
