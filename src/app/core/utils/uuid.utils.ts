export const UUID_MIN = 1;
export const UUID_MAX = 500;

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function clampUuidCount(count: number): number {
  if (!Number.isFinite(count)) return UUID_MIN;
  return Math.min(UUID_MAX, Math.max(UUID_MIN, Math.trunc(count)));
}

/** Generates cryptographically secure UUID v4 values using crypto.randomUUID(). */
export function generateUuids(
  count: number,
  cryptoImpl: Pick<Crypto, 'randomUUID'> = crypto,
): string[] {
  const total = clampUuidCount(count);
  return Array.from({ length: total }, () => cryptoImpl.randomUUID());
}

export function isUuidV4(value: string): boolean {
  return UUID_V4.test(value);
}
