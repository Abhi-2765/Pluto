import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { formatINR, PlutoTheme } from '@/theme/tokens';

const SPLIT_ACCENT = '#C084FC';
const SPLIT_CTA_TEXT = PlutoTheme.colors.textOnGreen;

export interface SplitParticipant {
  id: string;
  name: string;
}

interface SplitEqualSharesSectionProps {
  people: SplitParticipant[];
  involvedIds: string[];
  sharesById: Record<string, number>;
  onTogglePerson: (personId: string) => void;
}

export function SplitEqualSharesSection({
  people,
  involvedIds,
  sharesById,
  onTogglePerson,
}: SplitEqualSharesSectionProps) {
  return (
    <View style={styles.splitPeopleSection}>
      <View style={styles.splitPeopleHeader}>
        <Text style={styles.sectionLabel}>SPLIT EQUALLY BETWEEN</Text>
        <Text style={styles.splitCountHint}>
          {involvedIds.length} of {people.length}
        </Text>
      </View>

      {people.map((person) => {
        const included = involvedIds.includes(person.id);
        const share = included ? sharesById[person.id] ?? 0 : 0;
        return (
          <Pressable
            key={person.id}
            onPress={() => onTogglePerson(person.id)}
            style={({ pressed }) => [
              styles.personRow,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.personLeft}>
              <View
                style={[
                  styles.checkbox,
                  included && {
                    backgroundColor: SPLIT_ACCENT,
                    borderColor: SPLIT_ACCENT,
                  },
                ]}
              >
                {included ? (
                  <Check size={13} color={SPLIT_CTA_TEXT} strokeWidth={2.8} />
                ) : null}
              </View>
              <Text
                style={[styles.rowTitle, !included && styles.rowTitleMuted]}
              >
                {person.name}
              </Text>
            </View>
            <Text
              style={[styles.shareAmount, !included && styles.rowTitleMuted]}
            >
              {included ? formatINR(share) : '—'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  splitPeopleSection: {
    paddingHorizontal: 20,
  },
  splitPeopleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    color: '#8E8E93',
    marginBottom: 10,
  },
  splitCountHint: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 10,
  },
  personRow: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#1F1F22',
  },
  personLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#3A3A40',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: PlutoTheme.typography.fontFamily.medium,
    fontSize: 15,
    color: '#F2F2F2',
  },
  rowTitleMuted: {
    color: '#6B6B70',
  },
  shareAmount: {
    fontFamily: PlutoTheme.typography.fontFamily.semiBold,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    color: '#F2F2F2',
  },
  pressed: {
    opacity: 0.72,
  },
});
