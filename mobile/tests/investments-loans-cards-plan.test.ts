import test from 'node:test';
import assert from 'node:assert/strict';

import { mountProviders } from './helpers/react-shim.mjs';
import { resetMockDb, getMockDbState } from './helpers/mock-db.mjs';
import { AccountsProvider, useAccounts } from '@/hooks/useAccounts';
import { InvestmentsProvider, useInvestments } from '@/hooks/useInvestments';
import { LoansProvider, useLoans } from '@/hooks/useLoans';
import { CreditCardsProvider, useCreditCards } from '@/hooks/useCreditCards';
import { PlanProvider, usePlan } from '@/hooks/usePlan';
import { getTodayLabel, TODAY_DATE_KEY } from '@/utils/ledger';

async function setupAllProviders() {
  resetMockDb();
  return mountProviders(
    [
      AccountsProvider,
      InvestmentsProvider,
      LoansProvider,
      CreditCardsProvider,
      PlanProvider,
    ],
    () => ({
      accounts: useAccounts(),
      investments: useInvestments(),
      loans: useLoans(),
      cards: useCreditCards(),
      plan: usePlan(),
    })
  );
}

test('investments: createHolding, Buy/SIP/Sell, edit/delete tx, and deleteHolding balance revert', async () => {
  const app = await setupAllProviders();
  try {
    app.current.accounts.createAccount({
      name: 'HDFC',
      kind: 'Saving',
      balance: 50000,
    });
    await app.flush();
    const hdfcId = app.current.accounts.accounts[0].id;

    // 1. Create SIP holding with initial ₹5000 from HDFC
    app.current.investments.createHolding(
      {
        name: 'Parag Parikh Flexi',
        category: 'Mutual Funds',
        invested: 5000,
        isSip: true,
        sipAmount: 5000,
        sipFrequency: 'Monthly',
        sipStatus: 'Active',
      },
      hdfcId,
      getTodayLabel()
    );
    await app.flush();

    assert.equal(app.current.investments.investments.length, 1);
    let holding = app.current.investments.investments[0];
    assert.equal(holding.invested, 5000);
    assert.equal(app.current.accounts.accounts[0].balance, 45000);

    // 2. Add Buy ₹3000 from HDFC
    app.current.investments.addHoldingTransaction(holding.id, {
      dateLabel: getTodayLabel(),
      type: 'Buy',
      amount: 3000,
      accountId: hdfcId,
      note: 'Lump sum',
    });
    await app.flush();

    holding = app.current.investments.investments[0];
    assert.equal(holding.invested, 8000);
    assert.equal(app.current.accounts.accounts[0].balance, 42000);

    // 3. Add Sell ₹2000 into HDFC
    app.current.investments.addHoldingTransaction(holding.id, {
      dateLabel: getTodayLabel(),
      type: 'Sell',
      amount: 2000,
      accountId: hdfcId,
    });
    await app.flush();

    holding = app.current.investments.investments[0];
    assert.equal(holding.invested, 6000);
    assert.equal(app.current.accounts.accounts[0].balance, 44000);

    // 4. Edit Buy tx from 3000 to 4000 -> invested 7000, HDFC 43000
    const buyTx = holding.transactions.find((t) => t.type === 'Buy')!;
    app.current.investments.updateHoldingTransaction(holding.id, buyTx.id, {
      dateLabel: buyTx.dateLabel,
      type: 'Buy',
      amount: 4000,
      accountId: hdfcId,
    });
    await app.flush();

    holding = app.current.investments.investments[0];
    assert.equal(holding.invested, 7000);
    assert.equal(app.current.accounts.accounts[0].balance, 43000);

    // 5. Delete Sell tx -> invested 9000, HDFC 41000
    const sellTx = holding.transactions.find((t) => t.type === 'Sell')!;
    app.current.investments.deleteHoldingTransaction(holding.id, sellTx.id);
    await app.flush();

    holding = app.current.investments.investments[0];
    assert.equal(holding.invested, 9000);
    assert.equal(app.current.accounts.accounts[0].balance, 41000);

    // 6. SIP status & update & delete
    app.current.investments.setSipStatus(holding.id, 'Skipped');
    app.current.investments.updateSip(holding.id, {
      sipAmount: 7500,
      sipFrequency: 'Quarterly',
      nextSipLabel: '01 Jan',
    });
    await app.flush();
    assert.equal(app.current.investments.investments[0].sipAmount, 7500);

    app.current.investments.deleteSip(holding.id);
    await app.flush();
    assert.equal(app.current.investments.investments[0].isSip, false);

    // 7. Delete holding -> reverts remaining ₹9000 back to HDFC (50000) and cleans ledger
    app.current.investments.deleteHolding(holding.id);
    await app.flush();
    assert.equal(app.current.investments.investments.length, 0);
    assert.equal(app.current.accounts.accounts[0].balance, 50000);
    assert.equal(getMockDbState().transactions.length, 0);
  } finally {
    app.unmount();
  }
});

