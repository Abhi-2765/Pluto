// Stateful in-memory mock for @/db that simulates SQLite auto-increment IDs and reload behavior.

function round2(v) {
  return Math.round(v * 100) / 100;
}

function createInitialState() {
  return {
    nextId: 100,
    accounts: [],
    categories: [],
    transactions: [],
    friends: [],
    groups: [],
    holdings: [],
    loans: [],
    loanPayments: [],
    cards: [],
    budgets: [],
    goals: [],
  };
}

let db = createInitialState();

export function resetMockDb() {
  db = createInitialState();
}

export function getMockDbState() {
  return db;
}

function allocId() {
  db.nextId += 1;
  return db.nextId;
}

// --- Bank Accounts ---
export async function listBankAccountsDb(_userId) {
  return db.accounts.filter((a) => !a.archived).map((a) => ({ ...a }));
}

export const listBankAccounts = listBankAccountsDb;

export async function createBankAccountDb(_userId, input) {
  const id = String(allocId());
  if (input.isPrimary) {
    db.accounts = db.accounts.map((a) => ({ ...a, isPrimary: false }));
  }
  const acc = {
    id,
    name: input.name,
    kind: input.kind,
    balance: round2(input.balance),
    isPrimary: Boolean(input.isPrimary),
    archived: false,
  };
  db.accounts.unshift(acc);
  return { ...acc };
}

export async function updateBankAccountDb(_userId, id, input) {
  const strId = String(id);
  if (input.isPrimary) {
    db.accounts = db.accounts.map((a) => ({ ...a, isPrimary: false }));
  }
  db.accounts = db.accounts.map((a) =>
    a.id === strId ? { ...a, ...input, balance: round2(input.balance) } : a
  );
}

export async function archiveBankAccountDb(_userId, id) {
  const strId = String(id);
  db.accounts = db.accounts.map((a) => (a.id === strId ? { ...a, archived: true } : a));
}

export async function adjustBankBalanceDb(id, delta) {
  const strId = String(id);
  db.accounts = db.accounts.map((a) =>
    a.id === strId ? { ...a, balance: round2(a.balance + delta) } : a
  );
}

export async function reorderBankAccountsDb(_userId, _orderedIds) {}

// --- Categories ---
export async function listCategoriesDb(_userId) {
  return db.categories.map((c) => ({ ...c }));
}

export async function syncCategoriesDb(_userId, categories) {
  db.categories = categories.map((c) => ({ ...c }));
  return db.categories.map((c) => ({ ...c }));
}

// --- Transactions ---
export async function listTransactionsDb(_userId) {
  return db.transactions.map((t) => ({ ...t }));
}

export async function upsertTransactionDb(_userId, tx) {
  const key = tx.sourceRef ?? tx.id;
  db.transactions = db.transactions.filter(
    (t) => (tx.sourceRef ? t.sourceRef !== key && t.id !== key : t.id !== tx.id)
  );
  db.transactions.unshift({ ...tx });
}

export async function removeTransactionBySourceDb(_userId, sourceRef) {
  db.transactions = db.transactions.filter(
    (t) => t.sourceRef !== sourceRef && t.id !== sourceRef
  );
}

export async function renameAccountInTransactionsDb(
  _userId,
  _accountId,
  _oldName,
  _newName
) {}

// --- Lending (Friends & Groups) ---
export async function listFriendsDb(_userId) {
  return db.friends
    .filter((f) => !f.archived)
    .map((f) => ({
      ...f,
      entries: f.entries.map((e) => ({ ...e })),
    }));
}

export async function createFriendDb(_userId, name) {
  const id = String(allocId());
  const friend = {
    id,
    name: name.trim(),
    balance: 0,
    lastActivity: 'Added today',
    entries: [],
    archived: false,
  };
  db.friends.unshift(friend);
  return { ...friend, entries: [] };
}

export async function renameFriendDb(_userId, id, name) {
  const strId = String(id);
  db.friends = db.friends.map((f) => (f.id === strId ? { ...f, name } : f));
}

export async function archiveFriendDb(_userId, id) {
  const strId = String(id);
  db.friends = db.friends.map((f) => (f.id === strId ? { ...f, archived: true } : f));
}

export async function addSplitEntryDb(friendId, entryData, nextBalance) {
  const strId = String(friendId);
  const entryId = String(allocId());
  const entry = { id: entryId, ...entryData };
  db.friends = db.friends.map((f) =>
    f.id === strId
      ? {
          ...f,
          balance: round2(nextBalance),
          entries: [entry, ...f.entries],
        }
      : f
  );
  return entry;
}

