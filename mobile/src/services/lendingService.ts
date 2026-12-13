import { listFriendsDb, listGroupsDb } from '@/db';
import type { LedgerFriend, LedgerGroup } from '@/types/lending';
import { MONTH_FULL, parseDateLabelToKey } from '@/utils/date';

export function formatShortDate(dateLabel: string): string {
  const parts = dateLabel.trim().split(/\s+/);
  return parts.length >= 2 ? `${parts[0]} ${parts[1]}` : dateLabel;
}

export function getMonthLabel(dateLabel: string): string {
  const dateKey = parseDateLabelToKey(dateLabel);
  const year = dateKey.slice(0, 4);
  const mIdx = Number.parseInt(dateKey.slice(5, 7), 10) - 1;
  const fullMonth = (MONTH_FULL[mIdx] ?? 'December').toUpperCase();
  return `${fullMonth} ${year}`;
}

export function findMatchingFriend(
  friends: LedgerFriend[],
  contactMeta?: { contactId?: string; phone?: string }
): LedgerFriend | undefined {
  const cleanContactId = contactMeta?.contactId?.trim();
  const cleanPhone = contactMeta?.phone?.trim();
  const normPhone = cleanPhone?.replace(/\D/g, '') ?? '';

  return friends.find(
    (f) =>
      (cleanContactId && f.contactId === cleanContactId) ||
      (normPhone.length >= 7 && f.phone?.replace(/\D/g, '') === normPhone)
  );
}

export async function loadUserLendingData(userId: number): Promise<{
  friends: LedgerFriend[];
  groups: LedgerGroup[];
}> {
  const [friends, groups] = await Promise.all([
    listFriendsDb(userId),
    listGroupsDb(userId),
  ]);
  return { friends, groups };
}
