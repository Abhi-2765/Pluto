import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  archiveLoanDb,
  createLoanDb,
  listLoansDb,
  recordLoanPaymentDb,
  updateLoanDb,
} from '@/db';
import { useAccounts } from '@/hooks/context/useAccounts';
import { useUser } from '@/hooks/context/useUser';
import { SYSTEM_TX_META } from '@/theme/visuals';
import type { LoanItem } from '@/types/finance';
import { TODAY_DATE_KEY } from '@/utils/ledger';

export type LoanInput = Omit<LoanItem, 'id'>;

interface LoansContextValue {
  loans: LoanItem[];
  createLoan: (input: LoanInput) => void;
  updateLoan: (id: string, input: LoanInput) => void;
  deleteLoan: (id: string) => void;
  payInstallment: (payload: {
    loanId: string;
    amount: number;
    accountId?: string;
    dateKey?: string;
    note?: string;
  }) => void;
}

const LoansContext = createContext<LoansContextValue | null>(null);

export function LoansProvider({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const { recordExpenseTransaction } = useAccounts();
  const [loans, setLoans] = useState<LoanItem[]>([]);

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setLoans([]);
      return;
    }
    void listLoansDb(user.id).then((rows) => {
      if (mounted) setLoans(rows);
    });
    return () => {
      mounted = false;
    };
  }, [user]);

  const createLoan = useCallback(
    (input: LoanInput) => {
      if (
        !user ||
        !input.name.trim() ||
        !(input.emiAmount > 0) ||
        !(input.totalInstallments > 0) ||
        input.dueDay < 1 ||
        input.dueDay > 31 ||
        input.outstanding < 0
      ) {
        return;
      }
      void createLoanDb(user.id, input).then((created) => {
        setLoans((prev) => [created, ...prev]);
      });
    },
    [user]
  );

  const updateLoan = useCallback(
    (id: string, input: LoanInput) => {
      if (
        !input.name.trim() ||
        !(input.emiAmount > 0) ||
        !(input.totalInstallments > 0) ||
        input.dueDay < 1 ||
        input.dueDay > 31 ||
        input.outstanding < 0
      ) {
        return;
      }
      setLoans((prev) =>
        prev.map((item) => (item.id === id ? { id, ...input } : item))
      );
      if (user && /^\d+$/.test(id)) {
        void updateLoanDb(user.id, Number(id), input);
      }
    },
    [user]
  );

  const deleteLoan = useCallback(
    (id: string) => {
      setLoans((prev) => prev.filter((item) => item.id !== id));
      if (user && /^\d+$/.test(id)) {
        void archiveLoanDb(user.id, Number(id));
      }
    },
    [user]
  );

  const payInstallment = useCallback(
    ({
      loanId,
      amount,
      accountId,
      dateKey,
      note,
    }: {
      loanId: string;
      amount: number;
      accountId?: string;
      dateKey?: string;
      note?: string;
    }) => {
      const target = loans.find((l) => l.id === loanId);
      const absAmount = Math.round(amount * 100) / 100;
      if (!target || !Number.isFinite(absAmount) || absAmount <= 0) return;

      setLoans((prev) =>
        prev.map((loan) => {
          if (loan.id !== loanId) return loan;
          return {
            ...loan,
            outstanding: Math.max(
              0,
              Math.round((loan.outstanding - absAmount) * 100) / 100
            ),
            paidInstallments: Math.min(
              loan.totalInstallments,
              loan.paidInstallments + 1
            ),
            isCurrentPeriodPaid: true,
          };
        })
      );

      const paidDate = dateKey ?? TODAY_DATE_KEY;
      const recordEmiLedger = (sourceRef: string) => {
        recordExpenseTransaction({
          title: target.name,
          amount: absAmount,
          accountId,
          badge: 'EMI',
          emoji: SYSTEM_TX_META.emi.emoji,
          categoryId: 'lnd-repayment',
          categoryName: 'Loan EMI',
          categoryColor: SYSTEM_TX_META.emi.color,
          kind: 'expense',
          metaPrefix: 'Loan EMI',
          dateKey: paidDate,
          note,
          sourceRef,
        });
      };

      if (user && /^\d+$/.test(loanId)) {
        const numericAcc =
          accountId && /^\d+$/.test(accountId) ? Number(accountId) : undefined;
        void recordLoanPaymentDb(
          user.id,
          Number(loanId),
          absAmount,
          paidDate,
          numericAcc,
          note
        ).then((paymentId) => {
          recordEmiLedger(`loan_emi:${paymentId}`);
        });
      } else {
        recordEmiLedger(`loan_emi:${loanId}:${Date.now()}`);
      }
    },
    [loans, recordExpenseTransaction, user]
  );

  return (
    <LoansContext.Provider
      value={{
        loans,
        createLoan,
        updateLoan,
        deleteLoan,
        payInstallment,
      }}
    >
      {children}
    </LoansContext.Provider>
  );
}

export function useLoans(): LoansContextValue {
  const ctx = useContext(LoansContext);
  if (!ctx) {
    throw new Error('useLoans must be used within LoansProvider');
  }
  return ctx;
}
