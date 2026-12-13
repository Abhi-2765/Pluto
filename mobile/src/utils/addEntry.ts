export type AddEntryType =
  | 'transaction'
  | 'investment'
  | 'credit-card'
  | 'account'
  | 'loan'
  | 'plan';

export function parseAddEntryType(raw?: string): AddEntryType {
  switch (raw) {
    case 'investment':
    case 'credit-card':
    case 'account':
    case 'loan':
    case 'plan':
    case 'transaction':
      return raw;
    default:
      return 'transaction';
  }
}
