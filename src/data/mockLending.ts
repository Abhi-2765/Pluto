import type { LedgerFriend, LedgerGroup } from '@/types/finance';

export const MOCK_LEDGER_FRIENDS: LedgerFriend[] = [
  {
    id: 'fr-rohan',
    name: 'Rohan',
    balance: 3800,
    lastActivity: 'Last activity 2 days ago',
    entries: [
      {
        id: 'sp-1',
        title: 'Goa villa deposit',
        dateLabel: '02 Dec 2026',
        amount: 3000,
        direction: 'owed_to_you',
        note: 'Split 4 ways',
      },
      {
        id: 'sp-2',
        title: 'Dinner at Toit',
        dateLabel: '29 Nov 2026',
        amount: 800,
        direction: 'owed_to_you',
      },
    ],
  },
  {
    id: 'fr-vikram',
    name: 'Vikram',
    balance: -2000,
    lastActivity: 'Last activity 4 days ago',
    entries: [
      {
        id: 'sp-3',
        title: 'Flat Wi-Fi & electricity',
        dateLabel: '30 Nov 2026',
        amount: 2000,
        direction: 'you_owe',
        note: 'Nov utilities',
      },
    ],
  },
  {
    id: 'fr-ananya',
    name: 'Ananya',
    balance: 1500,
    lastActivity: 'Last activity 2 days ago',
    entries: [
      {
        id: 'sp-4',
        title: 'Concert tickets',
        dateLabel: '02 Dec 2026',
        amount: 1500,
        direction: 'owed_to_you',
      },
    ],
  },
  {
    id: 'fr-karthik',
    name: 'Karthik',
    balance: 1200,
    lastActivity: 'Last activity yesterday',
    entries: [
      {
        id: 'sp-5',
        title: 'Team lunch',
        dateLabel: '03 Dec 2026',
        amount: 1200,
        direction: 'owed_to_you',
      },
    ],
  },
  {
    id: 'fr-meera',
    name: 'Meera',
    balance: 0,
    lastActivity: 'Last activity 14 Nov',
    entries: [
      {
        id: 'sp-6',
        title: 'Settled up',
        dateLabel: '14 Nov 2026',
        amount: 950,
        direction: 'settlement',
      },
    ],
  },
  {
    id: 'fr-siddharth',
    name: 'Siddharth',
    balance: 0,
    lastActivity: 'Last activity 3 Nov',
    entries: [
      {
        id: 'sp-7',
        title: 'Settled up',
        dateLabel: '03 Nov 2026',
        amount: 1400,
        direction: 'settlement',
      },
    ],
  },
];

