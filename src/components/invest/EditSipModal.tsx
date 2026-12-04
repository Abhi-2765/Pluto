import React, { useEffect, useMemo, useState } from 'react';
import * as Haptics from 'expo-haptics';

import {
  HeroAmountInput,
  parseRuledAmount,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';
import type { SipEditInput } from '@/hooks/useInvestments';
import type { InvestmentItem, SipStatus } from '@/types/finance';

const SIP_FREQUENCIES = ['Weekly', 'Monthly', 'Quarterly', 'Yearly'] as const;
const SIP_STATUSES: readonly SipStatus[] = ['Active', 'Skipped'];

interface EditSipModalProps {
  visible: boolean;
  holding: InvestmentItem | null;
  onClose: () => void;
  onSave: (holdingId: string, input: SipEditInput) => void;
}

export function EditSipModal({
  visible,
  holding,
  onClose,
  onSave,
}: EditSipModalProps) {
  const [sipAmountText, setSipAmountText] = useState('');
  const [sipFrequency, setSipFrequency] =
    useState<(typeof SIP_FREQUENCIES)[number]>('Monthly');
  const [sipStatus, setSipStatus] = useState<SipStatus>('Active');
  const [nextSipLabel, setNextSipLabel] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible || !holding) return;
    setSipAmountText(
      holding.sipAmount ? holding.sipAmount.toLocaleString('en-IN') : ''
    );
    setSipFrequency(holding.sipFrequency ?? 'Monthly');
    setSipStatus(holding.sipStatus ?? 'Active');
    setNextSipLabel(holding.nextSipLabel ?? 'Next cycle');
    setError('');
  }, [visible, holding]);

  const parsedAmount = useMemo(
    () => parseRuledAmount(sipAmountText),
    [sipAmountText]
  );

  const handleSave = () => {
    if (!holding) return;
    if (parsedAmount <= 0) {
      setError('Enter a valid SIP amount');
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSave(holding.id, {
      sipAmount: parsedAmount,
      sipFrequency,
      sipStatus,
      nextSipLabel: nextSipLabel.trim() || 'Next cycle',
    });
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={holding?.isSip ? `Edit SIP · ${holding.name}` : 'Setup SIP'}
      onClose={onClose}
    >
      <HeroAmountInput
        value={sipAmountText}
        onChangeText={(v) => {
          setSipAmountText(v);
          if (error) setError('');
        }}
      />

      <RuledDropdownRow
        label="Frequency"
        menuTitle="SIP FREQUENCY"
        options={SIP_FREQUENCIES}
        value={sipFrequency}
        onChange={(v) =>
          setSipFrequency(v as (typeof SIP_FREQUENCIES)[number])
        }
      />

      <RuledDropdownRow
        label="Status"
        menuTitle="SIP STATUS"
        options={SIP_STATUSES}
        value={sipStatus}
        onChange={(v) => setSipStatus(v as SipStatus)}
      />

      <RuledInputRow
        label="Next due"
        value={nextSipLabel}
        onChangeText={setNextSipLabel}
        placeholder="Due 10 Dec"
      />

      <RuledErrorText message={error} />

      <SheetSaveButton label="Save SIP" onPress={handleSave} />
    </RuledSheet>
  );
}
