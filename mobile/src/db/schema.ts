export const SCHEMA_VERSION = 6;

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     INTEGER PRIMARY KEY,
  app_version TEXT NOT NULL,
  applied_at  INTEGER NOT NULL,
  notes       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id         TEXT    NOT NULL UNIQUE,
  name              TEXT    NOT NULL,
  email             TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  username          TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  phone             TEXT    NULL,
  biometric_enabled INTEGER NOT NULL DEFAULT 0 CHECK(biometric_enabled IN (0, 1)),
  pin_hash          TEXT    NULL,
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone
  ON users(phone) WHERE phone IS NOT NULL;

CREATE TABLE IF NOT EXISTS bank_accounts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id   TEXT    NOT NULL UNIQUE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  kind        TEXT    NOT NULL DEFAULT 'Saving',
  is_primary  INTEGER NOT NULL DEFAULT 0 CHECK(is_primary IN (0, 1)),
  balance     INTEGER NOT NULL DEFAULT 0,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_user
  ON bank_accounts(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_bank_accounts_primary
  ON bank_accounts(user_id) WHERE is_primary = 1 AND is_archived = 0;

CREATE TABLE IF NOT EXISTS credit_cards (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id         TEXT    NOT NULL UNIQUE,
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  linked_account_id INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  name              TEXT    NOT NULL,
  network           TEXT    NOT NULL CHECK(network IN ('Visa','Mastercard','RuPay','Amex')),
  outstanding       INTEGER NOT NULL DEFAULT 0 CHECK(outstanding >= 0),
  credit_limit      INTEGER NOT NULL CHECK(credit_limit > 0),
  billing_day       INTEGER NOT NULL CHECK(billing_day BETWEEN 1 AND 31),
  due_day           INTEGER NOT NULL CHECK(due_day BETWEEN 1 AND 31),
  is_archived       INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_credit_cards_user
  ON credit_cards(user_id);

CREATE TABLE IF NOT EXISTS categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id   TEXT    NOT NULL UNIQUE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name        TEXT    NOT NULL,
  type        TEXT    NOT NULL CHECK(type IN ('Expense','Income','Transfer','Lending','Investment')),
  emoji       TEXT    NOT NULL,
  color       TEXT    NOT NULL,
  group_name  TEXT    NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_unique_active
  ON categories(user_id, type, name COLLATE NOCASE) WHERE is_archived = 0;

CREATE TABLE IF NOT EXISTS budgets (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id        TEXT    NOT NULL UNIQUE,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id      INTEGER NULL     REFERENCES categories(id) ON DELETE SET NULL,
  name             TEXT    NOT NULL,
  recurrence       TEXT    NOT NULL CHECK(recurrence IN ('One-time','Weekly','Monthly','Quarterly','Yearly')),
  start_date       TEXT    NULL,
  end_date         TEXT    NULL,
  spent_amount     INTEGER NOT NULL DEFAULT 0 CHECK(spent_amount >= 0),
  limit_amount     INTEGER NOT NULL CHECK(limit_amount > 0),
  rollover_enabled INTEGER NOT NULL DEFAULT 0 CHECK(rollover_enabled IN (0, 1)),
  is_archived      INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at       INTEGER NOT NULL,
  updated_at       INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_budgets_user
  ON budgets(user_id) WHERE is_archived = 0;

CREATE TABLE IF NOT EXISTS holdings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id     TEXT    NOT NULL UNIQUE,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT    NOT NULL,
  category      TEXT    NOT NULL CHECK(category IN ('Mutual Funds','Stocks','ETFs','Bonds','Gold','Silver','F&O','Commodities')),
  invested      INTEGER NOT NULL DEFAULT 0 CHECK(invested >= 0),
  is_sip        INTEGER NOT NULL DEFAULT 0 CHECK(is_sip IN (0, 1)),
  sip_amount    INTEGER NULL     CHECK(sip_amount > 0),
  sip_status    TEXT    NULL     CHECK(sip_status IN ('Active','Skipped')),
  sip_frequency TEXT    NULL     CHECK(sip_frequency IN ('Weekly','Monthly','Quarterly','Yearly')),
  next_sip_date TEXT    NULL,
  is_archived   INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS holding_transactions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id   TEXT    NOT NULL UNIQUE,
  holding_id  INTEGER NOT NULL REFERENCES holdings(id) ON DELETE CASCADE,
  tx_type     TEXT    NOT NULL CHECK(tx_type IN ('Buy','SIP','Sell')),
  amount      INTEGER NOT NULL CHECK(amount > 0),
  account_id  INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  tx_date     TEXT    NOT NULL,
  note        TEXT    NULL,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS goals (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id         TEXT    NOT NULL UNIQUE,
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  linked_account_id INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  linked_holding_id INTEGER NULL     REFERENCES holdings(id)      ON DELETE SET NULL,
  name              TEXT    NOT NULL,
  where_saving      TEXT    NOT NULL DEFAULT '',
  saved_amount      INTEGER NOT NULL DEFAULT 0 CHECK(saved_amount >= 0),
  target_amount     INTEGER NOT NULL CHECK(target_amount > 0),
  monthly_pace      INTEGER NULL     CHECK(monthly_pace >= 0),
  target_date       TEXT    NOT NULL,
  is_archived       INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at        INTEGER NOT NULL,
  updated_at        INTEGER NOT NULL,
  CHECK (NOT (linked_account_id IS NOT NULL AND linked_holding_id IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_goals_user
  ON goals(user_id) WHERE is_archived = 0;

CREATE TABLE IF NOT EXISTS loans (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id              TEXT    NOT NULL UNIQUE,
  user_id                INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  linked_account_id      INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  name                   TEXT    NOT NULL,
  outstanding            INTEGER NOT NULL DEFAULT 0 CHECK(outstanding >= 0),
  emi_amount             INTEGER NOT NULL CHECK(emi_amount > 0),
  interest_rate_bps      INTEGER NOT NULL DEFAULT 0,
  interest_period        TEXT    NOT NULL CHECK(interest_period IN ('Weekly','Monthly','Quarterly','Half-Yearly','Yearly')),
  repayment_frequency    TEXT    NOT NULL CHECK(repayment_frequency IN ('Weekly','Monthly','Quarterly','Half-Yearly','Yearly')),
  due_day                INTEGER NOT NULL CHECK(due_day BETWEEN 1 AND 31),
  paid_installments      INTEGER NOT NULL DEFAULT 0 CHECK(paid_installments >= 0),
  total_installments     INTEGER NOT NULL CHECK(total_installments > 0),
  is_current_period_paid INTEGER NOT NULL DEFAULT 0 CHECK(is_current_period_paid IN (0, 1)),
  is_archived            INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at             INTEGER NOT NULL,
  updated_at             INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS loan_payments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id   TEXT    NOT NULL UNIQUE,
  loan_id     INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  account_id  INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  amount      INTEGER NOT NULL CHECK(amount > 0),
  paid_date   TEXT    NOT NULL,
  note        TEXT    NULL,
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_loans_user
  ON loans(user_id) WHERE is_archived = 0;
CREATE INDEX IF NOT EXISTS idx_loan_payments_loan
  ON loan_payments(loan_id, paid_date DESC);

CREATE TABLE IF NOT EXISTS friends (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id   TEXT    NOT NULL UNIQUE,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id   INTEGER NULL     REFERENCES users(id) ON DELETE SET NULL,
  name        TEXT    NULL,
  contact_id  TEXT    NULL,
  phone       TEXT    NULL,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  CHECK (friend_id IS NOT NULL OR (name IS NOT NULL AND length(trim(name)) > 0))
);

CREATE INDEX IF NOT EXISTS idx_friends_user
  ON friends(user_id) WHERE is_archived = 0;
CREATE UNIQUE INDEX IF NOT EXISTS idx_friends_linked_user
  ON friends(user_id, friend_id) WHERE friend_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS splits_friends (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id      TEXT    NOT NULL UNIQUE,
  user_id        INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  friend_id      INTEGER NOT NULL REFERENCES friends(id) ON DELETE CASCADE,
  category_id    INTEGER NULL     REFERENCES categories(id) ON DELETE SET NULL,
  title          TEXT    NOT NULL,
  paid_by        TEXT    NOT NULL CHECK(paid_by IN ('user','friend')),
  amount         INTEGER NOT NULL CHECK(amount > 0),
  user_share_pct REAL    NOT NULL DEFAULT 50 CHECK(user_share_pct >= 0 AND user_share_pct <= 100),
  settled        INTEGER NOT NULL DEFAULT 0 CHECK(settled IN (0, 1)),
  account_id     INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  tx_date        TEXT    NOT NULL,
  note           TEXT    NULL,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS friends_group (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id   TEXT    NOT NULL UNIQUE,
  name        TEXT    NOT NULL,
  initials    TEXT    NOT NULL,
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK(is_archived IN (0, 1)),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id INTEGER NOT NULL REFERENCES friends_group(id) ON DELETE CASCADE,
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, user_id)
);

CREATE TABLE IF NOT EXISTS group_friend_members (
  group_id  INTEGER NOT NULL REFERENCES friends_group(id) ON DELETE CASCADE,
  friend_id INTEGER NOT NULL REFERENCES friends(id) ON DELETE CASCADE,
  PRIMARY KEY (group_id, friend_id)
);

CREATE TABLE IF NOT EXISTS group_expenses (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id       TEXT    NOT NULL UNIQUE,
  group_id        INTEGER NOT NULL REFERENCES friends_group(id) ON DELETE CASCADE,
  category_id     INTEGER NULL     REFERENCES categories(id) ON DELETE SET NULL,
  title           TEXT    NOT NULL,
  paid_by_user_id INTEGER NULL     REFERENCES users(id) ON DELETE SET NULL,
  paid_by_name    TEXT    NULL,
  account_id      INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  is_settlement   INTEGER NOT NULL DEFAULT 0 CHECK(is_settlement IN (0, 1)),
  total_paid      INTEGER NOT NULL CHECK(total_paid > 0),
  split_json      TEXT    NOT NULL,
  tx_date         TEXT    NOT NULL,
  note            TEXT    NULL,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS transactions (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id       TEXT    NOT NULL UNIQUE,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind            TEXT    NOT NULL CHECK(kind IN ('expense','income','investment','transfer','lending')),
  direction       TEXT    NOT NULL CHECK(direction IN ('outflow','inflow','transfer')),
  amount          INTEGER NOT NULL CHECK(amount > 0),
  personal_share  INTEGER NULL     CHECK(personal_share >= 0),
  category_id     INTEGER NULL     REFERENCES categories(id) ON DELETE SET NULL,
  title           TEXT    NOT NULL,
  note            TEXT    NULL,
  account_id      INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  to_account_id   INTEGER NULL     REFERENCES bank_accounts(id) ON DELETE SET NULL,
  credit_card_id  INTEGER NULL     REFERENCES credit_cards(id) ON DELETE SET NULL,
  budget_id       INTEGER NULL     REFERENCES budgets(id) ON DELETE SET NULL,
  source_type     TEXT    NOT NULL DEFAULT 'manual',
  source_id       INTEGER NULL,
  tx_date         TEXT    NOT NULL,
  metadata_json   TEXT    NULL,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tx_user_date
  ON transactions(user_id, tx_date DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_tx_user_kind_date
  ON transactions(user_id, kind, tx_date DESC);
CREATE INDEX IF NOT EXISTS idx_tx_source
  ON transactions(source_type, source_id);

CREATE TABLE IF NOT EXISTS attachments (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  public_id        TEXT    NOT NULL UNIQUE,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  transaction_id   INTEGER NULL REFERENCES transactions(id) ON DELETE CASCADE,
  group_expense_id INTEGER NULL REFERENCES group_expenses(id) ON DELETE CASCADE,
  file_name        TEXT    NOT NULL,
  local_uri        TEXT    NOT NULL,
  mime_type        TEXT    NULL,
  created_at       INTEGER NOT NULL,
  CHECK (transaction_id IS NOT NULL OR group_expense_id IS NOT NULL)
);
`;
