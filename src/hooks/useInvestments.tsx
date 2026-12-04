import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';

import { MOCK_INVESTMENTS } from '@/data/mockInvest';
import { useAccounts } from '@/hooks/useAccounts';
import type {
  HoldingTransaction,
  HoldingTxType,
  InvestmentCategory,
  InvestmentItem,
  SipStatus,
} from '@/types/finance';

export type HoldingCreateInput = Omit<InvestmentItem, 'id' | 'transactions'>;

export interface SipEditInput {
  sipAmount: number;
  sipFrequency: 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';
  nextSipLabel?: string;
  sipStatus?: SipStatus;
}

export interface HoldingTxInput {
  dateLabel: string;
  type: HoldingTxType;
  amount: number;
  accountId?: string;
  note?: string;
}

interface InvestmentsContextValue {
  investments: InvestmentItem[];
  createHolding: (input: HoldingCreateInput, accountId?: string) => void;
  updateHolding: (id: string, input: HoldingCreateInput) => void;
  deleteHolding: (id: string) => void;
  setSipStatus: (id: string, status: SipStatus) => void;
  updateSip: (id: string, input: SipEditInput) => void;
  deleteSip: (id: string) => void;
  addHoldingTransaction: (holdingId: string, input: HoldingTxInput) => void;
  updateHoldingTransaction: (
    holdingId: string,
    txId: string,
    input: HoldingTxInput
  ) => void;
  deleteHoldingTransaction: (holdingId: string, txId: string) => void;
}

const InvestmentsContext = createContext<InvestmentsContextValue | null>(null);

function computeInvested(transactions: HoldingTransaction[]): number {
  const sum = transactions.reduce(
    (total, tx) => (tx.type === 'Sell' ? total - tx.amount : total + tx.amount),
    0
  );
  return Math.max(0, Math.round(sum));
}

function getTodayLabel(): string {
  return '04 Dec 2026';
}

