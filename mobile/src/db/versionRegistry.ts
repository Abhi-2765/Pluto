export interface VersionRecord {
  schemaVersion: number;
  appVersion: string;
  releasedAt: string;
  summary: string;
  breaking: boolean;
  rollbackNotes: string;
}

export const APP_VERSION = '1.0.0';

export const VERSION_HISTORY: readonly VersionRecord[] = [
  {
    schemaVersion: 1,
    appVersion: '1.0.0-alpha.1',
    releasedAt: '2026-12-03',
    summary: 'Initial local-first SQLite schema (users, accounts, categories, transactions, budgets, goals, cards, loans, investments, lending).',
    breaking: false,
    rollbackNotes: 'Baseline schema; no prior version.',
  },
  {
    schemaVersion: 2,
    appVersion: '1.0.0-alpha.2',
    releasedAt: '2026-12-05',
    summary: 'Updated default category emojis and investment log-only transaction porting.',
    breaking: false,
    rollbackNotes: 'Safe to roll back; additive metadata only.',
  },
  {
    schemaVersion: 3,
    appVersion: '1.0.0-alpha.3',
    releasedAt: '2026-12-08',
    summary: 'Added bank_accounts.sort_order for custom account ordering.',
    breaking: false,
    rollbackNotes: 'Safe to roll back; extra sort_order column is ignored by v2.',
  },
  {
    schemaVersion: 4,
    appVersion: '1.0.0-alpha.4',
    releasedAt: '2026-12-10',
    summary: 'Normalized lending friends, splits_friends, and group_expenses tables.',
    breaking: true,
    rollbackNotes: 'Restore pre-v4 SQLite snapshot before downgrading app binary.',
  },
  {
    schemaVersion: 5,
    appVersion: '1.0.0',
    releasedAt: '2026-12-13',
    summary: 'Added group_friend_members, group settlement columns, and schema_migrations version tracking.',
    breaking: false,
    rollbackNotes: 'Pre-v5 snapshot auto-created via VACUUM INTO; additive columns safe for v4.',
  },
  {
    schemaVersion: 6,
    appVersion: '1.0.0',
    releasedAt: '2026-12-13',
    summary: 'Added friends.contact_id and friends.phone for contact-based friend tracking.',
    breaking: false,
    rollbackNotes: 'Pre-v6 snapshot auto-created via VACUUM INTO; additive columns safe for v5.',
  },
];

export function getVersionRecord(schemaVersion: number): VersionRecord | undefined {
  return VERSION_HISTORY.find((v) => v.schemaVersion === schemaVersion);
}
