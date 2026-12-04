import type { BankAccount, DayActivity } from '@/types/finance';

export const MOCK_ACCOUNTS: BankAccount[] = [
  { id: 'hdfc', name: 'HDFC Bank', kind: 'Saving', balance: 218400, isPrimary: true },
  { id: 'icici', name: 'ICICI Bank', kind: 'Salary', balance: 84200 },
  { id: 'sbi', name: 'SBI', kind: 'Saving', balance: 27300 },
];

export const MOCK_DAY_ACTIVITIES: Record<string, DayActivity> = {
  '2026-12-01': {
    dateKey: '2026-12-01',
    spent: 1840,
    income: 58000,
    items: [
      { id: 'tx-101', title: 'Salary Credit', meta: 'NEFT · ICICI Bank · 9:30 AM', amount: 58000, tone: 'income', showSign: true, emoji: '💼', categoryName: 'Salary', categoryColor: '#00E57A', kind: 'income', dateKey: '2026-12-01', accountId: 'icici' },
      { id: 'tx-102', title: 'Rent Transfer', meta: 'IMPS · HDFC Bank · 11:05 AM', amount: -1840, tone: 'expense', emoji: '🏠', categoryName: 'Rent', categoryColor: '#A78BFA', kind: 'expense', dateKey: '2026-12-01', accountId: 'hdfc' },
    ],
    more: [
      { id: 'tx-103', title: 'Blue Tokai', meta: 'UPI · HDFC Bank · 4:20 PM', amount: -320, tone: 'expense', emoji: '☕', categoryName: 'Coffee & Drinks', categoryColor: '#E8C468', kind: 'expense', dateKey: '2026-12-01', accountId: 'hdfc' },
    ],
  },
  '2026-12-02': {
    dateKey: '2026-12-02',
    spent: 1725,
    income: 0,
    items: [
      { id: 'tx-201', title: 'Swiggy', meta: 'UPI · HDFC Bank · 1:15 PM', amount: -485, tone: 'expense', emoji: '🛵', categoryName: 'Food Delivery', categoryColor: '#FF4D4D', kind: 'expense', dateKey: '2026-12-02', accountId: 'hdfc' },
      { id: 'tx-202', title: 'Zepto', meta: 'UPI · HDFC Bank · 6:40 PM', amount: -1240, tone: 'expense', emoji: '🛒', categoryName: 'Groceries', categoryColor: '#F5A623', kind: 'expense', dateKey: '2026-12-02', accountId: 'hdfc' },
    ],
    more: [
      { id: 'tx-203', title: 'HDFC → Zerodha', meta: 'Transfer · 10:00 AM', amount: 15000, tone: 'transfer', emoji: '🏦', categoryName: 'Bank Transfer', categoryColor: '#38BDF8', kind: 'transfer', dateKey: '2026-12-02', accountId: 'hdfc' },
    ],
  },
  '2026-12-03': {
    dateKey: '2026-12-03',
    spent: 640,
    income: 0,
    items: [
      { id: 'tx-301', title: 'Uber Auto', meta: 'UPI · SBI · 9:10 AM', amount: -180, tone: 'expense', emoji: '🚕', categoryName: 'Cab & Auto', categoryColor: '#38BDF8', kind: 'expense', dateKey: '2026-12-03', accountId: 'sbi' },
      { id: 'tx-302', title: 'Namma Yatri', meta: 'UPI · HDFC Bank · 7:45 PM', amount: -460, tone: 'expense', emoji: '🚕', categoryName: 'Cab & Auto', categoryColor: '#38BDF8', kind: 'expense', dateKey: '2026-12-03', accountId: 'hdfc' },
    ],
    more: [],
  },
  '2026-12-05': {
    dateKey: '2026-12-05',
    spent: 2350,
    income: 0,
    items: [
      { id: 'tx-501', title: 'Third Wave Coffee', meta: 'UPI · HDFC Bank · 11:30 AM', amount: -550, tone: 'expense', emoji: '☕', categoryName: 'Coffee & Drinks', categoryColor: '#E8C468', kind: 'expense', dateKey: '2026-12-05', accountId: 'hdfc' },
      { id: 'tx-502', title: 'BookMyShow', meta: 'UPI · ICICI Bank · 8:15 PM', amount: -1800, tone: 'expense', emoji: '🎬', categoryName: 'Movies', categoryColor: '#FB7185', kind: 'expense', dateKey: '2026-12-05', accountId: 'icici' },
    ],
    more: [
      { id: 'tx-503', title: 'Blinkit', meta: 'UPI · HDFC Bank · 10:05 PM', amount: -410, tone: 'expense', emoji: '🛒', categoryName: 'Groceries', categoryColor: '#F5A623', kind: 'expense', dateKey: '2026-12-05', accountId: 'hdfc' },
    ],
  },
  '2026-12-07': {
    dateKey: '2026-12-07',
    spent: 920,
    income: 0,
    items: [
      { id: 'tx-701', title: 'Airtel Fiber', meta: 'Auto-debit · HDFC Bank · 8:00 AM', amount: -920, tone: 'expense', emoji: '📶', categoryName: 'Internet', categoryColor: '#60A5FA', kind: 'expense', dateKey: '2026-12-07', accountId: 'hdfc' },
    ],
    more: [],
  },
  '2026-12-10': {
    dateKey: '2026-12-10',
    spent: 5000,
    income: 0,
    items: [
      { id: 'tx-1001', title: 'Nifty 50 SIP', meta: 'Auto-debit · HDFC Bank · 9:00 AM', amount: -5000, tone: 'investment', emoji: '🧺', categoryName: 'Mutual Funds', categoryColor: '#00E57A', badge: 'SIP', kind: 'investment', dateKey: '2026-12-10', accountId: 'hdfc' },
    ],
    more: [],
  },
  '2026-12-15': {
    dateKey: '2026-12-15',
    spent: 15000,
    income: 0,
    items: [
      { id: 'tx-1501', title: 'HDFC → Zerodha', meta: 'Scheduled transfer', amount: 15000, tone: 'transfer', emoji: '🏦', categoryName: 'Bank Transfer', categoryColor: '#38BDF8', kind: 'transfer', dateKey: '2026-12-15', accountId: 'hdfc' },
    ],
    more: [],
  },
};
