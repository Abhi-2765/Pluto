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
      { id: 'tx-101', title: 'Salary Credit', meta: 'NEFT · ICICI · 9:30 AM', amount: 58000, tone: 'income', showSign: true, accountId: 'icici' },
      { id: 'tx-102', title: 'Rent Transfer', meta: 'IMPS · HDFC · 11:05 AM', amount: -1840, tone: 'expense', accountId: 'hdfc' },
    ],
    more: [
      { id: 'tx-103', title: 'Blue Tokai', meta: 'UPI · HDFC · 4:20 PM', amount: -320, tone: 'expense', accountId: 'hdfc' },
    ],
  },
  '2026-12-02': {
    dateKey: '2026-12-02',
    spent: 1725,
    income: 0,
    items: [
      { id: 'tx-201', title: 'Swiggy', meta: 'UPI · HDFC · 1:15 PM', amount: -485, tone: 'expense', accountId: 'hdfc' },
      { id: 'tx-202', title: 'Zepto', meta: 'UPI · HDFC · 6:40 PM', amount: -1240, tone: 'expense', accountId: 'hdfc' },
    ],
    more: [
      { id: 'tx-203', title: 'HDFC → Zerodha', meta: 'Transfer · 10:00 AM', amount: 15000, tone: 'transfer', accountId: 'hdfc' },
    ],
  },
  '2026-12-03': {
    dateKey: '2026-12-03',
    spent: 640,
    income: 0,
    items: [
      { id: 'tx-301', title: 'Uber Auto', meta: 'UPI · SBI · 9:10 AM', amount: -180, tone: 'expense', accountId: 'sbi' },
      { id: 'tx-302', title: 'Namma Yatri', meta: 'UPI · HDFC · 7:45 PM', amount: -460, tone: 'expense', accountId: 'hdfc' },
    ],
    more: [],
  },
  '2026-12-05': {
    dateKey: '2026-12-05',
    spent: 2350,
    income: 0,
    items: [
      { id: 'tx-501', title: 'Third Wave Coffee', meta: 'UPI · HDFC · 11:30 AM', amount: -550, tone: 'expense', accountId: 'hdfc' },
      { id: 'tx-502', title: 'BookMyShow', meta: 'UPI · ICICI · 8:15 PM', amount: -1800, tone: 'expense', accountId: 'icici' },
    ],
    more: [
      { id: 'tx-503', title: 'Blinkit', meta: 'UPI · HDFC · 10:05 PM', amount: -410, tone: 'expense', accountId: 'hdfc' },
    ],
  },
  '2026-12-07': {
    dateKey: '2026-12-07',
    spent: 920,
    income: 0,
    items: [
      { id: 'tx-701', title: 'Airtel Fiber', meta: 'Auto-debit · HDFC · 8:00 AM', amount: -920, tone: 'expense', accountId: 'hdfc' },
    ],
    more: [],
  },
  '2026-12-10': {
    dateKey: '2026-12-10',
    spent: 5000,
    income: 0,
    items: [
      { id: 'tx-1001', title: 'Nifty 50 SIP', meta: 'Auto-debit · HDFC · 9:00 AM', amount: -5000, tone: 'investment', accountId: 'hdfc' },
    ],
    more: [],
  },
  '2026-12-15': {
    dateKey: '2026-12-15',
    spent: 15000,
    income: 0,
    items: [
      { id: 'tx-1501', title: 'HDFC → Zerodha', meta: 'Scheduled transfer', amount: 15000, tone: 'transfer', accountId: 'hdfc' },
    ],
    more: [],
  },
};
