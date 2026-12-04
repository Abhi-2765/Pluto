import { getRandomBytes } from 'expo-crypto';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PUBLIC_ID_REGEX = /^[A-Z][A-Z0-9]{8}$/;

/**
 * Generates a 9-character obfuscated public ID:
 * - Starts with an uppercase letter [A-Z]
 * - Followed by 8 uppercase alphanumeric characters [A-Z0-9]
 * Uses CSPRNG bytes from expo-crypto (~7.3 × 10^13 combinations).
 */
export function generatePublicId(): string {
  const bytes = getRandomBytes(9);
  let out = LETTERS[bytes[0] % LETTERS.length];
  for (let i = 1; i < 9; i++) {
    out += ALPHANUM[bytes[i] % ALPHANUM.length];
  }
  return out;
}

export function isValidPublicId(value: string): boolean {
  return PUBLIC_ID_REGEX.test(value);
}
