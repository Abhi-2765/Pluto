import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Landmark,
  Layers,
  Lock,
  Pencil,
  Zap,
} from 'lucide-react-native';

import { AmountText } from '@/components/finance/AmountText';
import { CategoryIcon } from '@/components/finance/CategoryIcon';
import { GlossDarkBox } from '@/components/ui/GlossyPrimitives';
import { PlutoTheme } from '@/theme/tokens';
import { SYSTEM_TX_META } from '@/theme/visuals';
import type { ActivityTransaction, CategoryItem } from '@/types/finance';

interface TransactionDetailBodyProps {
  tx: ActivityTransaction;
  matchedCategory?: CategoryItem;
  accentColor: string;
  amountColor: string;
  isTransfer: boolean;
  transferFrom: string;
  transferTo: string;
  dateDisplay: string;
  accountLabel?: string;
  methodLabel?: string;
  managedLocation: string | null;
}

function FormRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.formRow}>
      <View style={styles.formRowLeft}>
        {icon}
        <Text style={styles.formRowLabel}>{label}</Text>
      </View>
      <Text style={styles.formRowValue} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

export function TransactionDetailBody({
  tx,
  matchedCategory,
  accentColor,
  amountColor,
  isTransfer,
  transferFrom,
  transferTo,
  dateDisplay,
  accountLabel,
  methodLabel,
  managedLocation,
}: TransactionDetailBodyProps) {
  return (
    <>
      <View style={styles.amountRow}>
        <GlossDarkBox borderRadius={20} style={styles.catSquare}>
          <CategoryIcon
            categoryId={matchedCategory?.id ?? tx.categoryId}
            name={matchedCategory?.icon}
            emoji={tx.emoji ?? SYSTEM_TX_META.expense.emoji}
            size={34}
            color={accentColor}
          />
        </GlossDarkBox>

        <View style={styles.amountWrap}>
          <AmountText
            amount={tx.amount}
            showSign={tx.showSign}
            style={[styles.amountText, { color: amountColor }]}
          />
          <Text style={styles.titleSub} numberOfLines={1}>
            {isTransfer ? `${transferFrom} → ${transferTo}` : tx.title}
          </Text>
        </View>
      </View>

      <View style={styles.rowsWrap}>
        {tx.categoryName ? (
          <FormRow
            icon={<Layers size={18} color="#8A8A8F" strokeWidth={1.75} />}
            label="Category"
            value={tx.categoryName}
          />
        ) : null}

        <FormRow
          icon={<Calendar size={18} color="#8A8A8F" strokeWidth={1.75} />}
          label="Date"
          value={dateDisplay}
        />

        {isTransfer ? (
          <>
            <FormRow
              icon={<Landmark size={18} color="#8A8A8F" strokeWidth={1.75} />}
              label="From"
              value={transferFrom}
            />
            <FormRow
              icon={<Landmark size={18} color="#8A8A8F" strokeWidth={1.75} />}
              label="To"
              value={transferTo}
            />
          </>
        ) : accountLabel ? (
          <FormRow
            icon={<Landmark size={18} color="#8A8A8F" strokeWidth={1.75} />}
            label="Account"
            value={accountLabel}
          />
        ) : null}

        {methodLabel ? (
          <FormRow
            icon={<Zap size={18} color="#8A8A8F" strokeWidth={1.75} />}
            label="Method"
            value={methodLabel}
          />
        ) : null}

        {tx.note ? (
          <FormRow
            icon={<Pencil size={18} color="#8A8A8F" strokeWidth={1.75} />}
            label="Note"
            value={tx.note}
          />
        ) : null}
      </View>

      {managedLocation ? (
        <View style={styles.managedBanner}>
          <Lock size={15} color="#8E8E93" strokeWidth={1.8} />
          <Text style={styles.managedText}>
            Managed in {managedLocation} — edit or delete there.
          </Text>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  amountRow: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 24,
  },
  catSquare: {
    width: 76,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountWrap: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 4,
  },
  amountText: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  titleSub: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'right',
  },
  rowsWrap: {
    borderTopWidth: 1,
    borderTopColor: '#1F1F22',
  },
  formRow: {
    minHeight: 56,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  formRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  formRowLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 15,
    color: '#8A8A8F',
  },
  formRowValue: {
    flex: 1,
    textAlign: 'right',
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  managedBanner: {
    marginHorizontal: 20,
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#141416',
    borderWidth: 1,
    borderColor: '#232327',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  managedText: {
    flex: 1,
    fontFamily: PlutoTheme.typography.fontFamily.regular,
    fontSize: 13,
    color: '#8E8E93',
  },
});
