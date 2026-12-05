import type {
  CategoryIconName,
  CategoryItem,
  CategoryPresetGroup,
  CategoryType,
  InvestmentCategory,
} from '@/types/finance';

function preset(
  id: string,
  name: string,
  type: CategoryType,
  emoji: string,
  color: string,
  groupName: string,
  icon?: CategoryIconName
): CategoryItem {
  return { id, name, type, emoji, color, groupName, icon };
}

export const CATEGORY_COLOR_PALETTE: readonly string[] = [
  '#FF6B6B', // Coral Red
  '#FF9F43', // Tangerine
  '#F5A623', // Amber
  '#E8C468', // Warm Gold
  '#00E57A', // Pluto Green
  '#2DD4BF', // Teal
  '#38BDF8', // Sky Blue
  '#2F6BFF', // Cobalt Blue
  '#818CF8', // Indigo
  '#A78BFA', // Lavender
  '#F472B6', // Pink
  '#94A3B8', // Slate
];

export const CATEGORY_PRESET_GROUPS: Record<
  CategoryType,
  CategoryPresetGroup[]
> = {
  Expense: [
    {
      groupName: 'Food & Drink',
      items: [
        preset('exp-dining', 'Dining', 'Expense', '🍽️', '#FF6B6B', 'Food & Drink', 'utensils'),
        preset('exp-groceries', 'Groceries', 'Expense', '🛒', '#F5A623', 'Food & Drink', 'shopping-cart'),
        preset('exp-snacks', 'Snacks', 'Expense', '🍪', '#FF9F43', 'Food & Drink', 'cookie'),
        preset('exp-drinks', 'Coffee & Drinks', 'Expense', '☕', '#E8C468', 'Food & Drink', 'cup-soda'),
        preset('exp-food-delivery', 'Food Delivery', 'Expense', '🥡', '#FF4D4D', 'Food & Drink', 'delivery-box'),
        preset('exp-canteen', 'Canteen', 'Expense', '🍱', '#FB7185', 'Food & Drink', 'utensils-crossed'),
      ],
    },
    {
      groupName: 'Transport',
      items: [
        preset('exp-cab', 'Cab & Auto', 'Expense', '🚕', '#38BDF8', 'Transport', 'car-taxi-front'),
        preset('exp-transit', 'Metro & Train', 'Expense', '🚇', '#2F6BFF', 'Transport', 'train-front'),
        preset('exp-bike', 'Bike', 'Expense', '🏍️', '#60A5FA', 'Transport', 'motorbike'),
        preset('exp-fuel', 'Fuel', 'Expense', '⛽', '#F59E0B', 'Transport', 'fuel'),
        preset('exp-parking', 'Parking', 'Expense', '🅿️', '#818CF8', 'Transport', 'circle-parking'),
        preset('exp-tolls', 'Tolls', 'Expense', '🛣️', '#64748B', 'Transport', 'toll-gate'),
        preset('exp-flight', 'Flight', 'Expense', '✈️', '#38BDF8', 'Transport', 'plane'),
        preset('exp-service', 'Vehicle Service', 'Expense', '🔧', '#94A3B8', 'Transport', 'wrench'),
      ],
    },
    {
      groupName: 'Housing',
      items: [
        preset('exp-rent', 'Rent', 'Expense', '🏠', '#A78BFA', 'Housing', 'home'),
        preset('exp-repairs', 'Repairs', 'Expense', '🔨', '#94A3B8', 'Housing', 'hammer'),
        preset('exp-home', 'Home', 'Expense', '🏢', '#818CF8', 'Housing', 'building'),
        preset('exp-furniture', 'Appliances', 'Expense', '🛋️', '#C084FC', 'Housing', 'sofa'),
        preset('exp-maid', 'Maid & Cleaning', 'Expense', '🧹', '#2DD4BF', 'Housing', 'mop-sparkles'),
      ],
    },
    {
      groupName: 'Utilities & Bills',
      items: [
        preset('exp-electricity', 'Electricity', 'Expense', '⚡', '#FBBF24', 'Utilities & Bills', 'zap'),
        preset('exp-water', 'Water', 'Expense', '💧', '#38BDF8', 'Utilities & Bills', 'droplets'),
        preset('exp-gas', 'Gas', 'Expense', '🔥', '#FB923C', 'Utilities & Bills', 'flame'),
        preset('exp-internet', 'Internet', 'Expense', '📶', '#60A5FA', 'Utilities & Bills', 'wifi'),
        preset('exp-mobile', 'Mobile', 'Expense', '📱', '#818CF8', 'Utilities & Bills', 'smartphone'),
      ],
    },
    {
      groupName: 'Subscriptions',
      items: [
        preset('exp-subscriptions', 'Subscriptions', 'Expense', '📺', '#A78BFA', 'Subscriptions', 'repeat'),
      ],
    },
    {
      groupName: 'Shopping',
      items: [
        preset('exp-shopping', 'Shopping', 'Expense', '🛍️', '#F472B6', 'Shopping', 'shopping-bag'),
        preset('exp-apparel', 'Apparel', 'Expense', '👕', '#EC4899', 'Shopping', 'shirt'),
        preset('exp-accessories', 'Accessories', 'Expense', '⌚', '#E8C468', 'Shopping', 'watch'),
        preset('exp-cosmetics', 'Cosmetics', 'Expense', '✨', '#F472B6', 'Shopping', 'sparkles'),
        preset('exp-gadgets', 'Gadgets', 'Expense', '💻', '#38BDF8', 'Shopping', 'laptop'),
        preset('exp-stationery', 'Stationery', 'Expense', '✏️', '#FBBF24', 'Shopping', 'pencil-ruler'),
      ],
    },
    {
      groupName: 'Health',
      items: [
        preset('exp-pharmacy', 'Pharmacy', 'Expense', '💊', '#2DD4BF', 'Health', 'pill'),
        preset('exp-doctor', 'Doctor', 'Expense', '🩺', '#34D399', 'Health', 'stethoscope'),
        preset('exp-lab', 'Lab Tests', 'Expense', '🧪', '#2DD4BF', 'Health', 'lab-flask'),
        preset('exp-fitness', 'Fitness', 'Expense', '🏋️', '#00E57A', 'Health', 'dumbbell'),
      ],
    },
    {
      groupName: 'Personal Care',
      items: [
        preset('exp-salon', 'Salon', 'Expense', '💇', '#F472B6', 'Personal Care', 'scissors'),
        preset('exp-laundry', 'Laundry', 'Expense', '🧺', '#60A5FA', 'Personal Care', 'hanger-iron'),
      ],
    },
    {
      groupName: 'Entertainment',
      items: [
        preset('exp-movies', 'Movies', 'Expense', '🎬', '#FB7185', 'Entertainment', 'film'),
        preset('exp-gaming', 'Gaming', 'Expense', '🎮', '#818CF8', 'Entertainment', 'gamepad-2'),
        preset('exp-events', 'Events', 'Expense', '🎟️', '#F472B6', 'Entertainment', 'ticket'),
        preset('exp-sports', 'Sports', 'Expense', '🏆', '#F5A623', 'Entertainment', 'trophy'),
        preset('exp-outings', 'Outings', 'Expense', '🧭', '#2DD4BF', 'Entertainment', 'compass'),
      ],
    },
    {
      groupName: 'Education',
      items: [
        preset('exp-books', 'Books', 'Expense', '📚', '#60A5FA', 'Education', 'book-open'),
        preset('exp-tuition', 'Courses', 'Expense', '🎓', '#818CF8', 'Education', 'graduation-cap'),
        preset('exp-exams', 'Exam Fees', 'Expense', '🏅', '#E8C468', 'Education', 'award'),
        preset('exp-printing', 'Printing', 'Expense', '🖨️', '#94A3B8', 'Education', 'printer'),
      ],
    },
    {
      groupName: 'Travel',
      items: [
        preset('exp-hotel', 'Hotel', 'Expense', '🏨', '#38BDF8', 'Travel', 'bed-double'),
        preset('exp-visa', 'Visa', 'Expense', '🛂', '#818CF8', 'Travel', 'stamp'),
        preset('exp-sightseeing', 'Sightseeing', 'Expense', '📸', '#F472B6', 'Travel', 'camera'),
        preset('exp-luggage', 'Luggage', 'Expense', '🧳', '#FB923C', 'Travel', 'luggage'),
        preset('exp-holiday', 'Holidays', 'Expense', '🏝️', '#2DD4BF', 'Travel', 'tree-palm'),
      ],
    },
    {
      groupName: 'Family & Social',
      items: [
        preset('exp-gifts', 'Gifts', 'Expense', '🎁', '#F472B6', 'Family & Social', 'gift'),
        preset('exp-pets', 'Pets', 'Expense', '🐾', '#FF9F43', 'Family & Social', 'paw-print'),
        preset('exp-childcare', 'Childcare', 'Expense', '👶', '#38BDF8', 'Family & Social', 'baby'),
        preset('exp-family', 'Family', 'Expense', '🏡', '#E8C468', 'Family & Social', 'house-heart'),
        preset('exp-festivals', 'Festivals', 'Expense', '🎉', '#F5A623', 'Family & Social', 'party-popper'),
        preset('exp-donations', 'Donations', 'Expense', '🤲', '#2DD4BF', 'Family & Social', 'hand-heart'),
      ],
    },
    {
      groupName: 'Insurance & Taxes',
      items: [
        preset('exp-insurance', 'Insurance', 'Expense', '🛡️', '#2DD4BF', 'Insurance & Taxes', 'shield-check'),
        preset('exp-taxes', 'Taxes', 'Expense', '🧾', '#94A3B8', 'Insurance & Taxes', 'tax-doc'),
        preset('exp-fees', 'Fees & Charges', 'Expense', '📑', '#F5A623', 'Insurance & Taxes', 'receipt'),
        preset('exp-fines', 'Fines', 'Expense', '🚨', '#FF4D4D', 'Insurance & Taxes', 'octagon-alert'),
        preset('exp-legal', 'Legal', 'Expense', '🏛️', '#94A3B8', 'Insurance & Taxes', 'scale'),
      ],
    },
    {
      groupName: 'Misc',
      items: [
        preset('exp-courier', 'Courier', 'Expense', '📦', '#FF9F43', 'Misc', 'package'),
        preset('exp-lost', 'Lost / Stolen', 'Expense', '🔎', '#FF4D4D', 'Misc', 'search-x'),
        preset('exp-other', 'Other', 'Expense', '🔖', '#94A3B8', 'Misc', 'circle-dot'),
      ],
    },
  ],

  Income: [
    {
      groupName: 'Work & Business',
      items: [
        preset('inc-salary', 'Salary', 'Income', '💼', '#00E57A', 'Work & Business', 'briefcase'),
        preset('inc-parttime', 'Stipend', 'Income', '⏱️', '#2DD4BF', 'Work & Business', 'clock'),
        preset('inc-freelance', 'Freelance', 'Income', '🧑‍💻', '#38BDF8', 'Work & Business', 'code-xml'),
        preset('inc-scholarship', 'Scholarship', 'Income', '📜', '#E8C468', 'Work & Business', 'scroll-text'),
        preset('inc-bonus', 'Bonus', 'Income', '🎉', '#00E57A', 'Work & Business', 'badge-percent'),
        preset('inc-business', 'Business', 'Income', '🏪', '#2DD4BF', 'Work & Business', 'store'),
        preset('inc-royalty', 'Royalty', 'Income', '👑', '#E8C468', 'Work & Business', 'crown'),
        preset('inc-tips', 'Tips', 'Income', '🪙', '#F5A623', 'Work & Business', 'coins'),
      ],
    },
    {
      groupName: 'Returns & Passive',
      items: [
        preset('inc-dividend', 'Dividend', 'Income', '💹', '#00E57A', 'Returns & Passive', 'pie-chart'),
        preset('inc-interest', 'Interest', 'Income', '🏦', '#2DD4BF', 'Returns & Passive', 'percent'),
        preset('inc-capital-gains', 'Capital Gains', 'Income', '📈', '#00E57A', 'Returns & Passive', 'trending-up'),
        preset('inc-rental', 'Rental', 'Income', '🔑', '#E8C468', 'Returns & Passive', 'key-round'),
        preset('inc-pension', 'Pension', 'Income', '📜', '#94A3B8', 'Returns & Passive', 'armchair'),
      ],
    },
    {
      groupName: 'Other Receipts',
      items: [
        preset('inc-gifts', 'Gift Received', 'Income', '🎁', '#F472B6', 'Other Receipts', 'heart-handshake'),
        preset('inc-prize', 'Prize', 'Income', '🍀', '#00E57A', 'Other Receipts', 'clover'),
        preset('inc-cashback', 'Cashback', 'Income', '↩️', '#2DD4BF', 'Other Receipts', 'rotate-ccw'),
        preset('inc-refunds', 'Refund', 'Income', '💸', '#38BDF8', 'Other Receipts', 'banknote-arrow-up'),
        preset('inc-sale', 'Item Sold', 'Income', '🏷️', '#F5A623', 'Other Receipts', 'tag'),
        preset('inc-other', 'Other Income', 'Income', '💰', '#00E57A', 'Other Receipts', 'circle-plus'),
      ],
    },
  ],

  Transfer: [
    {
      groupName: 'Transfers',
      items: [
        preset('trf-upi', 'UPI Transfer', 'Transfer', '⚡', '#2F6BFF', 'Transfers', 'upi-bolt'),
        preset('trf-bank', 'Bank Transfer', 'Transfer', '🏦', '#38BDF8', 'Transfers', 'landmark'),
        preset('trf-wallet', 'Wallet', 'Transfer', '👛', '#818CF8', 'Transfers', 'wallet'),
        preset('trf-card-pay', 'Card Payment', 'Transfer', '💳', '#60A5FA', 'Transfers', 'credit-card'),
        preset('trf-withdrawal', 'ATM Cash', 'Transfer', '🏧', '#2DD4BF', 'Transfers', 'banknote-arrow-down'),
        preset('trf-deposit', 'Cash Deposit', 'Transfer', '💵', '#00E57A', 'Transfers', 'banknote'),
        preset('trf-fx', 'Remittance', 'Transfer', '🌍', '#38BDF8', 'Transfers', 'globe'),
        preset('trf-self', 'Self Transfer', 'Transfer', '🔄', '#2F6BFF', 'Transfers', 'arrow-left-right'),
        preset('trf-escrow', 'Vault', 'Transfer', '🔐', '#A78BFA', 'Transfers', 'vault'),
        preset('trf-adjust', 'Balance Adjust', 'Transfer', '⚖️', '#94A3B8', 'Transfers', 'sliders-horizontal'),
        preset('trf-opening', 'Opening Balance', 'Transfer', '🏁', '#2F6BFF', 'Transfers', 'flag'),
      ],
    },
  ],

  Lending: [
    {
      groupName: 'Personal & Splits',
      items: [
        preset('lnd-lent', 'Lent', 'Lending', '📤', '#F5A623', 'Personal & Splits', 'arrow-up-right'),
        preset('lnd-borrowed', 'Borrowed', 'Lending', '🤲', '#FF6B6B', 'Personal & Splits', 'arrow-down-left'),
        preset('lnd-split', 'Split Bill', 'Lending', '🤝', '#A78BFA', 'Personal & Splits', 'split'),
        preset('lnd-repayment', 'Repayment', 'Lending', '🔁', '#2DD4BF', 'Personal & Splits', 'calendar-check-2'),
        preset('lnd-settled', 'Settled', 'Lending', '✅', '#00E57A', 'Personal & Splits', 'circle-check'),
      ],
    },
    {
      groupName: 'Loans & EMIs',
      items: [
        preset('lnd-personal', 'Personal Loan', 'Lending', '👤', '#F5A623', 'Loans & EMIs', 'user-round'),
        preset('lnd-home', 'Home Loan EMI', 'Lending', '🏡', '#818CF8', 'Loans & EMIs', 'house-arrow-right'),
        preset('lnd-vehicle', 'Vehicle EMI', 'Lending', '🚗', '#38BDF8', 'Loans & EMIs', 'car-front'),
        preset('lnd-edu', 'Education Loan', 'Lending', '🎓', '#60A5FA', 'Loans & EMIs', 'book-check'),
        preset('lnd-business', 'Business Loan', 'Lending', '💼', '#FF9F43', 'Loans & EMIs', 'briefcase-business'),
        preset('lnd-gold', 'Gold Loan', 'Lending', '🪙', '#E8C468', 'Loans & EMIs', 'gold-pledge'),
        preset('lnd-overdraft', 'Overdraft', 'Lending', '📉', '#FF4D4D', 'Loans & EMIs', 'gauge'),
        preset('lnd-bnpl', 'Card EMI', 'Lending', '💳', '#F472B6', 'Loans & EMIs', 'credit-card-plus'),
        preset('lnd-deposit', 'Deposit', 'Lending', '🛡️', '#2DD4BF', 'Loans & EMIs', 'shield-plus'),
        preset('lnd-interest', 'Interest Paid', 'Lending', '％', '#F5A623', 'Loans & EMIs', 'percent-circle'),
        preset('lnd-written-off', 'Written Off', 'Lending', '🗑️', '#94A3B8', 'Loans & EMIs', 'file-x'),
      ],
    },
  ],

  Investment: [
    {
      groupName: 'Market',
      items: [
        preset('inv-stocks', 'Stocks', 'Investment', '📈', '#2F6BFF', 'Market', 'candlestick'),
        preset('inv-ipo', 'IPO', 'Investment', '🚀', '#38BDF8', 'Market', 'rocket'),
        preset('inv-etf', 'ETFs', 'Investment', '🌐', '#60A5FA', 'Market', 'globe'),
        preset('inv-derivatives', 'F&O', 'Investment', '⚡', '#FF4D4D', 'Market', 'activity'),
        preset('inv-crypto', 'Crypto', 'Investment', '₿', '#F5A623', 'Market', 'bitcoin'),
        preset('inv-startup', 'Startup', 'Investment', '💡', '#E8C468', 'Market', 'lightbulb'),
        preset('inv-p2p', 'P2P Lending', 'Investment', '👥', '#A78BFA', 'Market', 'users-round'),
      ],
    },
    {
      groupName: 'Funds',
      items: [
        preset('inv-mf', 'Mutual Funds', 'Investment', '📊', '#00E57A', 'Funds', 'mutual-funds'),
        preset('inv-sip', 'SIP', 'Investment', '🔁', '#2DD4BF', 'Funds', 'calendar-sync'),
        preset('inv-elss', 'ELSS Tax Saver', 'Investment', '🛡️', '#34D399', 'Funds', 'shield-half'),
        preset('inv-debt', 'Liquid Funds', 'Investment', '💧', '#38BDF8', 'Funds', 'droplet'),
      ],
    },
    {
      groupName: 'Metals & Commodities',
      items: [
        preset('inv-gold', 'Gold', 'Investment', '🥇', '#E8C468', 'Metals & Commodities', 'gold-bar'),
        preset('inv-silver', 'Silver', 'Investment', '⚪', '#CBD5E1', 'Metals & Commodities', 'silver-coin'),
        preset('inv-commodity', 'Commodities', 'Investment', '🌾', '#FF9F43', 'Metals & Commodities', 'wheat'),
      ],
    },
    {
      groupName: 'Fixed Income & Govt',
      items: [
        preset('inv-fd', 'Fixed Deposit', 'Investment', '🔒', '#2DD4BF', 'Fixed Income & Govt', 'lock-keyhole'),
        preset('inv-rd', 'RD', 'Investment', '🐷', '#F472B6', 'Fixed Income & Govt', 'piggy-bank'),
        preset('inv-bonds', 'Bonds & T-Bills', 'Investment', '📜', '#E8C468', 'Fixed Income & Govt', 'file-badge'),
        preset('inv-ppf', 'PPF', 'Investment', '🏛️', '#00E57A', 'Fixed Income & Govt', 'ppf-shield'),
        preset('inv-epf', 'EPF / VPF', 'Investment', '🏢', '#60A5FA', 'Fixed Income & Govt', 'building-2'),
        preset('inv-nps', 'NPS / APY', 'Investment', '☂️', '#A78BFA', 'Fixed Income & Govt', 'umbrella'),
        preset('inv-sukanya', 'Sukanya Scheme', 'Investment', '🌱', '#34D399', 'Fixed Income & Govt', 'sukanya-sprout'),
        preset('inv-post-office', 'Post Office', 'Investment', '📮', '#FB7185', 'Fixed Income & Govt', 'mail-check'),
      ],
    },
    {
      groupName: 'Real Assets & Other',
      items: [
        preset('inv-real-estate', 'Real Estate', 'Investment', '🏘️', '#FF9F43', 'Real Assets & Other', 'map-pin'),
        preset('inv-reits', 'REITs', 'Investment', '🏙️', '#818CF8', 'Real Assets & Other', 'building-complex'),
        preset('inv-art', 'Collectibles', 'Investment', '🎨', '#F472B6', 'Real Assets & Other', 'palette'),
        preset('inv-emergency', 'Emergency Fund', 'Investment', '🛟', '#2DD4BF', 'Real Assets & Other', 'life-buoy'),
      ],
    },
  ],
};