export const MOCK_LEDGER_GROUPS: LedgerGroup[] = [
  {
    id: 'grp-goa',
    name: 'Goa Weekend',
    initials: 'GW',
    memberCount: 4,
    memberIds: ['fr-rohan', 'fr-ananya', 'fr-karthik'],
    totalSpent: 28400,
    balance: 3800,
    memberBalances: [
      { memberId: 'fr-rohan', name: 'Rohan', balance: 2200 },
      { memberId: 'fr-ananya', name: 'Ananya', balance: 2000 },
      { memberId: 'fr-karthik', name: 'Karthik', balance: -400 },
    ],
    expenses: [
      {
        id: 'e1',
        title: 'Dinner at Thalassa',
        monthLabel: 'DECEMBER 2026',
        dateShort: '01 Dec',
        fullDate: '01 Dec 2026',
        paidBy: 'You',
        totalPaid: 3200,
        yourImpact: 2400,
        involved: true,
        attachment: 'thalassa_bill.jpg',
        shares: [
          { name: 'You', amount: 800, isYou: true },
          { name: 'Rohan', amount: 800 },
          { name: 'Ananya', amount: 800 },
          { name: 'Karthik', amount: 800 },
        ],
      },
      {
        id: 'e2',
        title: 'Repayment · Karthik',
        monthLabel: 'NOVEMBER 2026',
        dateShort: '30 Nov',
        fullDate: '30 Nov 2026',
        paidBy: 'Karthik',
        totalPaid: 1200,
        yourImpact: -1200,
        involved: true,
        shares: [
          { name: 'You', amount: 1200, isYou: true },
          { name: 'Karthik', amount: 1200 },
        ],
      },
      {
        id: 'e3',
        title: 'Beach villa booking',
        monthLabel: 'NOVEMBER 2026',
        dateShort: '28 Nov',
        fullDate: '28 Nov 2026',
        paidBy: 'You',
        totalPaid: 16800,
        yourImpact: 3200,
        involved: true,
        attachment: 'villa_receipt.jpg',
        shares: [
          { name: 'You', amount: 4200, isYou: true },
          { name: 'Rohan', amount: 4200 },
          { name: 'Ananya', amount: 4200 },
          { name: 'Karthik', amount: 4200 },
        ],
      },
      {
        id: 'e4',
        title: 'Scooter rentals',
        monthLabel: 'NOVEMBER 2026',
        dateShort: '27 Nov',
        fullDate: '27 Nov 2026',
        paidBy: 'Rohan',
        totalPaid: 2400,
        yourImpact: -600,
        involved: true,
        shares: [
          { name: 'You', amount: 600, isYou: true },
          { name: 'Rohan', amount: 600 },
          { name: 'Ananya', amount: 600 },
          { name: 'Karthik', amount: 600 },
        ],
      },
      {
        id: 'e5',
        title: "Fuel for Ananya's car",
        monthLabel: 'NOVEMBER 2026',
        dateShort: '27 Nov',
        fullDate: '27 Nov 2026',
        paidBy: 'Ananya',
        totalPaid: 1800,
        yourImpact: 0,
        involved: false,
        shares: [
          { name: 'Ananya', amount: 900 },
          { name: 'Rohan', amount: 900 },
        ],
      },
    ],
    entries: [
      {
        id: 'gsp-1',
        title: 'Villa advance',
        dateLabel: '02 Dec 2026',
        amount: 3800,
        direction: 'owed_to_you',
        note: 'Your share paid upfront',
      },
    ],
  },
  {
    id: 'grp-flat',
    name: 'Indiranagar Flat',
    initials: 'IF',
    memberCount: 3,
    memberIds: ['fr-vikram', 'fr-rohan'],
    totalSpent: 14600,
    balance: -2000,
    memberBalances: [
      { memberId: 'fr-vikram', name: 'Vikram', balance: -2000 },
      { memberId: 'fr-rohan', name: 'Rohan', balance: 0 },
    ],
    expenses: [
      {
        id: 'fe1',
        title: 'Electricity & maid',
        monthLabel: 'NOVEMBER 2026',
        dateShort: '30 Nov',
        fullDate: '30 Nov 2026',
        paidBy: 'Vikram',
        totalPaid: 6000,
        yourImpact: -2000,
        involved: true,
        shares: [
          { name: 'You', amount: 2000, isYou: true },
          { name: 'Vikram', amount: 2000 },
          { name: 'Rohan', amount: 2000 },
        ],
      },
    ],
    entries: [
      {
        id: 'gsp-2',
        title: 'Electricity & maid',
        dateLabel: '30 Nov 2026',
        amount: 2000,
        direction: 'you_owe',
      },
    ],
  },
  {
    id: 'grp-office',
    name: 'Office Lunches',
    initials: 'OL',
    memberCount: 6,
    memberIds: ['fr-karthik', 'fr-ananya', 'fr-rohan', 'fr-meera', 'fr-siddharth'],
    totalSpent: 7200,
    balance: 1200,
    memberBalances: [
      { memberId: 'fr-karthik', name: 'Karthik', balance: 600 },
      { memberId: 'fr-ananya', name: 'Ananya', balance: 600 },
    ],
    expenses: [
      {
        id: 'oe1',
        title: 'Friday lunch bill',
        monthLabel: 'DECEMBER 2026',
        dateShort: '03 Dec',
        fullDate: '03 Dec 2026',
        paidBy: 'You',
        totalPaid: 3600,
        yourImpact: 1200,
        involved: true,
        shares: [
          { name: 'You', amount: 600, isYou: true },
          { name: 'Karthik', amount: 600 },
          { name: 'Ananya', amount: 600 },
          { name: 'Rohan', amount: 600 },
          { name: 'Meera', amount: 600 },
          { name: 'Siddharth', amount: 600 },
        ],
      },
    ],
    entries: [
      {
        id: 'gsp-3',
        title: 'Friday lunch bill',
        dateLabel: '03 Dec 2026',
        amount: 1200,
        direction: 'owed_to_you',
      },
    ],
  },
];

export function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
