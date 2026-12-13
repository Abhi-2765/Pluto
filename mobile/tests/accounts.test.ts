import test from 'node:test';
import assert from 'node:assert/strict';

import { mountProviders } from './helpers/react-shim.mjs';
import { resetMockDb, getMockDbState } from './helpers/mock-db.mjs';
import {
  ACCOUNT_NAME_MAX,
  AccountsProvider,
  useAccounts,
} from '@/hooks/useAccounts';
import { TODAY_DATE_KEY } from '@/utils/ledger';

async function setupAccounts() {
  resetMockDb();
  return mountProviders([AccountsProvider], () => useAccounts());
}

test('createAccount, updateAccount, deleteAccount, reorderAccounts', async () => {
  const app = await setupAccounts();
  try {
    app.current.createAccount({
      name: '  HDFC Primary Savings Long Name  ',
      kind: 'Saving',
      balance: 10000.456,
      isPrimary: true,
    });
    await app.flush();

    app.current.createAccount({
      name: 'SBI',
      kind: 'Current',
      balance: 5000,
      isPrimary: false,
    });
    await app.flush();

    assert.equal(app.current.accounts.length, 2);
    const hdfc = app.current.accounts.find((a) => a.name.startsWith('HDFC'))!;
    const sbi = app.current.accounts.find((a) => a.name === 'SBI')!;
    assert.equal(hdfc.name.length, ACCOUNT_NAME_MAX);
    assert.equal(hdfc.balance, 10000.46);
    assert.equal(hdfc.isPrimary, true);
    assert.equal(app.current.totalBalance, 15000.46);

    // Reorder
    app.current.reorderAccounts([hdfc.id, sbi.id]);
    await app.flush();
    assert.equal(app.current.accounts[0].id, hdfc.id);

    // Update balance logs adjustment tx and switches primary
    app.current.updateAccount(sbi.id, {
      name: 'SBI Updated',
      kind: 'Salary',
      balance: 6500,
      isPrimary: true,
    });
    await app.flush();

    const updatedSbi = app.current.accounts.find((a) => a.id === sbi.id)!;
    const updatedHdfc = app.current.accounts.find((a) => a.id === hdfc.id)!;
    assert.equal(updatedSbi.name, 'SBI Updated');
    assert.equal(updatedSbi.balance, 6500);
    assert.equal(updatedSbi.isPrimary, true);
    assert.equal(updatedHdfc.isPrimary, false);

    // Adjustment transaction was recorded
    const allTxs = app.current.monthTransactions.flatMap((m) =>
      m.groups.flatMap((g) => g.items)
    );
    assert.ok(
      allTxs.some((t) => t.title === 'Balance adjustment' && t.amount === 1500)
    );

    // Delete account removes from active list
    app.current.deleteAccount(hdfc.id);
    await app.flush();
    assert.equal(app.current.accounts.length, 1);
    assert.equal(app.current.totalBalance, 6500);
  } finally {
    app.unmount();
  }
});

test('recordExpenseTransaction, recordIncomeTransaction, recordTransferTransaction', async () => {
  const app = await setupAccounts();
  try {
    app.current.createAccount({ name: 'HDFC', kind: 'Saving', balance: 10000 });
    app.current.createAccount({ name: 'ICICI', kind: 'Saving', balance: 2000 });
    await app.flush();

    const hdfc = app.current.accounts.find((a) => a.name === 'HDFC')!;
    const icici = app.current.accounts.find((a) => a.name === 'ICICI')!;

    // Expense
    app.current.recordExpenseTransaction({
      title: 'Groceries',
      amount: 1234.567,
      accountId: hdfc.id,
      categoryName: 'Food',
      dateKey: TODAY_DATE_KEY,
    });
    await app.flush();

    // Income
    app.current.recordIncomeTransaction({
      title: 'Freelance',
      amount: 5000,
      accountId: icici.id,
      categoryName: 'Freelance',
      dateKey: TODAY_DATE_KEY,
    });
    await app.flush();

    // Transfer
    app.current.recordTransferTransaction({
      fromAccountId: hdfc.id,
      toAccountId: icici.id,
      amount: 1500,
      dateKey: TODAY_DATE_KEY,
    });
    await app.flush();

    const hdfcAfter = app.current.accounts.find((a) => a.id === hdfc.id)!;
    const iciciAfter = app.current.accounts.find((a) => a.id === icici.id)!;
    assert.equal(hdfcAfter.balance, 7265.43); // 10000 - 1234.57 - 1500
    assert.equal(iciciAfter.balance, 8500); // 2000 + 5000 + 1500
    assert.equal(app.current.totalBalance, 15765.43);

    const curMonth = app.current.monthTransactions[0];
    assert.equal(curMonth.spent, 1234.57);
    assert.equal(curMonth.income, 5000);
  } finally {
    app.unmount();
  }
});