const CORE_PRESET_IDS = new Set<string>([
  // Expense (12 core — ~90% of daily spends)
  'exp-dining',
  'exp-groceries',
  'exp-food-delivery',
  'exp-drinks',
  'exp-cab',
  'exp-fuel',
  'exp-rent',
  'exp-electricity',
  'exp-mobile',
  'exp-subscriptions',
  'exp-shopping',
  'exp-pharmacy',
  'exp-other',
  // Income (6 core)
  'inc-salary',
  'inc-freelance',
  'inc-dividend',
  'inc-interest',
  'inc-cashback',
  'inc-refunds',
  // Transfer (5 core)
  'trf-upi',
  'trf-bank',
  'trf-card-pay',
  'trf-withdrawal',
  'trf-self',
  // Lending (5 core)
  'lnd-lent',
  'lnd-borrowed',
  'lnd-split',
  'lnd-home',
  'lnd-repayment',
  // Investment (8 core)
  'inv-mf',
  'inv-stocks',
  'inv-sip',
  'inv-etf',
  'inv-bonds',
  'inv-gold',
  'inv-silver',
  'inv-fd',
  'inv-ppf',
]);

/** High-frequency initial categories seeded on first launch. */
export const DEFAULT_CATEGORIES: CategoryItem[] = Object.values(
  CATEGORY_PRESET_GROUPS
)
  .flatMap((groups) => groups.flatMap((group) => group.items))
  .filter((item) => CORE_PRESET_IDS.has(item.id));

