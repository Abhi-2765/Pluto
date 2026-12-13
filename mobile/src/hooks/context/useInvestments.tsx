import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  addHoldingTxDb,
  archiveHoldingDb,
  createHoldingDb,
  deleteHoldingTxDb,
  listHoldingsDb,
  updateHoldingMetaDb,
  updateHoldingTxDb,
} from '@/db';
import { type BalanceAdjustment, useAccounts } from '@/hooks/context/useAccounts';
import { useUser } from '@/hooks/context/useUser';
import { INVESTMENT_CATEGORY_EMOJI } from '@/theme/visuals';
import type {
  HoldingTransaction,
  HoldingTxType,
  InvestmentItem,
  SipStatus,
} from '@/types/finance';
import { getTodayLabel, parseDateLabelToKey } from '@/utils/ledger';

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
  createHolding: (
    input: HoldingCreateInput,
    accountId?: string,
    initialDateLabel?: string
  ) => void;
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

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function computeInvested(transactions: HoldingTransaction[]): number {
  const sum = transactions.reduce(
    (total, tx) => (tx.type === 'Sell' ? total - tx.amount : total + tx.amount),
    0
  );
  return Math.max(0, round2(sum));
}

export function InvestmentsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();
  const {
    accounts,
    upsertSyncedTransaction,
    removeSyncedTransaction,
  } = useAccounts();

  const [investments, setInvestments] = useState<InvestmentItem[]>([]);
  const investmentsRef = useRef(investments);
  investmentsRef.current = investments;

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setInvestments([]);
      return;
    }
    void listHoldingsDb(user.id).then((rows) => {
      if (mounted) setInvestments(rows);
    });
    return () => {
      mounted = false;
    };
  }, [user]);

  const syncHoldingTxToLedger = useCallback(
    (
      holding: Pick<InvestmentItem, 'id' | 'name' | 'category'>,
      tx: HoldingTransaction,
      adjustments?: BalanceAdjustment[]
    ) => {
      const meta = INVESTMENT_CATEGORY_EMOJI[holding.category];
      const isSell = tx.type === 'Sell';
      const acc = tx.accountId
        ? accounts.find((a) => a.id === tx.accountId)
        : undefined;
      const isLogOnly = !acc;
      const prefix = isSell
        ? 'Sold'
        : tx.type === 'SIP'
          ? `SIP · ${holding.category}`
          : holding.category;

      upsertSyncedTransaction(
        {
          id: `invtx-${tx.id}`,
          sourceRef: `inv:${holding.id}:${tx.id}`,
          title: holding.name,
          meta: acc ? `${prefix} · ${acc.name}` : `${prefix} · Log only`,
          note: tx.note,
          amount: isLogOnly ? tx.amount : isSell ? tx.amount : -tx.amount,
          tone: isLogOnly ? 'investment' : isSell ? 'income' : 'investment',
          showSign: isLogOnly ? false : isSell,
          emoji: isSell ? '💹' : meta.emoji,
          categoryId: meta.categoryId,
          categoryName: holding.category,
          categoryColor: meta.color,
          badge: tx.type === 'SIP' ? 'SIP' : isSell ? 'Sold' : holding.category,
          kind: isLogOnly ? 'investment' : isSell ? 'income' : 'investment',
          dateKey: parseDateLabelToKey(tx.dateLabel),
          accountId: acc?.id,
        },
        adjustments
      );
    },
    [accounts, upsertSyncedTransaction]
  );

  const createHolding = useCallback(
    (input: HoldingCreateInput, accountId?: string, initialDateLabel?: string) => {
      if (!user) return;
      const amount = Math.max(0, round2(input.invested));
      const initialTx =
        amount > 0
          ? {
              dateLabel: initialDateLabel ?? getTodayLabel(),
              type: (input.isSip ? 'SIP' : 'Buy') as HoldingTxType,
              amount,
              accountId,
              note: input.isSip
                ? `${input.sipFrequency ?? 'Monthly'} SIP`
                : undefined,
            }
          : undefined;

      void createHoldingDb(
        user.id,
        { ...input, invested: amount },
        initialTx
      ).then((created) => {
        setInvestments((prev) => [created, ...prev]);
        if (created.transactions[0]) {
          syncHoldingTxToLedger(
            created,
            created.transactions[0],
            accountId ? [{ accountId, delta: -amount }] : undefined
          );
        }
      });
    },
    [syncHoldingTxToLedger, user]
  );

  const updateHolding = useCallback(
    (id: string, input: HoldingCreateInput) => {
      const target = investments.find((item) => item.id === id);
      setInvestments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...input } : item))
      );
      if (user && /^\d+$/.test(id)) {
        void updateHoldingMetaDb(user.id, Number(id), input);
      }
      if (target) {
        const updatedHolding = { ...target, ...input };
        for (const tx of target.transactions) {
          syncHoldingTxToLedger(updatedHolding, tx);
        }
      }
    },
    [investments, syncHoldingTxToLedger, user]
  );

  const deleteHolding = useCallback(
    (id: string) => {
      const target = investments.find((item) => item.id === id);
      setInvestments((prev) => prev.filter((item) => item.id !== id));
      if (user && /^\d+$/.test(id)) {
        void archiveHoldingDb(user.id, Number(id));
      }
      if (target) {
        for (const tx of target.transactions) {
          const adjustments: BalanceAdjustment[] = [];
          if (tx.accountId) {
            const prevSigned = tx.type === 'Sell' ? tx.amount : -tx.amount;
            adjustments.push({ accountId: tx.accountId, delta: -prevSigned });
          }
          removeSyncedTransaction(`inv:${id}:${tx.id}`, adjustments);
        }
      }
    },
    [investments, removeSyncedTransaction, user]
  );

  const setSipStatus = useCallback(
    (id: string, status: SipStatus) => {
      setInvestments((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, sipStatus: status } : item
        )
      );
      if (user && /^\d+$/.test(id)) {
        void updateHoldingMetaDb(user.id, Number(id), { sipStatus: status });
      }
    },
    [user]
  );

  const updateSip = useCallback(
    (id: string, input: SipEditInput) => {
      const nextPatch = {
        isSip: true,
        sipAmount: Math.max(0, round2(input.sipAmount)),
        sipFrequency: input.sipFrequency,
        nextSipLabel: input.nextSipLabel?.trim() || 'Next cycle',
        sipStatus: input.sipStatus ?? ('Active' as SipStatus),
      };
      setInvestments((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                ...nextPatch,
                sipStatus: input.sipStatus ?? item.sipStatus ?? 'Active',
              }
            : item
        )
      );
      if (user && /^\d+$/.test(id)) {
        void updateHoldingMetaDb(user.id, Number(id), nextPatch);
      }
    },
    [user]
  );

  const deleteSip = useCallback(
    (id: string) => {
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
      if (user && /^\d+$/.test(id)) {
        void updateHoldingMetaDb(user.id, Number(id), {
          isSip: false,
          sipAmount: null,
          sipStatus: null,
          sipFrequency: null,
          nextSipLabel: null,
        });
      }
    },
    [user]
  );

  const addHoldingTransaction = useCallback(
    (holdingId: string, input: HoldingTxInput) => {
      const target = investmentsRef.current.find((i) => i.id === holdingId);
      if (!target) return;

      const absAmount = Math.max(0, round2(input.amount));
      if (!absAmount) return;

      const txData = {
        dateLabel: input.dateLabel,
        type: input.type,
        amount: absAmount,
        accountId: input.accountId,
        note: input.note?.trim() || undefined,
      };
      const delta = input.type === 'Sell' ? absAmount : -absAmount;

      if (/^\d+$/.test(holdingId)) {
        const nextInvested = computeInvested([
          { id: 'tmp', ...txData },
          ...target.transactions,
        ]);
        void addHoldingTxDb(Number(holdingId), txData, nextInvested).then(
          (created) => {
            const latestTarget =
              investmentsRef.current.find((i) => i.id === holdingId) ?? target;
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
            syncHoldingTxToLedger(
              latestTarget,
              created,
              input.accountId
                ? [{ accountId: input.accountId, delta }]
                : undefined
            );
          }
        );
      }
    },
    [syncHoldingTxToLedger]
  );

  const updateHoldingTransaction = useCallback(
    (holdingId: string, txId: string, input: HoldingTxInput) => {
      const holding = investments.find((i) => i.id === holdingId);
      const prevTx = holding?.transactions.find((t) => t.id === txId);
      if (!holding || !prevTx) return;

      const absAmount = Math.max(0, round2(input.amount));
      if (!absAmount) return;

      const adjustments: BalanceAdjustment[] = [];
      if (prevTx.accountId) {
        const prevSigned =
          prevTx.type === 'Sell' ? prevTx.amount : -prevTx.amount;
        adjustments.push({ accountId: prevTx.accountId, delta: -prevSigned });
      }
      if (input.accountId) {
        const nextSigned = input.type === 'Sell' ? absAmount : -absAmount;
        adjustments.push({ accountId: input.accountId, delta: nextSigned });
      }

      const updatedTx: HoldingTransaction = {
        ...prevTx,
        dateLabel: input.dateLabel,
        type: input.type,
        amount: absAmount,
        accountId: input.accountId,
        note: input.note?.trim() || undefined,
      };

      const nextTxs = holding.transactions.map((tx) =>
        tx.id === txId ? updatedTx : tx
      );
      const nextInvested = computeInvested(nextTxs);

      setInvestments((prev) =>
        prev.map((item) =>
          item.id === holdingId
            ? { ...item, transactions: nextTxs, invested: nextInvested }
            : item
        )
      );

      if (/^\d+$/.test(holdingId) && /^\d+$/.test(txId)) {
        void updateHoldingTxDb(
          Number(holdingId),
          Number(txId),
          updatedTx,
          nextInvested
        );
      }

      syncHoldingTxToLedger(holding, updatedTx, adjustments);
    },
    [investments, syncHoldingTxToLedger]
  );

  const deleteHoldingTransaction = useCallback(
    (holdingId: string, txId: string) => {
      const holding = investments.find((i) => i.id === holdingId);
      const prevTx = holding?.transactions.find((t) => t.id === txId);
      if (!holding || !prevTx) return;

      const adjustments: BalanceAdjustment[] = [];
      if (prevTx.accountId) {
        const prevSigned =
          prevTx.type === 'Sell' ? prevTx.amount : -prevTx.amount;
        adjustments.push({ accountId: prevTx.accountId, delta: -prevSigned });
      }

      const nextTxs = holding.transactions.filter((tx) => tx.id !== txId);
      const nextInvested = computeInvested(nextTxs);

      setInvestments((prev) =>
        prev.map((item) =>
          item.id === holdingId
            ? { ...item, transactions: nextTxs, invested: nextInvested }
            : item
        )
      );

      if (/^\d+$/.test(holdingId) && /^\d+$/.test(txId)) {
        void deleteHoldingTxDb(Number(holdingId), Number(txId), nextInvested);
      }

      removeSyncedTransaction(`inv:${holdingId}:${txId}`, adjustments);
    },
    [investments, removeSyncedTransaction]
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
