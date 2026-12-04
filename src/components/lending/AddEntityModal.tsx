import React, { useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';

import {
  parseRuledAmount,
  RuledDropdownRow,
  RuledErrorText,
  RuledInputRow,
  RuledSheet,
  SheetSaveButton,
} from '@/components/ui/RuledForm';

const ENTITY_TYPES = ['Friend', 'Group'] as const;
type EntityType = (typeof ENTITY_TYPES)[number];

interface AddEntityModalProps {
  visible: boolean;
  initialType: EntityType;
  onClose: () => void;
  onAddFriend: (name: string) => void;
  onAddGroup: (name: string, memberCount: number) => void;
}

export function AddEntityModal({
  visible,
  initialType,
  onClose,
  onAddFriend,
  onAddGroup,
}: AddEntityModalProps) {
  const [entityType, setEntityType] = useState<EntityType>(initialType);
  const [name, setName] = useState('');
  const [membersText, setMembersText] = useState('2');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!visible) return;
    setEntityType(initialType);
    setName('');
    setMembersText('2');
    setError('');
  }, [visible, initialType]);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(`Enter a ${entityType.toLowerCase()} name`);
      return;
    }

    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (entityType === 'Friend') {
      onAddFriend(trimmed);
    } else {
      const count = Math.max(2, parseRuledAmount(membersText) || 2);
      onAddGroup(trimmed, count);
    }
    onClose();
  };

  return (
    <RuledSheet
      visible={visible}
      title={entityType === 'Friend' ? 'New friend' : 'New group'}
      onClose={onClose}
    >
      <RuledDropdownRow
        label="Add"
        menuTitle="LEDGER TYPE"
        options={ENTITY_TYPES}
        value={entityType}
        onChange={(v) => {
          setEntityType(v as EntityType);
          if (error) setError('');
        }}
      />

      <RuledInputRow
        label="Name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          if (error) setError('');
        }}
        placeholder={entityType === 'Friend' ? 'Aarav' : 'Manali Trip'}
      />

      {entityType === 'Group' ? (
        <RuledInputRow
          label="Members"
          value={membersText}
          onChangeText={(text) =>
            setMembersText(text.replace(/[^0-9]/g, '').slice(0, 2))
          }
          keyboardType="numeric"
          maxLength={2}
          placeholder="4"
          tabular
        />
      ) : null}

      <RuledErrorText message={error} />

      <SheetSaveButton
        label={`Add ${entityType.toLowerCase()}`}
        onPress={handleSave}
      />
    </RuledSheet>
  );
}
