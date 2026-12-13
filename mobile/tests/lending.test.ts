import test from 'node:test';
import assert from 'node:assert/strict';

import { mountProviders } from './helpers/react-shim.mjs';
import { resetMockDb, getMockDbState } from './helpers/mock-db.mjs';
import { AccountsProvider, useAccounts } from '@/hooks/useAccounts';
import { LendingProvider, useLending } from '@/hooks/useLending';
import { getTodayLabel } from '@/utils/ledger';

async function setupLending() {
  resetMockDb();
  return mountProviders([AccountsProvider, LendingProvider], () => ({
    accounts: useAccounts(),
    lending: useLending(),
  }));
}

function getAllLedgerTxs(accountsHook: ReturnType<typeof useAccounts>) {
  return accountsHook.monthTransactions.flatMap((m) =>
    m.groups.flatMap((g) => g.items)
  );
}

test('friend CRUD & individual split (paid by you vs paid by friend) + delete sync', async () => {
  const app = await setupLending();
  try {
    app.current.accounts.createAccount({
      name: 'HDFC',
      kind: 'Saving',
      balance: 10000,
    });
    const rohan = await app.current.lending.addFriend('Rohan');
    await app.flush();

    const acc = app.current.accounts.accounts[0];
    assert.equal(app.current.lending.friends.length, 1);

    // 1. Paid by you: total 600, yourShare 200, Rohan owes 400
    app.current.lending.submitIndividualSplit({
      totalAmount: 600,
      title: 'Lunch',
      dateLabel: getTodayLabel(),
      paidBy: 'you',
      yourShare: 200,
      friendShares: [{ friendId: rohan.id, amount: 400 }],
      accountId: acc.id,
    });
    await app.flush();

    let rohanState = app.current.lending.friends.find((f) => f.id === rohan.id)!;
    assert.equal(rohanState.balance, 400);
    assert.equal(rohanState.entries.length, 1);
    assert.equal(app.current.accounts.accounts[0].balance, 9400);

    // 2. Paid by Rohan: total 300, yourShare 150 -> net balance becomes 400 - 150 = 250
    app.current.lending.submitIndividualSplit({
      totalAmount: 300,
      title: 'Coffee',
      dateLabel: getTodayLabel(),
      paidBy: rohan.id,
      yourShare: 150,
      friendShares: [],
    });
    await app.flush();

    rohanState = app.current.lending.friends.find((f) => f.id === rohan.id)!;
    assert.equal(rohanState.balance, 250);
    assert.equal(rohanState.entries.length, 2);

    // Ledger should have 2 transactions
    assert.equal(getAllLedgerTxs(app.current.accounts).length, 2);

    // Delete the second entry (Coffee, you_owe 150) -> balance back to 400 & ledger tx removed
    const coffeeEntry = rohanState.entries.find((e) => e.title === 'Coffee')!;
    app.current.lending.deleteFriendEntry(rohan.id, coffeeEntry.id);
    await app.flush();

    rohanState = app.current.lending.friends.find((f) => f.id === rohan.id)!;
    assert.equal(rohanState.balance, 400);
    assert.equal(rohanState.entries.length, 1);
    assert.equal(
      getAllLedgerTxs(app.current.accounts).some((t) => t.title === 'Coffee'),
      false
    );

    // Rename & delete friend
    app.current.lending.renameFriend(rohan.id, 'Rohan K');
    await app.flush();
    assert.equal(app.current.lending.friends[0].name, 'Rohan K');

    app.current.lending.deleteFriend(rohan.id);
    await app.flush();
    assert.equal(app.current.lending.friends.length, 0);
  } finally {
    app.unmount();
  }
});