/** Distinct emojis available in the custom category picker. */
export const CATEGORY_EMOJIS: string[] = Array.from(
  new Set([
    ...Object.values(CATEGORY_PRESET_GROUPS).flatMap((groups) =>
      groups.flatMap((group) => group.items.map((item) => item.emoji))
    ),
    '🍕',
    '🍔',
    '🍜',
    '🍺',
    '🎂',
    '🚕',
    '🚌',
    '🚲',
    '⛽',
    '✈️',
    '🏠',
    '💡',
    '📱',
    '💻',
    '🎧',
    '🛍️',
    '👟',
    '💊',
    '🏋️',
    '🎬',
    '🎵',
    '🎮',
    '📚',
    '🎁',
    '🐾',
    '💼',
    '💰',
    '📈',
    '🪙',
    '🏦',
    '🤝',
    '⚖️',
  ])
);

/** Distinct emoji + icon + color mapping for each investment portfolio category. */
export const INVESTMENT_CATEGORY_EMOJI: Record<
  InvestmentCategory,
  { emoji: string; icon: CategoryIconName; color: string; categoryId: string }
> = {
  'Mutual Funds': {
    emoji: '📊',
    icon: 'mutual-funds',
    color: '#00E57A',
    categoryId: 'inv-mf',
  },
  Stocks: {
    emoji: '📈',
    icon: 'candlestick',
    color: '#2F6BFF',
    categoryId: 'inv-stocks',
  },
  ETFs: {
    emoji: '🌐',
    icon: 'globe',
    color: '#60A5FA',
    categoryId: 'inv-etf',
  },
  Bonds: {
    emoji: '📜',
    icon: 'file-badge',
    color: '#E8C468',
    categoryId: 'inv-bonds',
  },
  Gold: {
    emoji: '🥇',
    icon: 'gold-bar',
    color: '#E8C468',
    categoryId: 'inv-gold',
  },
  Silver: {
    emoji: '⚪',
    icon: 'silver-coin',
    color: '#CBD5E1',
    categoryId: 'inv-silver',
  },
  'F&O': {
    emoji: '⚡',
    icon: 'activity',
    color: '#FF4D4D',
    categoryId: 'inv-derivatives',
  },
  Commodities: {
    emoji: '🌾',
    icon: 'wheat',
    color: '#FF9F43',
    categoryId: 'inv-commodity',
  },
};

