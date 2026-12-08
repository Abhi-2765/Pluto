import { PlutoTheme } from '@/theme/tokens';
import type { CreditCardItem } from '@/types/finance';

export const MOCK_CREDIT_CARDS: CreditCardItem[] = [
  {
    id: 'cc-hdfc',
    name: 'HDFC Millennia',
    network: 'Visa',
    last4: 'XXXX',
    outstanding: 18500,
    limit: 150000,
    dueDay: 5,
    billingDay: 20,
  },
  {
    id: 'cc-icici',
    name: 'ICICI Amazon Pay',
    network: 'Mastercard',
    last4: 'XXXX',
    outstanding: 94000,
    limit: 200000,
    dueDay: 18,
    billingDay: 2,
  },
  {
    id: 'cc-axis',
    name: 'Axis Atlas',
    network: 'Amex',
    last4: 'XXXX',
    outstanding: 74200,
    limit: 100000,
    dueDay: 12,
    billingDay: 25,
  },
];

/** Color rule for remaining credit limit: >70% green, >40% yellow/amber, <=40% red. */
export function getLimitLeftColor(limitLeftPct: number): string {
  if (limitLeftPct > 70) return PlutoTheme.colors.green;
  if (limitLeftPct > 40) return PlutoTheme.colors.amber;
  return PlutoTheme.colors.red;
}

export function formatOrdinalDay(day: number): string {
  const clamped = Math.max(1, Math.min(31, Math.round(day)));
  const mod100 = clamped % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${clamped}th`;
  switch (clamped % 10) {
    case 1:
      return `${clamped}st`;
    case 2:
      return `${clamped}nd`;
    case 3:
      return `${clamped}rd`;
    default:
      return `${clamped}th`;
  }
}
