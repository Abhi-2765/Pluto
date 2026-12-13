import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountForm } from '@/components/add/AccountForm';
import type { AddEntryType } from '@/components/add/AddFormPrimitives';
import { CreditCardForm } from '@/components/add/CreditCardForm';
import { InvestmentForm } from '@/components/add/InvestmentForm';
import { LoanForm } from '@/components/add/LoanForm';
import { PlanForm } from '@/components/add/PlanForm';
import { TransactionForm, type TxKind } from '@/components/add/TransactionForm';
import { PlutoTheme } from '@/theme/tokens';
import type { HoldingTxType } from '@/types/finance';

function resolveTitle(type: AddEntryType, mode?: string): string {
  switch (type) {
    case 'transaction':
      return mode === 'Income'
        ? 'Add income'
        : mode === 'Transfer'
          ? 'Add transfer'
          : 'Add expense';
    case 'investment':
      return mode === 'SIP'
        ? 'Start SIP'
        : mode === 'Sell'
          ? 'Sell investment'
          : 'Add investment';
    case 'credit-card':
      return mode === 'pay-bill' ? 'Pay card bill' : 'Add credit card';
    case 'account':
      return 'Add bank account';
    case 'loan':
      return mode === 'pay-emi' ? 'Pay EMI' : 'Add loan';
    case 'plan':
      return mode === 'goal' ? 'Create goal' : 'Create budget';
  }
}

export function AddScreen({
  initialType,
  initialMode,
}: {
  initialType: AddEntryType;
  initialMode?: string;
}) {
  const headerTitle = resolveTitle(initialType, initialMode);

  const handleClose = () => {
    void Haptics.selectionAsync();
    router.back();
  };

  const handleSuccess = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const renderForm = () => {
    switch (initialType) {
      case 'investment': {
        const invMode: HoldingTxType =
          initialMode === 'SIP' || initialMode === 'Sell' ? initialMode : 'Buy';
        return <InvestmentForm initialMode={invMode} onSuccess={handleSuccess} />;
      }
      case 'credit-card':
        return (
          <CreditCardForm
            initialMode={initialMode === 'pay-bill' ? 'pay-bill' : 'add-card'}
            onSuccess={handleSuccess}
          />
        );
      case 'account':
        return <AccountForm onSuccess={handleSuccess} />;
      case 'loan':
        return (
          <LoanForm
            initialMode={initialMode === 'pay-emi' ? 'pay-emi' : 'new-loan'}
            onSuccess={handleSuccess}
          />
        );
      case 'plan':
        return (
          <PlanForm
            initialMode={initialMode === 'goal' ? 'goal' : 'budget'}
            onSuccess={handleSuccess}
          />
        );
      case 'transaction':
      default: {
        const txMode: TxKind =
          initialMode === 'Income' || initialMode === 'Transfer'
            ? initialMode
            : 'Expense';
        return <TransactionForm initialMode={txMode} onSuccess={handleSuccess} />;
      }
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {headerTitle}
        </Text>
        <Pressable
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close add screen"
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        >
          <X size={24} color="#F2F2F2" strokeWidth={1.65} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.formHost}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {renderForm()}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: '#F2F2F2',
  },
  closeBtn: {
    width: 48,
    height: 48,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formHost: {
    flex: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
