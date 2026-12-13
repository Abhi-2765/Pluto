import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  adjustCardOutstandingDb,
  archiveCreditCardDb,
  createCreditCardDb,
  listCreditCardsDb,
  updateCreditCardDb,
} from '@/db';
import { useAccounts } from '@/hooks/context/useAccounts';
import { useUser } from '@/hooks/context/useUser';
import { SYSTEM_TX_META } from '@/theme/visuals';
import type { CardNetwork, CreditCardItem } from '@/types/finance';
import { TODAY_DATE_KEY } from '@/utils/ledger';

export interface CreditCardInput {
  name: string;
  network: CardNetwork;
  outstanding: number;
  limit: number;
  dueDay: number;
  billingDay: number;
}

export interface PayCardBillInput {
  cardId: string;
  amount: number;
  accountId?: string;
  dateKey?: string;
}

interface CreditCardsContextValue {
  cards: CreditCardItem[];
  createCard: (input: CreditCardInput) => void;
  updateCard: (id: string, input: CreditCardInput) => void;
  deleteCard: (id: string) => void;
  addCardSpend: (cardId: string | undefined, amount: number) => void;
  payCardBill: (input: PayCardBillInput) => void;
}

const CreditCardsContext = createContext<CreditCardsContextValue | null>(null);

export function CreditCardsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useUser();
  const { accounts, adjustAccountBalanceOnly, upsertSyncedTransaction } =
    useAccounts();
  const [cards, setCards] = useState<CreditCardItem[]>([]);

  useEffect(() => {
    let mounted = true;
    if (!user) {
      setCards([]);
      return;
    }
    void listCreditCardsDb(user.id).then((dbCards) => {
      if (mounted) setCards(dbCards);
    });
    return () => {
      mounted = false;
    };
  }, [user]);

  const createCard = useCallback(
    (input: CreditCardInput) => {
      if (
        !user ||
        !input.name.trim() ||
        !(input.limit > 0) ||
        input.billingDay < 1 ||
        input.billingDay > 31 ||
        input.dueDay < 1 ||
        input.dueDay > 31 ||
        input.outstanding < 0
      ) {
        return;
      }
      void createCreditCardDb(user.id, input).then((created) => {
        setCards((prev) => [created, ...prev]);
      });
    },
    [user]
  );

  const updateCard = useCallback(
    (id: string, input: CreditCardInput) => {
      if (
        !input.name.trim() ||
        !(input.limit > 0) ||
        input.billingDay < 1 ||
        input.billingDay > 31 ||
        input.dueDay < 1 ||
        input.dueDay > 31 ||
        input.outstanding < 0
      ) {
        return;
      }
      setCards((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...input } : item))
      );
      if (user && /^\d+$/.test(id)) {
        void updateCreditCardDb(user.id, Number(id), input);
      }
    },
    [user]
  );

  const deleteCard = useCallback(
    (id: string) => {
      setCards((prev) => prev.filter((item) => item.id !== id));
      if (user && /^\d+$/.test(id)) {
        void archiveCreditCardDb(user.id, Number(id));
      }
    },
    [user]
  );

  const addCardSpend = useCallback(
    (cardId: string | undefined, amount: number) => {
      const absAmount = Math.max(0, Math.round(amount * 100) / 100);
      if (!absAmount || cards.length === 0) return;
      const targetId = cardId ?? cards[0].id;
      setCards((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                outstanding: Math.round((item.outstanding + absAmount) * 100) / 100,
              }
            : item
        )
      );
      if (user && /^\d+$/.test(targetId)) {
        void adjustCardOutstandingDb(user.id, Number(targetId), absAmount);
      }
    },
    [cards, user]
  );

  const payCardBill = useCallback(
    ({ cardId, amount, accountId, dateKey }: PayCardBillInput) => {
      const targetCard = cards.find((c) => c.id === cardId);
      const absAmount = Math.max(0, Math.round(amount * 100) / 100);
      if (!targetCard || !absAmount) return;

      setCards((prev) =>
        prev.map((item) =>
          item.id === cardId
            ? {
                ...item,
                outstanding: Math.max(
                  0,
                  Math.round((item.outstanding - absAmount) * 100) / 100
                ),
              }
            : item
        )
      );
      if (user && /^\d+$/.test(cardId)) {
        void adjustCardOutstandingDb(user.id, Number(cardId), -absAmount);
      }

      const matchedAcc = accountId
        ? accounts.find((a) => a.id === accountId)
        : undefined;
      if (matchedAcc) {
        adjustAccountBalanceOnly(matchedAcc.id, -absAmount);
      }

      upsertSyncedTransaction(
        {
          id: `ccpay-${Date.now()}`,
          title: `${targetCard.name} Bill`,
          meta: matchedAcc
            ? `Card Payment · ${matchedAcc.name}`
            : 'Card Payment',
          amount: absAmount,
          tone: 'transfer',
          emoji: SYSTEM_TX_META.cardPay.emoji,
          categoryId: 'trf-card-pay',
          categoryName: 'Card Payment',
          categoryColor: SYSTEM_TX_META.cardPay.color,
          badge: 'Card Bill',
          kind: 'transfer',
          dateKey: dateKey ?? TODAY_DATE_KEY,
          accountId: matchedAcc?.id,
        },
        undefined,
        {
          creditCardId: /^\d+$/.test(cardId) ? Number(cardId) : undefined,
        }
      );
    },
    [cards, accounts, adjustAccountBalanceOnly, upsertSyncedTransaction, user]
  );

  return (
    <CreditCardsContext.Provider
      value={{
        cards,
        createCard,
        updateCard,
        deleteCard,
        addCardSpend,
        payCardBill,
      }}
    >
      {children}
    </CreditCardsContext.Provider>
  );
}

export function useCreditCards(): CreditCardsContextValue {
  const ctx = useContext(CreditCardsContext);
  if (!ctx) {
    throw new Error('useCreditCards must be used within CreditCardsProvider');
  }
  return ctx;
}
