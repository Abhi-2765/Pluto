/**
 * Cloud-portability & sync contracts.
 *
 * All local SQLite entities already carry a globally unique `public_id` and
 * millisecond `created_at` / `updated_at` timestamps. Implement `SyncAdapter`
 * to bridge Pluto's local-first SQLite repositories with any remote backend
 * (Supabase, Firebase, or a custom REST/GraphQL API) without changing UI code.
 */

export interface SyncRecordMetadata {
  public_id: string;
  created_at: number;
  updated_at: number;
  deleted_at?: number | null;
}

export interface PlutoBackupPayload {
  version: 1;
  exportedAt: number;
  user: {
    public_id: string;
    name: string;
    email: string;
    username: string;
    phone: string | null;
  };
  tables: {
    bank_accounts: Record<string, unknown>[];
    credit_cards: Record<string, unknown>[];
    categories: Record<string, unknown>[];
    budgets: Record<string, unknown>[];
    holdings: Record<string, unknown>[];
    holding_transactions: Record<string, unknown>[];
    goals: Record<string, unknown>[];
    loans: Record<string, unknown>[];
    loan_payments: Record<string, unknown>[];
    lending_friends: Record<string, unknown>[];
    split_entries: Record<string, unknown>[];
    lending_groups: Record<string, unknown>[];
    lending_group_members: Record<string, unknown>[];
    group_expenses: Record<string, unknown>[];
    group_expense_shares: Record<string, unknown>[];
    transactions: Record<string, unknown>[];
    attachments: Record<string, unknown>[];
  };
}

export interface SyncAdapter {
  /** Push local records modified after `since` to a remote store. */
  pushChanges(userId: string, since: number): Promise<{ pushedCount: number }>;
  /** Pull remote records modified after `since` and merge by `public_id`. */
  pullChanges(userId: string, since: number): Promise<{ pulledCount: number }>;
  /** Returns the last successful sync epoch timestamp, or null if never synced. */
  getLastSyncAt(userId: string): Promise<number | null>;
}