export function InvestmentsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const {
    recordExpenseTransaction,
    recordIncomeTransaction,
    adjustAccountBalanceOnly,
  } = useAccounts();

  const [investments, setInvestments] =
    useState<InvestmentItem[]>(MOCK_INVESTMENTS);

  const createHolding = useCallback(
    (input: HoldingCreateInput, accountId?: string) => {
      const initialTx: HoldingTransaction = {
        id: `ht-${Date.now()}`,
        dateLabel: getTodayLabel(),
        type: input.isSip ? 'SIP' : 'Buy',
        amount: Math.max(0, Math.round(input.invested)),
        accountId,
        note: input.isSip ? `${input.sipFrequency ?? 'Monthly'} SIP` : undefined,
      };

      const created: InvestmentItem = {
        id: `inv-${Date.now()}`,
        ...input,
        invested: initialTx.amount,
        transactions: initialTx.amount > 0 ? [initialTx] : [],
      };

      setInvestments((prev) => [created, ...prev]);

      if (accountId && initialTx.amount > 0) {
        recordExpenseTransaction({
          title: input.name,
          amount: initialTx.amount,
          accountId,
          badge: input.category,
          tone: 'investment',
          metaPrefix: 'Invest',
        });
      }
    },
    [recordExpenseTransaction]
  );

  const updateHolding = useCallback(
    (id: string, input: HoldingCreateInput) => {
      setInvestments((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          return {
            ...item,
            ...input,
          };
        })
      );
    },
    []
  );

  const deleteHolding = useCallback((id: string) => {
    setInvestments((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const setSipStatus = useCallback((id: string, status: SipStatus) => {
    setInvestments((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, sipStatus: status } : item
      )
    );
  }, []);

  const updateSip = useCallback((id: string, input: SipEditInput) => {
    setInvestments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              isSip: true,
              sipAmount: Math.max(0, Math.round(input.sipAmount)),
              sipFrequency: input.sipFrequency,
              nextSipLabel: input.nextSipLabel?.trim() || 'Next cycle',
              sipStatus: input.sipStatus ?? item.sipStatus ?? 'Active',
            }
          : item
      )
    );
  }, []);

  const deleteSip = useCallback((id: string) => {
    setInvestments((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              isSip: false,
              sipAmount: undefined,
              sipStatus: undefined,
              sipFrequency: undefined,
              nextSipLabel: undefined,
            }
          : item
      )
    );
  }, []);

  const addHoldingTransaction = useCallback(
    (holdingId: string, input: HoldingTxInput) => {
      const target = investments.find((i) => i.id === holdingId);
      if (!target) return;

      const absAmount = Math.max(0, Math.round(input.amount));
      if (!absAmount) return;

      const created: HoldingTransaction = {
        id: `ht-${Date.now()}`,
        dateLabel: input.dateLabel,
        type: input.type,
        amount: absAmount,
        accountId: input.accountId,
        note: input.note?.trim() || undefined,
      };

      setInvestments((prev) =>
        prev.map((item) => {
          if (item.id !== holdingId) return item;
          const nextTxs = [created, ...item.transactions];
          return {
            ...item,
            transactions: nextTxs,
            invested: computeInvested(nextTxs),
          };
        })
      );

      if (input.type === 'Sell' && input.accountId) {
        recordIncomeTransaction({
          title: target.name,
          amount: absAmount,
          accountId: input.accountId,
          badge: 'Sold',
          metaPrefix: 'Sold',
        });
      } else if (input.type !== 'Sell' && input.accountId) {
        recordExpenseTransaction({
          title: target.name,
          amount: absAmount,
          accountId: input.accountId,
          badge: target.category,
          tone: 'investment',
          metaPrefix: input.type === 'SIP' ? 'SIP' : 'Invest',
        });
      }
    },
    [investments, recordExpenseTransaction, recordIncomeTransaction]
  );

  const updateHoldingTransaction = useCallback(
    (holdingId: string, txId: string, input: HoldingTxInput) => {
      const holding = investments.find((i) => i.id === holdingId);
      const prevTx = holding?.transactions.find((t) => t.id === txId);
      if (!holding || !prevTx) return;

      const absAmount = Math.max(0, Math.round(input.amount));
      if (!absAmount) return;

      // Reconcile bank account balance delta if account-linked
      if (prevTx.accountId) {
        const prevSigned =
          prevTx.type === 'Sell' ? prevTx.amount : -prevTx.amount;
        adjustAccountBalanceOnly(prevTx.accountId, -prevSigned);
      }
      if (input.accountId) {
        const nextSigned = input.type === 'Sell' ? absAmount : -absAmount;
        adjustAccountBalanceOnly(input.accountId, nextSigned);
      }

      setInvestments((prev) =>
        prev.map((item) => {
          if (item.id !== holdingId) return item;
          const nextTxs = item.transactions.map((tx) =>
            tx.id === txId
              ? {
                  ...tx,
                  dateLabel: input.dateLabel,
                  type: input.type,
                  amount: absAmount,
                  accountId: input.accountId,
                  note: input.note?.trim() || undefined,
                }
              : tx
          );
          return {
            ...item,
            transactions: nextTxs,
            invested: computeInvested(nextTxs),
          };
        })
      );
    },
    [investments, adjustAccountBalanceOnly]
  );

  const deleteHoldingTransaction = useCallback(
    (holdingId: string, txId: string) => {
      const holding = investments.find((i) => i.id === holdingId);
      const prevTx = holding?.transactions.find((t) => t.id === txId);
      if (!holding || !prevTx) return;

      if (prevTx.accountId) {
        const prevSigned =
          prevTx.type === 'Sell' ? prevTx.amount : -prevTx.amount;
        adjustAccountBalanceOnly(prevTx.accountId, -prevSigned);
      }

      setInvestments((prev) =>
        prev.map((item) => {
          if (item.id !== holdingId) return item;
          const nextTxs = item.transactions.filter((tx) => tx.id !== txId);
          return {
            ...item,
            transactions: nextTxs,
            invested: computeInvested(nextTxs),
          };
        })
      );
    },
    [investments, adjustAccountBalanceOnly]
  );

  return (
    <InvestmentsContext.Provider
      value={{
        investments,
        createHolding,
        updateHolding,
        deleteHolding,
        setSipStatus,
        updateSip,
        deleteSip,
        addHoldingTransaction,
        updateHoldingTransaction,
        deleteHoldingTransaction,
      }}
    >
      {children}
    </InvestmentsContext.Provider>
  );
}

export function useInvestments(): InvestmentsContextValue {
  const ctx = useContext(InvestmentsContext);
  if (!ctx) {
    throw new Error('useInvestments must be used within InvestmentsProvider');
  }
  return ctx;
}