export async function deleteSplitEntryDb(friendId, entryId, nextBalance) {
  const strFriendId = String(friendId);
  const strEntryId = String(entryId);
  db.friends = db.friends.map((f) =>
    f.id === strFriendId
      ? {
          ...f,
          balance: round2(nextBalance),
          entries: f.entries.filter((e) => e.id !== strEntryId),
        }
      : f
  );
}

export async function listGroupsDb(_userId) {
  return db.groups
    .filter((g) => !g.archived)
    .map((g) => ({
      ...g,
      memberBalances: g.memberBalances.map((m) => ({ ...m })),
      expenses: g.expenses.map((e) => ({
        ...e,
        shares: e.shares.map((s) => ({ ...s })),
      })),
      entries: g.entries.map((e) => ({ ...e })),
    }));
}

export async function createGroupDb(_userId, name, initials, friendIds = []) {
  const id = allocId();
  const strId = String(id);
  const memberBalances = friendIds.map((fid) => {
    const f = db.friends.find((fr) => fr.id === String(fid));
    return {
      memberId: String(fid),
      name: f?.name ?? `Member ${fid}`,
      balance: 0,
    };
  });
  const group = {
    id: strId,
    name: name.trim(),
    initials: initials || name.trim().slice(0, 2).toUpperCase(),
    memberCount: Math.max(2, friendIds.length + 1),
    memberIds: friendIds.map(String),
    totalSpent: 0,
    balance: 0,
    memberBalances,
    expenses: [],
    entries: [],
    archived: false,
  };
  db.groups.unshift(group);
  return id;
}

export async function updateGroupStateDb(groupId, totalSpent, balance, memberBalances) {
  const strId = String(groupId);
  db.groups = db.groups.map((g) =>
    g.id === strId
      ? {
          ...g,
          totalSpent: round2(totalSpent),
          balance: round2(balance),
          memberBalances: memberBalances.map((m) => ({ ...m })),
        }
      : g
  );
}

export async function addGroupExpenseDb(groupId, expense, _payerFriendId, _yourShare, _dateKey, _note) {
  const strId = String(groupId);
  const dbExpId = String(allocId());
  const savedExpense = {
    ...expense,
    id: dbExpId,
    shares: expense.shares.map((s) => ({ ...s })),
  };
  db.groups = db.groups.map((g) =>
    g.id === strId ? { ...g, expenses: [savedExpense, ...g.expenses] } : g
  );
  return Number(dbExpId);
}

export async function deleteGroupExpenseDb(groupId, expenseId) {
  const strGroupId = String(groupId);
  const strExpId = String(expenseId);
  db.groups = db.groups.map((g) =>
    g.id === strGroupId
      ? { ...g, expenses: g.expenses.filter((e) => e.id !== strExpId) }
      : g
  );
}

export async function archiveGroupDb(_userId, id) {
  const strId = String(id);
  db.groups = db.groups.map((g) => (g.id === strId ? { ...g, archived: true } : g));
}

export async function renameGroupDb(_userId, groupId, name, initials) {
  const strId = String(groupId);
  db.groups = db.groups.map((g) =>
    g.id === strId ? { ...g, name, initials } : g
  );
}

export async function toggleGroupMemberDb(groupId, friendId, added) {
  const strGroupId = String(groupId);
  const strFriendId = String(friendId);
  db.groups = db.groups.map((g) => {
    if (g.id !== strGroupId) return g;
    const memberIds = added
      ? g.memberIds.includes(strFriendId)
        ? g.memberIds
        : [...g.memberIds, strFriendId]
      : g.memberIds.filter((id) => id !== strFriendId);
    return { ...g, memberIds, memberCount: Math.max(2, memberIds.length + 1) };
  });
}

export async function updateGroupExpenseDb(groupId, expense) {
  const strGroupId = String(groupId);
  const strExpId = String(expense.id);
  db.groups = db.groups.map((g) =>
    g.id === strGroupId
      ? {
          ...g,
          expenses: g.expenses.map((e) =>
            e.id === strExpId
              ? { ...expense, shares: expense.shares.map((s) => ({ ...s })) }
              : e
          ),
        }
      : g
  );
}

// --- Investments ---
export async function listHoldingsDb(_userId) {
  return db.holdings
    .filter((h) => !h.archived)
    .map((h) => ({ ...h, transactions: h.transactions.map((t) => ({ ...t })) }));
}

export async function createHoldingDb(_userId, input, initialTx) {
  const id = String(allocId());
  const txs = initialTx ? [{ id: String(allocId()), ...initialTx }] : [];
  const holding = {
    ...input,
    id,
    transactions: txs,
    archived: false,
  };
  db.holdings.unshift(holding);
  return { ...holding, transactions: txs.map((t) => ({ ...t })) };
}

