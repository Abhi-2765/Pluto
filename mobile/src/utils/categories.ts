import { PlutoTheme } from '@/theme/tokens';
import type {
  CategoryIconName,
  CategoryItem,
  CategoryType,
  InvestmentCategory,
} from '@/types/finance';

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

export const CATEGORY_COLOR_PALETTE: readonly string[] = [
  '#00E57A',
  '#2F6BFF',
  '#E8C468',
  '#FF4D4D',
  '#F5A623',
  '#14B8A6',
  '#A855F7',
  '#EC4899',
  '#F97316',
  '#6366F1',
];

export interface DefaultCategorySeed {
  name: string;
  type: CategoryType;
  emoji: string;
  color: string;
  groupName?: string;
}

export const DEFAULT_CATEGORIES: readonly DefaultCategorySeed[] = [
  { name: 'Food & Dining', type: 'Expense', emoji: '🍽️', color: '#F97316', groupName: 'Food & Drink' },
  { name: 'Groceries', type: 'Expense', emoji: '🛒', color: '#00E57A', groupName: 'Food & Drink' },
  { name: 'Coffee & Tea', type: 'Expense', emoji: '☕', color: '#F5A623', groupName: 'Food & Drink' },
  { name: 'Transport', type: 'Expense', emoji: '🚗', color: '#2F6BFF', groupName: 'Transport' },
  { name: 'Fuel', type: 'Expense', emoji: '⛽', color: '#EF4444', groupName: 'Transport' },
  { name: 'Housing & Rent', type: 'Expense', emoji: '🏠', color: '#A855F7', groupName: 'Housing' },
  { name: 'Bills & Utilities', type: 'Expense', emoji: '💡', color: '#F5A623', groupName: 'Utilities & Bills' },
  { name: 'Shopping', type: 'Expense', emoji: '🛍️', color: '#EC4899', groupName: 'Shopping' },
  { name: 'Health', type: 'Expense', emoji: '🩺', color: '#14B8A6', groupName: 'Health & Care' },
  { name: 'Entertainment', type: 'Expense', emoji: '🎬', color: '#6366F1', groupName: 'Entertainment & Edu' },
  { name: 'Salary', type: 'Income', emoji: '💼', color: '#00E57A', groupName: 'Earnings' },
  { name: 'Allowance', type: 'Income', emoji: '🪙', color: '#E8C468', groupName: 'Earnings' },
  { name: 'Freelance', type: 'Income', emoji: '🧑‍💻', color: '#2F6BFF', groupName: 'Earnings' },
  { name: 'Dividends', type: 'Income', emoji: '💹', color: '#E8C468', groupName: 'Returns' },
  { name: 'Refunds', type: 'Income', emoji: '↩️', color: '#14B8A6', groupName: 'Other' },
  { name: 'Mutual Funds', type: 'Investment', emoji: '📊', color: '#2F6BFF', groupName: 'Investments' },
  { name: 'Stocks', type: 'Investment', emoji: '📈', color: '#00E57A', groupName: 'Investments' },
  { name: 'Gold', type: 'Investment', emoji: '🥇', color: '#E8C468', groupName: 'Investments' },
  { name: 'Transfer', type: 'Transfer', emoji: '🔄', color: '#2F6BFF', groupName: 'Transfers' },
];

export interface CategoryPresetGroup {
  groupName: string;
  items: CategoryItem[];
}

