import React from 'react';

import { FilterDropdown } from '@/components/ui/FilterDropdown';
import type { LedgerFilterOption } from '@/types/finance';

const FILTER_OPTIONS: LedgerFilterOption[] = [
  'All',
  'Expenses',
  'Income',
  'Investments',
  'Transfers',
  'Lent & Borrowed',
];

interface LedgerFilterProps {
  value: LedgerFilterOption;
  onChange: (option: LedgerFilterOption) => void;
}

export function LedgerFilter({ value, onChange }: LedgerFilterProps) {
  return (
    <FilterDropdown
      label="LEDGER"
      menuTitle="FILTER LEDGER"
      options={FILTER_OPTIONS}
      value={value}
      onChange={onChange}
    />
  );
}