export async function updateHoldingMetaDb(_userId, id, patch) {
  const strId = String(id);
  db.holdings = db.holdings.map((h) => (h.id === strId ? { ...h, ...patch } : h));
}

export async function archiveHoldingDb(_userId, id) {
  const strId = String(id);
  db.holdings = db.holdings.map((h) => (h.id === strId ? { ...h, archived: true } : h));
}

export async function addHoldingTxDb(holdingId, txData, nextInvested) {
  const strId = String(holdingId);
  const tx = { id: String(allocId()), ...txData };
  db.holdings = db.holdings.map((h) =>
    h.id === strId
      ? { ...h, invested: round2(nextInvested), transactions: [tx, ...h.transactions] }
      : h
  );
  return { ...tx };
}

export async function updateHoldingTxDb(holdingId, txId, updatedTx, nextInvested) {
  const strHoldingId = String(holdingId);
  const strTxId = String(txId);
  db.holdings = db.holdings.map((h) =>
    h.id === strHoldingId
      ? {
          ...h,
          invested: round2(nextInvested),
          transactions: h.transactions.map((t) => (t.id === strTxId ? { ...updatedTx } : t)),
        }
      : h
  );
}

export async function deleteHoldingTxDb(holdingId, txId, nextInvested) {
  const strHoldingId = String(holdingId);
  const strTxId = String(txId);
  db.holdings = db.holdings.map((h) =>
    h.id === strHoldingId
      ? {
          ...h,
          invested: round2(nextInvested),
          transactions: h.transactions.filter((t) => t.id !== strTxId),
        }
      : h
  );
}

// --- Loans ---
export async function listLoansDb(_userId) {
  return db.loans.filter((l) => !l.archived).map((l) => ({ ...l }));
}

export async function createLoanDb(_userId, input) {
  const id = String(allocId());
  const loan = { id, ...input, archived: false };
  db.loans.unshift(loan);
  return { ...loan };
}

export async function updateLoanDb(_userId, id, input) {
  const strId = String(id);
  db.loans = db.loans.map((l) => (l.id === strId ? { ...l, ...input } : l));
}

export async function archiveLoanDb(_userId, id) {
  const strId = String(id);
  db.loans = db.loans.map((l) => (l.id === strId ? { ...l, archived: true } : l));
}

export async function recordLoanPaymentDb(_userId, loanId, amount, paidDate, accountId, note) {
  if (amount <= 0) {
    throw new Error('CHECK constraint failed: amount > 0');
  }
  const paymentId = allocId();
  const strId = String(loanId);
  db.loans = db.loans.map((l) =>
    l.id === strId
      ? {
          ...l,
          outstanding: Math.max(0, round2(l.outstanding - amount)),
          paidInstallments: Math.min(l.totalInstallments, l.paidInstallments + 1),
          isCurrentPeriodPaid: true,
        }
      : l
  );
  db.loanPayments.push({ id: paymentId, loanId: strId, amount, paidDate, accountId, note });
  return paymentId;
}

// --- Credit Cards ---
export async function listCreditCardsDb(_userId) {
  return db.cards.filter((c) => !c.archived).map((c) => ({ ...c }));
}

export async function createCreditCardDb(_userId, input) {
  const id = String(allocId());
  const card = { id, last4: '4242', ...input, archived: false };
  db.cards.unshift(card);
  return { ...card };
}

export async function updateCreditCardDb(_userId, id, input) {
  const strId = String(id);
  db.cards = db.cards.map((c) => (c.id === strId ? { ...c, ...input } : c));
}

export async function archiveCreditCardDb(_userId, id) {
  const strId = String(id);
  db.cards = db.cards.map((c) => (c.id === strId ? { ...c, archived: true } : c));
}

export async function adjustCardOutstandingDb(_userId, id, delta) {
  const strId = String(id);
  db.cards = db.cards.map((c) =>
    c.id === strId
      ? { ...c, outstanding: Math.max(0, round2(c.outstanding + delta)) }
      : c
  );
}

// --- Plan (Budgets & Goals) ---
export async function listBudgetsDb(_userId) {
  return db.budgets.map((b) => ({ ...b }));
}

export async function createBudgetDb(_userId, budget) {
  const id = String(allocId());
  const item = { id, ...budget };
  db.budgets.unshift(item);
  return { ...item };
}

export async function addBudgetSpendDb(_userId, id, amount) {
  const strId = String(id);
  db.budgets = db.budgets.map((b) =>
    b.id === strId ? { ...b, spent: round2(b.spent + amount) } : b
  );
}

export async function listGoalsDb(_userId) {
  return db.goals.map((g) => ({ ...g }));
}

export async function createGoalDb(_userId, goal) {
  const id = String(allocId());
  const item = { id, ...goal };
  db.goals.unshift(item);
  return { ...item };
}
