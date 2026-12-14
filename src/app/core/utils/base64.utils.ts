/** Maximum characters accepted by the Base64 tool. */
export const MAX_BASE64_INPUT = 5_000_000;

export type Base64ErrorCode = 'tooLarge' | 'invalidBase64' | 'invalidUtf8';

export type Base64Result = { ok: true; value: string } | { ok: false; error: Base64ErrorCode };

const CHUNK = 0x8000;

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Normalises standard or URL-safe Base64 (with or without padding) into
 * padded standard Base64. Returns null when the input is not valid Base64.
 */
export function normalizeBase64(input: string): string | null {
  let value = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value)) return null;
  const unpadded = value.replace(/=+$/, '');
  if (unpadded.length % 4 === 1) return null;
  value = unpadded + '='.repeat((4 - (unpadded.length % 4)) % 4);
  return value;
}

/** Encodes any Unicode string (accents, emojis…) as UTF-8 Base64. */
export function encodeBase64(text: string): Base64Result {
  if (text.length > MAX_BASE64_INPUT) return { ok: false, error: 'tooLarge' };
  return { ok: true, value: bytesToBase64(new TextEncoder().encode(text)) };
}

/** Decodes standard or URL-safe Base64 into a UTF-8 string. */
export function decodeBase64(input: string): Base64Result {
  if (input.length > MAX_BASE64_INPUT) return { ok: false, error: 'tooLarge' };
  const normalized = normalizeBase64(input);
  if (normalized === null) return { ok: false, error: 'invalidBase64' };
  let bytes: Uint8Array;
  try {
    bytes = base64ToBytes(normalized);
  } catch {
    return { ok: false, error: 'invalidBase64' };
  }
  try {
    return { ok: true, value: new TextDecoder('utf-8', { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, error: 'invalidUtf8' };
  }
}

/** Encodes a UTF-8 string as unpadded Base64URL (RFC 4648 §5). */
export function encodeBase64Url(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