test('loans: createLoan, payInstallment, ledger sync, and zero/negative EMI guard', async () => {
  const app = await setupAllProviders();
  try {
    app.current.accounts.createAccount({
      name: 'Salary',
      kind: 'Salary',
      balance: 30000,
    });
    app.current.loans.createLoan({
      name: 'Car Loan',
      outstanding: 100000,
      emiAmount: 10000,
      interestRate: 9,
      interestPeriod: 'Yearly',
      repaymentFrequency: 'Monthly',
      dueDay: 5,
      paidInstallments: 0,
      totalInstallments: 12,
      isCurrentPeriodPaid: false,
    });
    await app.flush();

    const accId = app.current.accounts.accounts[0].id;
    const loan = app.current.loans.loans[0];

    // Pay ₹10000 EMI
    app.current.loans.payInstallment({
      loanId: loan.id,
      amount: 10000,
      accountId: accId,
      dateKey: TODAY_DATE_KEY,
    });
    await app.flush();

    const updatedLoan = app.current.loans.loans[0];
    assert.equal(updatedLoan.outstanding, 90000);
    assert.equal(updatedLoan.paidInstallments, 1);
    assert.equal(updatedLoan.isCurrentPeriodPaid, true);
    assert.equal(app.current.accounts.accounts[0].balance, 20000);

    const dbTxs = getMockDbState().transactions;
    assert.equal(dbTxs.length, 1);
    assert.ok(dbTxs[0].sourceRef?.startsWith('loan_emi:'));

    // Zero or negative installment should be ignored without mutating paidInstallments
    app.current.loans.payInstallment({
      loanId: loan.id,
      amount: 0,
      accountId: accId,
    });
    app.current.loans.payInstallment({
      loanId: loan.id,
      amount: -500,
      accountId: accId,
    });
    await app.flush();

    assert.equal(app.current.loans.loans[0].paidInstallments, 1);
    assert.equal(app.current.loans.loans[0].outstanding, 90000);
    assert.equal(app.current.accounts.accounts[0].balance, 20000);
  } finally {
    app.unmount();
  }
});

test('credit cards: createCard, addCardSpend, payCardBill, rounding, and zero/negative guards', async () => {
  const app = await setupAllProviders();
  try {
    app.current.accounts.createAccount({
      name: 'ICICI',
      kind: 'Saving',
      balance: 25000,
    });
    app.current.cards.createCard({
      name: 'HDFC Millennia',
      network: 'Visa',
      outstanding: 1000,
      limit: 100000,
      dueDay: 15,
      billingDay: 20,
    });
    await app.flush();

    const accId = app.current.accounts.accounts[0].id;
    const card = app.current.cards.cards[0];

    // Card spend with paise
    app.current.cards.addCardSpend(card.id, 499.95);
    app.current.cards.addCardSpend(card.id, 0);
    app.current.cards.addCardSpend(card.id, -50);
    await app.flush();

    assert.equal(app.current.cards.cards[0].outstanding, 1499.95);

    // Pay card bill
    app.current.cards.payCardBill({
      cardId: card.id,
      amount: 1499.95,
      accountId: accId,
      dateKey: TODAY_DATE_KEY,
    });
    await app.flush();

    assert.equal(app.current.cards.cards[0].outstanding, 0);
    assert.equal(app.current.accounts.accounts[0].balance, 23500.05);
    const cardPayTxs = getMockDbState().transactions.filter(
      (t) => t.categoryId === 'trf-card-pay'
    );
    assert.equal(cardPayTxs.length, 1);
    assert.equal(cardPayTxs[0].amount, 1499.95);
  } finally {
    app.unmount();
  }
});

test('plan: createBudget, createGoal, recordBudgetSpend & edge cases', async () => {
  const app = await setupAllProviders();
  try {
    app.current.plan.createBudget({
      name: 'Groceries',
      recurrence: 'Monthly',
      periodLabel: 'Dec 2026',
      spent: 0,
      limit: 10000,
    });
    app.current.plan.createGoal({
      name: 'Emergency Fund',
      saved: 20000,
      target: 100000,
      whereSaving: 'Liquid Fund',
      targetDate: 'Dec 2027',
    });
    await app.flush();

    assert.equal(app.current.plan.budgets.length, 1);
    assert.equal(app.current.plan.goals.length, 1);

    app.current.plan.recordBudgetSpend('Groceries', 450.25);
    app.current.plan.recordBudgetSpend('Groceries', 100.1);
    app.current.plan.recordBudgetSpend('None', 500);
    app.current.plan.recordBudgetSpend('Groceries', -50);
    await app.flush();

    assert.equal(app.current.plan.budgets[0].spent, 550.35);
    assert.equal(getMockDbState().budgets[0].spent, 550.35);
  } finally {
    app.unmount();
  }
});
