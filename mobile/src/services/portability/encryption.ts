import * as Crypto from 'expo-crypto';

import type { PlutoBackupPayload } from '@/types/sync';

const BACKUP_FORMAT = 'PLUTO_ENC_V1';

/** Converts a Uint8Array to a base64 string without Node Buffer. */
function bytesToBase64(bytes: Uint8Array): string {
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 0x8000) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
  }
  return btoa(chunks.join(''));
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Derives a 32-byte keystream block for counter `blockIndex` via SHA-256. */
async function deriveKeyBlock(
  passphrase: string,
  saltHex: string,
  blockIndex: number
): Promise<Uint8Array> {
  const digestHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${passphrase}:${saltHex}:${blockIndex}`
  );
  return hexToBytes(digestHex);
}

/** Applies a SHA-256 CTR keystream over `input` bytes. */
async function applyKeystream(
  input: Uint8Array,
  passphrase: string,
  saltHex: string
): Promise<Uint8Array> {
  const output = new Uint8Array(input.length);
  const blockCount = Math.ceil(input.length / 32);

  for (let b = 0; b < blockCount; b++) {
    const keyBlock = await deriveKeyBlock(passphrase, saltHex, b);
    const start = b * 32;
    const end = Math.min(start + 32, input.length);
    for (let i = start; i < end; i++) {
      output[i] = input[i] ^ keyBlock[i - start];
    }
  }
  return output;
}

/** Encrypts a backup snapshot with a user passphrase and integrity tag. */
export async function encryptBackupPayload(
  payload: PlutoBackupPayload,
  passphrase: string
): Promise<string> {
  if (passphrase.trim().length < 4) {
    throw new Error('Passphrase must be at least 4 characters');
  }

  const saltBytes = Crypto.getRandomBytes(16);
  const saltHex = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const json = JSON.stringify(payload);
  const plainBytes = new TextEncoder().encode(json);
  const cipherBytes = await applyKeystream(plainBytes, passphrase, saltHex);
  const cipherB64 = bytesToBase64(cipherBytes);

  const mac = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${passphrase}:${saltHex}:${cipherB64}`
  );

  return JSON.stringify({
    format: BACKUP_FORMAT,
    salt: saltHex,
    mac,
    data: cipherB64,
  });
}

/** Decrypts and validates a passphrase-encrypted Pluto backup string. */
export async function decryptBackupPayload(
  rawText: string,
  passphrase: string
): Promise<PlutoBackupPayload> {
  let envelope: { format?: string; salt?: string; mac?: string; data?: string };
  try {
    envelope = JSON.parse(rawText.trim());
  } catch {
    throw new Error('Invalid backup format');
  }

  if (
    envelope.format !== BACKUP_FORMAT ||
    !envelope.salt ||
    !envelope.mac ||
    !envelope.data
  ) {
    throw new Error('Unsupported or corrupted backup file');
  }

  const expectedMac = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${passphrase}:${envelope.salt}:${envelope.data}`
  );

  if (expectedMac !== envelope.mac) {
    throw new Error('Incorrect passphrase or tampered backup');
  }

  const cipherBytes = base64ToBytes(envelope.data);
  const plainBytes = await applyKeystream(cipherBytes, passphrase, envelope.salt);
  const json = new TextDecoder().decode(plainBytes);
  const parsed = JSON.parse(json) as PlutoBackupPayload;

  if (parsed.version !== 1 || !parsed.tables) {
    throw new Error('Invalid backup payload version');
  }

  return parsed;
}
