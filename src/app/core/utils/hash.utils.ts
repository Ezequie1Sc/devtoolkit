export const HASH_ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512'] as const;
export type HashAlgorithm = (typeof HASH_ALGORITHMS)[number];

/** Maximum characters accepted by the hash tool. */
export const MAX_HASH_INPUT = 5_000_000;

export function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Hashes a UTF-8 string with the Web Crypto API and returns lowercase hex. */
export async function hashText(text: string, algorithm: HashAlgorithm): Promise<string> {
  if (text.length > MAX_HASH_INPUT) throw new RangeError('Input too large');
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));
  return bufferToHex(digest);
}

export async function hashAll(text: string): Promise<Record<HashAlgorithm, string>> {
  const values = await Promise.all(HASH_ALGORITHMS.map((a) => hashText(text, a)));
  return {
    'SHA-256': values[0],
    'SHA-384': values[1],
    'SHA-512': values[2],
  };
}