test('edge cases: zero/negative amounts, same-account transfer, duplicate sourceRef, skipBalanceUpdate', async () => {
  const app = await setupAccounts();
  try {
    app.current.createAccount({ name: 'Axis', kind: 'Saving', balance: 5000 });
    await app.flush();
    const axis = app.current.accounts[0];

    // Zero & negative amounts are ignored
    app.current.recordExpenseTransaction({
      title: 'Zero',
      amount: 0,
      accountId: axis.id,
    });
    app.current.recordExpenseTransaction({
      title: 'Negative',
      amount: -100,
      accountId: axis.id,
    });
    app.current.recordIncomeTransaction({
      title: 'Zero Inc',
      amount: 0,
      accountId: axis.id,
    });
    app.current.recordTransferTransaction({
      fromAccountId: axis.id,
      toAccountId: axis.id,
      amount: 500,
    });
    await app.flush();

    assert.equal(app.current.accounts[0].balance, 5000);
    const txs0 = app.current.monthTransactions.flatMap((m) =>
      m.groups.flatMap((g) => g.items)
    );
    assert.equal(txs0.length, 0);

    // skipBalanceUpdate leaves balance untouched
    app.current.recordExpenseTransaction({
      title: 'Cash / External',
      amount: 250,
      accountId: axis.id,
      skipBalanceUpdate: true,
      sourceRef: 'ext:1',
    });
    await app.flush();
    assert.equal(app.current.accounts[0].balance, 5000);

    // Duplicate sourceRef replaces instead of duplicating
    app.current.upsertSyncedTransaction({
      id: 'sync-1',
      sourceRef: 'dup:1',
      title: 'First',
      meta: 'Expense',
      amount: -100,
      tone: 'expense',
      kind: 'expense',
      dateKey: TODAY_DATE_KEY,
    });
    app.current.upsertSyncedTransaction({
      id: 'sync-2',
      sourceRef: 'dup:1',
      title: 'Second',
      meta: 'Expense',
      amount: -300,
      tone: 'expense',
      kind: 'expense',
      dateKey: TODAY_DATE_KEY,
    });
    await app.flush();

    const dbTxs = getMockDbState().transactions;
    assert.equal(dbTxs.filter((t) => t.sourceRef === 'dup:1').length, 1);
    assert.equal(dbTxs.find((t) => t.sourceRef === 'dup:1')?.amount, -300);
  } finally {
    app.unmount();
  }
});

test('reload persistence: accounts and transactions survive provider remount', async () => {
  const app1 = await setupAccounts();
  app1.current.createAccount({ name: 'Kotak', kind: 'Saving', balance: 4000 });
  await app1.flush();
  const kotakId = app1.current.accounts[0].id;
  app1.current.recordExpenseTransaction({
    title: 'Book',
    amount: 499,
    accountId: kotakId,
    sourceRef: 'book:1',
  });
  await app1.flush();
  app1.unmount();

  // Remount without resetting mock DB
  const app2 = await mountProviders([AccountsProvider], () => useAccounts());
  try {
    assert.equal(app2.current.accounts.length, 1);
    assert.equal(app2.current.accounts[0].balance, 3501);
    const items = app2.current.monthTransactions.flatMap((m) =>
      m.groups.flatMap((g) => g.items)
    );
    assert.equal(items.length, 1);
    assert.equal(items[0].title, 'Book');
  } finally {
    app2.unmount();
  }
});
