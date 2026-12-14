import { decodeBase64 } from './base64.utils';

export const MAX_JWT_INPUT = 100_000;

export type JwtErrorCode = 'empty' | 'tooLarge' | 'structure' | 'header' | 'payload';

export type JwtTimeStatus = 'valid' | 'expired' | 'notYetValid' | 'noExpiry';

export interface JwtClaimTime {
  claim: 'iat' | 'exp' | 'nbf';
  seconds: number;
  date: Date;
}

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  times: JwtClaimTime[];
  status: JwtTimeStatus;
}

export type JwtResult = { ok: true; value: DecodedJwt } | { ok: false; error: JwtErrorCode };

const BASE64URL_SEGMENT = /^[A-Za-z0-9_-]*$/;

function decodeSegment(segment: string): Record<string, unknown> | null {
  if (!segment || !BASE64URL_SEGMENT.test(segment)) return null;
  const decoded = decodeBase64(segment);
  if (!decoded.ok) return null;
  try {
    const value: unknown = JSON.parse(decoded.value);
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Decodes a JWS compact token. IMPORTANT: this does NOT verify the signature.
 * @param nowSeconds current Unix time in seconds (injectable for tests).
 */
export function decodeJwt(token: string, nowSeconds = Math.floor(Date.now() / 1000)): JwtResult {
  const trimmed = token.trim().replace(/^Bearer\s+/i, '');
  if (!trimmed) return { ok: false, error: 'empty' };
  if (trimmed.length > MAX_JWT_INPUT) return { ok: false, error: 'tooLarge' };

  const parts = trimmed.split('.');
  if (parts.length !== 3 || !BASE64URL_SEGMENT.test(parts[2]))
    return { ok: false, error: 'structure' };

  const header = decodeSegment(parts[0]);
  if (!header) return { ok: false, error: 'header' };
  const payload = decodeSegment(parts[1]);
  if (!payload) return { ok: false, error: 'payload' };

  const times: JwtClaimTime[] = [];
  for (const claim of ['iat', 'nbf', 'exp'] as const) {
    const raw = payload[claim];
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      times.push({ claim, seconds: raw, date: new Date(raw * 1000) });
    }
  }

  return {
    ok: true,
    value: {
      header,
      payload,
      signature: parts[2],
      times,
      status: jwtTimeStatus(payload, nowSeconds),
    },
  };
}

export function jwtTimeStatus(payload: Record<string, unknown>, nowSeconds: number): JwtTimeStatus {
  const { exp, nbf } = payload;
  if (typeof nbf === 'number' && nowSeconds < nbf) return 'notYetValid';
  if (typeof exp === 'number') return nowSeconds >= exp ? 'expired' : 'valid';
  return 'noExpiry';
}