test('group split: member balances, paise rounding, edit, delete, and settle sync', async () => {
  const app = await setupLending();
  try {
    app.current.accounts.createAccount({
      name: 'SBI',
      kind: 'Saving',
      balance: 20000,
    });
    const alice = await app.current.lending.addFriend('Alice');
    const bob = await app.current.lending.addFriend('Bob');
    await app.flush();

    const group = await app.current.lending.addGroup('Goa Trip', 3, [
      alice.id,
      bob.id,
    ]);
    await app.flush();

    const sbi = app.current.accounts.accounts[0];

    // Split ₹100 among 3 (you paid): yourShare 33.34, Alice 33.33, Bob 33.33
    app.current.lending.submitGroupSplit({
      groupId: group.id,
      totalAmount: 100,
      title: 'Snacks',
      dateLabel: getTodayLabel(),
      paidBy: 'you',
      yourShare: 33.34,
      memberShares: [
        { memberId: alice.id, name: 'Alice', amount: 33.33 },
        { memberId: bob.id, name: 'Bob', amount: 33.33 },
      ],
      accountId: sbi.id,
    });
    await app.flush();

    let g = app.current.lending.groups.find((x) => x.id === group.id)!;
    assert.equal(g.totalSpent, 100);
    assert.equal(Math.round(g.balance * 100) / 100, 66.66);
    assert.equal(
      g.memberBalances.find((m) => m.memberId === alice.id)?.balance,
      33.33
    );
    assert.equal(
      g.memberBalances.find((m) => m.memberId === bob.id)?.balance,
      33.33
    );
    assert.equal(app.current.accounts.accounts[0].balance, 19900);

    // Edit group expense from ₹100 to ₹300
    const expId = g.expenses[0].id;
    const syncedTxBefore = getAllLedgerTxs(app.current.accounts).find(
      (t) => t.sourceRef === `gexp:${group.id}:${expId}`
    )!;
    assert.equal(syncedTxBefore.kind, 'expense');
    assert.equal(syncedTxBefore.amount, -100);
    assert.equal(syncedTxBefore.badge, undefined);

    app.current.lending.updateGroupExpense(group.id, expId, {
      amount: 300,
      title: 'Dinner & Drinks',
    });
    await app.flush();

    g = app.current.lending.groups.find((x) => x.id === group.id)!;
    assert.equal(g.totalSpent, 300);
    assert.equal(g.balance, 200);
    assert.equal(g.expenses[0].title, 'Dinner & Drinks');
    assert.equal(
      g.memberBalances.find((m) => m.memberId === alice.id)?.balance,
      100
    );
    const syncedTxAfter = getAllLedgerTxs(app.current.accounts).find(
      (t) => t.sourceRef === `gexp:${group.id}:${expId}`
    )!;
    assert.equal(syncedTxAfter.kind, 'expense');
    assert.equal(syncedTxAfter.amount, -300);

    // Group split paid by Alice should NOT create a transaction in Transactions
    app.current.lending.submitGroupSplit({
      groupId: group.id,
      totalAmount: 150,
      title: 'Taxi',
      dateLabel: getTodayLabel(),
      paidBy: alice.id,
      yourShare: 50,
      memberShares: [
        { memberId: alice.id, name: 'Alice', amount: 50 },
        { memberId: bob.id, name: 'Bob', amount: 50 },
      ],
    });
    await app.flush();
    assert.equal(
      getAllLedgerTxs(app.current.accounts).some((t) =>
        t.title.includes('Taxi')
      ),
      false
    );

    // Mark group settled
    app.current.lending.markGroupSettled(group.id, sbi.id);
    await app.flush();

    g = app.current.lending.groups.find((x) => x.id === group.id)!;
    assert.equal(g.balance, 0);
    assert.ok(g.memberBalances.every((m) => m.balance === 0));

    // Delete the Dinner & Drinks expense -> totalSpent drops, member balances revert
    app.current.lending.deleteGroupExpense(group.id, expId);
    await app.flush();

    g = app.current.lending.groups.find((x) => x.id === group.id)!;
    assert.equal(g.expenses.some((e) => e.id === expId), false);
    assert.equal(
      getAllLedgerTxs(app.current.accounts).some(
        (t) => t.sourceRef === `gexp:${group.id}:${expId}`
      ),
      false
    );
  } finally {
    app.unmount();
  }
});

test('reload ID consistency: group expense & friend entry IDs match DB and ledger after remount', async () => {
  const app1 = await setupLending();
  const sam = await app1.current.lending.addFriend('Sam');
  await app1.flush();
  const grp = await app1.current.lending.addGroup('Flatmates', 2, [sam.id]);
  await app1.flush();

  app1.current.lending.submitGroupSplit({
    groupId: grp.id,
    totalAmount: 500,
    title: 'Wifi Bill',
    dateLabel: getTodayLabel(),
    paidBy: 'you',
    yourShare: 250,
    memberShares: [{ memberId: sam.id, name: 'Sam', amount: 250 }],
  });
  await app1.flush();

  const inMemExpId = app1.current.lending.groups[0].expenses[0].id;
  const dbExpId = getMockDbState().groups[0].expenses[0].id;
  const ledgerSourceRefs = getMockDbState().transactions.map((t) => t.sourceRef);

  // Temp ge-<stamp> ID must be replaced with numeric DB ID so reload matches!
  assert.equal(inMemExpId, dbExpId);
  assert.ok(/^\d+$/.test(inMemExpId), `Expected numeric DB id, got ${inMemExpId}`);
  assert.ok(
    ledgerSourceRefs.includes(`gexp:${grp.id}:${dbExpId}`),
    `Ledger sourceRef must use DB id ${dbExpId}, got ${JSON.stringify(ledgerSourceRefs)}`
  );

  app1.unmount();

  // Remount and delete expense after reload
  const app2 = await mountProviders([AccountsProvider, LendingProvider], () => ({
    accounts: useAccounts(),
    lending: useLending(),
  }));
  try {
    const reloadedGroup = app2.current.lending.groups.find((g) => g.id === grp.id)!;
    assert.equal(reloadedGroup.expenses.length, 1);
    app2.current.lending.deleteGroupExpense(grp.id, reloadedGroup.expenses[0].id);
    await app2.flush();

    assert.equal(
      app2.current.lending.groups.find((g) => g.id === grp.id)!.expenses.length,
      0
    );
    assert.equal(getMockDbState().groups[0].expenses.length, 0);
    assert.equal(getMockDbState().transactions.length, 0);
  } finally {
    app2.unmount();
  }
});
