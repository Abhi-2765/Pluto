import { PlutoTheme } from '@/theme/tokens';

export function getLimitLeftColor(ratioUsed: number): string {
  if (ratioUsed >= 0.9) return PlutoTheme.colors.red;
  if (ratioUsed >= 0.7) return PlutoTheme.colors.amber;
  return PlutoTheme.colors.green;
}

export function formatOrdinalDay(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}