/** Canonical system transaction icons, emojis, and colors. */
export const SYSTEM_TX_META = {
  expense: { emoji: '💸', icon: 'receipt' as CategoryIconName, color: '#FF4D4D' },
  income: { emoji: '💰', icon: 'banknote-arrow-up' as CategoryIconName, color: '#00E57A' },
  transfer: { emoji: '🔄', icon: 'arrow-left-right' as CategoryIconName, color: '#2F6BFF' },
  lent: { emoji: '📤', icon: 'arrow-up-right' as CategoryIconName, color: '#F5A623' },
  borrowed: { emoji: '🤲', icon: 'arrow-down-left' as CategoryIconName, color: '#FF6B6B' },
  split: { emoji: '🤝', icon: 'split' as CategoryIconName, color: '#A78BFA' },
  settled: { emoji: '✅', icon: 'circle-check' as CategoryIconName, color: '#00E57A' },
  emi: { emoji: '🔁', icon: 'calendar-check-2' as CategoryIconName, color: '#F5A623' },
  cardPay: { emoji: '💳', icon: 'credit-card' as CategoryIconName, color: '#60A5FA' },
  adjust: { emoji: '⚖️', icon: 'sliders-horizontal' as CategoryIconName, color: '#94A3B8' },
} as const;

/** Legacy export kept for backwards compatibility. */
export const CATEGORY_ICONS: CategoryIconName[] = Object.values(
  CATEGORY_PRESET_GROUPS
)
  .flatMap((groups) =>
    groups.flatMap((group) =>
      group.items.map((item) => item.icon).filter((i): i is CategoryIconName => Boolean(i))
    )
  );