export const CATEGORY_PRESET_GROUPS: Record<CategoryType, CategoryPresetGroup[]> = {
  Expense: [
    {
      groupName: 'Food & Drink',
      items: [
        { id: 'preset-exp-food', name: 'Dining Out', type: 'Expense', emoji: '🍽️', icon: 'utensils', color: '#F97316' },
        { id: 'preset-exp-groceries', name: 'Groceries', type: 'Expense', emoji: '🛒', icon: 'shopping-cart', color: '#00E57A' },
        { id: 'preset-exp-coffee', name: 'Coffee & Tea', type: 'Expense', emoji: '☕', icon: 'cup-soda', color: '#F5A623' },
        { id: 'preset-exp-snacks', name: 'Snacks & Bakery', type: 'Expense', emoji: '🍪', icon: 'cookie', color: '#E8C468' },
        { id: 'preset-exp-delivery', name: 'Food Delivery', type: 'Expense', emoji: '🛵', icon: 'delivery-box', color: '#FF4D4D' },
        { id: 'preset-exp-tiffin', name: 'Tiffin & Meals', type: 'Expense', emoji: '🍱', icon: 'utensils-crossed', color: '#14B8A6' },
      ],
    },
    {
      groupName: 'Transport',
      items: [
        { id: 'preset-exp-cab', name: 'Cab & Auto', type: 'Expense', emoji: '🚕', icon: 'car-taxi-front', color: '#F5A623' },
        { id: 'preset-exp-metro', name: 'Metro & Train', type: 'Expense', emoji: '🚆', icon: 'train-front', color: '#2F6BFF' },
        { id: 'preset-exp-bike', name: 'Two-Wheeler', type: 'Expense', emoji: '🏍️', icon: 'motorbike', color: '#6366F1' },
        { id: 'preset-exp-fuel', name: 'Fuel', type: 'Expense', emoji: '⛽', icon: 'fuel', color: '#FF4D4D' },
        { id: 'preset-exp-parking', name: 'Parking', type: 'Expense', emoji: '🅿️', icon: 'circle-parking', color: '#14B8A6' },
        { id: 'preset-exp-toll', name: 'FASTag & Tolls', type: 'Expense', emoji: '🛣️', icon: 'toll-gate', color: '#A855F7' },
        { id: 'preset-exp-flight', name: 'Flights', type: 'Expense', emoji: '✈️', icon: 'plane', color: '#2F6BFF' },
        { id: 'preset-exp-service', name: 'Vehicle Service', type: 'Expense', emoji: '🔧', icon: 'wrench', color: '#8E8E93' },
      ],
    },
    {
      groupName: 'Housing',
      items: [
        { id: 'preset-exp-rent', name: 'House Rent', type: 'Expense', emoji: '🏠', icon: 'home', color: '#A855F7' },
        { id: 'preset-exp-maint', name: 'Repairs & Hardware', type: 'Expense', emoji: '🔨', icon: 'hammer', color: '#F5A623' },
        { id: 'preset-exp-society', name: 'Society Dues', type: 'Expense', emoji: '🏢', icon: 'building', color: '#2F6BFF' },
        { id: 'preset-exp-furniture', name: 'Furniture', type: 'Expense', emoji: '🛋️', icon: 'sofa', color: '#E8C468' },
        { id: 'preset-exp-maid', name: 'Maid & Cleaning', type: 'Expense', emoji: '🧹', icon: 'mop-sparkles', color: '#14B8A6' },
      ],
    },
    {
      groupName: 'Utilities & Bills',
      items: [
        { id: 'preset-exp-elec', name: 'Electricity', type: 'Expense', emoji: '⚡', icon: 'zap', color: '#F5A623' },
        { id: 'preset-exp-water', name: 'Water Bill', type: 'Expense', emoji: '💧', icon: 'droplets', color: '#2F6BFF' },
        { id: 'preset-exp-gas', name: 'Cooking Gas', type: 'Expense', emoji: '🔥', icon: 'flame', color: '#F97316' },
        { id: 'preset-exp-wifi', name: 'Broadband & Wi-Fi', type: 'Expense', emoji: '📶', icon: 'wifi', color: '#14B8A6' },
        { id: 'preset-exp-mobile', name: 'Mobile Recharge', type: 'Expense', emoji: '📱', icon: 'smartphone', color: '#00E57A' },
        { id: 'preset-exp-subs', name: 'Subscriptions', type: 'Expense', emoji: '🔁', icon: 'repeat', color: '#6366F1' },
        { id: 'preset-exp-upi', name: 'UPI Misc', type: 'Expense', emoji: '⚡', icon: 'upi-bolt', color: '#A855F7' },
      ],
    },
    {
      groupName: 'Shopping',
      items: [
        { id: 'preset-exp-shopping', name: 'Shopping', type: 'Expense', emoji: '🛍️', icon: 'shopping-bag', color: '#EC4899' },
        { id: 'preset-exp-clothes', name: 'Clothing', type: 'Expense', emoji: '👕', icon: 'shirt', color: '#6366F1' },
        { id: 'preset-exp-watch', name: 'Accessories', type: 'Expense', emoji: '⌚', icon: 'watch', color: '#E8C468' },
        { id: 'preset-exp-beauty', name: 'Personal Care', type: 'Expense', emoji: '✨', icon: 'sparkles', color: '#EC4899' },
        { id: 'preset-exp-tech', name: 'Electronics', type: 'Expense', emoji: '💻', icon: 'laptop', color: '#2F6BFF' },
        { id: 'preset-exp-stationery', name: 'Stationery', type: 'Expense', emoji: '✏️', icon: 'pencil-ruler', color: '#F5A623' },
        { id: 'preset-exp-laundry', name: 'Laundry & Iron', type: 'Expense', emoji: '👔', icon: 'hanger-iron', color: '#14B8A6' },
      ],
    },
    {
      groupName: 'Health & Care',
      items: [
        { id: 'preset-exp-meds', name: 'Medicines', type: 'Expense', emoji: '💊', icon: 'pill', color: '#FF4D4D' },
        { id: 'preset-exp-doctor', name: 'Doctor & Clinic', type: 'Expense', emoji: '🩺', icon: 'stethoscope', color: '#14B8A6' },
        { id: 'preset-exp-lab', name: 'Lab Tests', type: 'Expense', emoji: '🧪', icon: 'lab-flask', color: '#A855F7' },
        { id: 'preset-exp-gym', name: 'Gym & Fitness', type: 'Expense', emoji: '🏋️', icon: 'dumbbell', color: '#00E57A' },
        { id: 'preset-exp-salon', name: 'Salon & Grooming', type: 'Expense', emoji: '💇', icon: 'scissors', color: '#EC4899' },
      ],
    },
    {
      groupName: 'Entertainment & Edu',
      items: [
        { id: 'preset-exp-movies', name: 'Movies & OTT', type: 'Expense', emoji: '🎬', icon: 'film', color: '#6366F1' },
        { id: 'preset-exp-gaming', name: 'Gaming', type: 'Expense', emoji: '🎮', icon: 'gamepad-2', color: '#A855F7' },
        { id: 'preset-exp-events', name: 'Events & Tickets', type: 'Expense', emoji: '🎟️', icon: 'ticket', color: '#EC4899' },
        { id: 'preset-exp-sports', name: 'Sports', type: 'Expense', emoji: '🏆', icon: 'trophy', color: '#E8C468' },
        { id: 'preset-exp-books', name: 'Books', type: 'Expense', emoji: '📚', icon: 'book-open', color: '#2F6BFF' },
        { id: 'preset-exp-courses', name: 'Courses & Tuition', type: 'Expense', emoji: '🎓', icon: 'graduation-cap', color: '#00E57A' },
        { id: 'preset-exp-print', name: 'Printing & Docs', type: 'Expense', emoji: '🖨️', icon: 'printer', color: '#8E8E93' },
      ],
    },
    {
      groupName: 'Travel & Family',
      items: [
        { id: 'preset-exp-hotel', name: 'Hotels & Stays', type: 'Expense', emoji: '🏨', icon: 'bed-double', color: '#2F6BFF' },
        { id: 'preset-exp-visa', name: 'Passport & Visa', type: 'Expense', emoji: '🛂', icon: 'stamp', color: '#6366F1' },
        { id: 'preset-exp-luggage', name: 'Trips & Holidays', type: 'Expense', emoji: '🧳', icon: 'luggage', color: '#14B8A6' },
        { id: 'preset-exp-vacation', name: 'Vacation', type: 'Expense', emoji: '🏝️', icon: 'tree-palm', color: '#00E57A' },
        { id: 'preset-exp-gifts', name: 'Gifts', type: 'Expense', emoji: '🎁', icon: 'gift', color: '#EC4899' },
        { id: 'preset-exp-pets', name: 'Pets', type: 'Expense', emoji: '🐾', icon: 'paw-print', color: '#F5A623' },
        { id: 'preset-exp-baby', name: 'Kids & Baby', type: 'Expense', emoji: '👶', icon: 'baby', color: '#E8C468' },
        { id: 'preset-exp-family', name: 'Family Support', type: 'Expense', emoji: '🏡', icon: 'house-heart', color: '#A855F7' },
        { id: 'preset-exp-party', name: 'Celebrations', type: 'Expense', emoji: '🎉', icon: 'party-popper', color: '#F97316' },
        { id: 'preset-exp-charity', name: 'Donations', type: 'Expense', emoji: '🤲', icon: 'hand-heart', color: '#00E57A' },
      ],
    },
    {
      groupName: 'Insurance, Tax & Misc',
      items: [
        { id: 'preset-exp-insurance', name: 'Insurance', type: 'Expense', emoji: '🛡️', icon: 'shield-check', color: '#14B8A6' },
        { id: 'preset-exp-tax', name: 'Taxes & Filing', type: 'Expense', emoji: '🧾', icon: 'tax-doc', color: '#F5A623' },
        { id: 'preset-exp-fees', name: 'Bank & Late Fees', type: 'Expense', emoji: '📑', icon: 'receipt', color: '#FF4D4D' },
        { id: 'preset-exp-fines', name: 'Fines & Penalties', type: 'Expense', emoji: '🚨', icon: 'octagon-alert', color: '#EF4444' },
        { id: 'preset-exp-legal', name: 'Legal & Govt', type: 'Expense', emoji: '🏛️', icon: 'scale', color: '#8E8E93' },
        { id: 'preset-exp-courier', name: 'Courier & Postage', type: 'Expense', emoji: '📦', icon: 'package', color: '#F97316' },
        { id: 'preset-exp-misc', name: 'Miscellaneous', type: 'Expense', emoji: '🔖', icon: 'circle-dot', color: '#8E8E93' },
      ],
    },
  ],
  Income: [
    {
      groupName: 'Earnings',
      items: [
        { id: 'preset-inc-salary', name: 'Salary', type: 'Income', emoji: '💼', icon: 'briefcase', color: '#00E57A' },
        { id: 'preset-inc-allowance', name: 'Allowance', type: 'Income', emoji: '🪙', icon: 'coins', color: '#E8C468' },
        { id: 'preset-inc-overtime', name: 'Overtime & Shift', type: 'Income', emoji: '⏱️', icon: 'clock', color: '#14B8A6' },
        { id: 'preset-inc-freelance', name: 'Freelance', type: 'Income', emoji: '🧑‍💻', icon: 'code-xml', color: '#2F6BFF' },
        { id: 'preset-inc-consulting', name: 'Consulting', type: 'Income', emoji: '📜', icon: 'scroll-text', color: '#6366F1' },
        { id: 'preset-inc-business', name: 'Business Revenue', type: 'Income', emoji: '🏪', icon: 'store', color: '#F5A623' },
        { id: 'preset-inc-bonus', name: 'Bonus', type: 'Income', emoji: '👑', icon: 'crown', color: '#E8C468' },
      ],
    },
    {
      groupName: 'Returns & Passive',
      items: [
        { id: 'preset-inc-dividends', name: 'Dividends', type: 'Income', emoji: '💹', icon: 'trending-up', color: '#E8C468' },
        { id: 'preset-inc-interest', name: 'Bank Interest', type: 'Income', emoji: '🪙', icon: 'coins', color: '#14B8A6' },
        { id: 'preset-inc-rental', name: 'Rental Income', type: 'Income', emoji: '🔑', icon: 'key-round', color: '#A855F7' },
        { id: 'preset-inc-royalty', name: 'Royalties', type: 'Income', emoji: '🪑', icon: 'armchair', color: '#EC4899' },
        { id: 'preset-inc-cashback', name: 'Cashback & Rewards', type: 'Income', emoji: '🍀', icon: 'clover', color: '#00E57A' },
        { id: 'preset-inc-refunds', name: 'Refunds', type: 'Income', emoji: '↩️', icon: 'rotate-ccw', color: '#14B8A6' },
        { id: 'preset-inc-gift', name: 'Gift Received', type: 'Income', emoji: '💰', icon: 'banknote-arrow-up', color: '#E8C468' },
        { id: 'preset-inc-sale', name: 'Sold Item', type: 'Income', emoji: '🏷️', icon: 'tag', color: '#F97316' },
      ],
    },
  ],
  Investment: [
    {
      groupName: 'Market & Funds',
      items: [
        { id: 'preset-inv-mf', name: 'Mutual Funds', type: 'Investment', emoji: '📊', icon: 'mutual-funds', color: '#2F6BFF' },
        { id: 'preset-inv-stocks', name: 'Stocks & Equity', type: 'Investment', emoji: '📈', icon: 'candlestick', color: '#00E57A' },
        { id: 'preset-inv-etf', name: 'ETFs', type: 'Investment', emoji: '🧺', icon: 'layers', color: '#14B8A6' },
        { id: 'preset-inv-sip', name: 'SIP', type: 'Investment', emoji: '🔁', icon: 'calendar-sync', color: '#6366F1' },
        { id: 'preset-inv-ipo', name: 'IPO & Growth', type: 'Investment', emoji: '🚀', icon: 'rocket', color: '#EC4899' },
        { id: 'preset-inv-crypto', name: 'Crypto', type: 'Investment', emoji: '₿', icon: 'bitcoin', color: '#F5A623' },
      ],
    },
    {
      groupName: 'Fixed, Metals & Tax',
      items: [
        { id: 'preset-inv-gold', name: 'Gold', type: 'Investment', emoji: '🥇', icon: 'gold-bar', color: '#E8C468' },
        { id: 'preset-inv-silver', name: 'Silver', type: 'Investment', emoji: '🥈', icon: 'silver-coin', color: '#C0C0C8' },
        { id: 'preset-inv-bonds', name: 'Bonds & SGB', type: 'Investment', emoji: '🏛️', icon: 'landmark', color: '#A5B4FC' },
        { id: 'preset-inv-fd', name: 'Fixed Deposit', type: 'Investment', emoji: '🔒', icon: 'lock-keyhole', color: '#14B8A6' },
        { id: 'preset-inv-rd', name: 'Recurring Deposit', type: 'Investment', emoji: '🐷', icon: 'piggy-bank', color: '#EC4899' },
        { id: 'preset-inv-ppf', name: 'PPF & EPF', type: 'Investment', emoji: '🛡️', icon: 'ppf-shield', color: '#00E57A' },
        { id: 'preset-inv-sukanya', name: 'Sukanya / Tax Saver', type: 'Investment', emoji: '🌱', icon: 'sukanya-sprout', color: '#00E57A' },
        { id: 'preset-inv-nps', name: 'NPS & Pension', type: 'Investment', emoji: '☂️', icon: 'umbrella', color: '#2F6BFF' },
        { id: 'preset-inv-reit', name: 'Real Estate / REIT', type: 'Investment', emoji: '🏙️', icon: 'building-complex', color: '#A855F7' },
        { id: 'preset-inv-comm', name: 'Commodities', type: 'Investment', emoji: '🌾', icon: 'wheat', color: '#F97316' },
      ],
    },
  ],
  Transfer: [
    {
      groupName: 'Transfers',
      items: [
        { id: 'preset-trf-self', name: 'Self Transfer', type: 'Transfer', emoji: '🔄', icon: 'arrow-left-right', color: '#2F6BFF' },
        { id: 'preset-trf-bank', name: 'Bank Transfer', type: 'Transfer', emoji: '🏦', icon: 'landmark', color: '#14B8A6' },
        { id: 'preset-trf-wallet', name: 'Wallet Top-up', type: 'Transfer', emoji: '👛', icon: 'wallet', color: '#A855F7' },
        { id: 'preset-trf-card', name: 'Card Bill Pay', type: 'Transfer', emoji: '💳', icon: 'credit-card', color: '#F5A623' },
        { id: 'preset-trf-atm', name: 'ATM Withdrawal', type: 'Transfer', emoji: '🏧', icon: 'banknote-arrow-down', color: '#00E57A' },
        { id: 'preset-trf-vault', name: 'Savings Vault', type: 'Transfer', emoji: '🔐', icon: 'vault', color: '#E8C468' },
        { id: 'preset-trf-forex', name: 'Forex Transfer', type: 'Transfer', emoji: '🌍', icon: 'globe', color: '#2F6BFF' },
      ],
    },
  ],
  Lending: [
    {
      groupName: 'Lending & Splits',
      items: [
        { id: 'preset-lnd-lent', name: 'Lent', type: 'Lending', emoji: '📤', icon: 'arrow-up-right', color: '#A5B4FC' },
        { id: 'preset-lnd-borrowed', name: 'Borrowed', type: 'Lending', emoji: '📥', icon: 'arrow-down-left', color: '#FF4D4D' },
        { id: 'preset-lnd-split', name: 'Split Bill', type: 'Lending', emoji: '🤝', icon: 'split', color: '#818CF8' },
        { id: 'preset-lnd-settled', name: 'Settlement', type: 'Lending', emoji: '✅', icon: 'circle-check', color: '#00E57A' },
      ],
    },
  ],
};
