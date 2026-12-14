import { encodeBase64Url } from './base64.utils';
import { decodeJwt, jwtTimeStatus } from './jwt.utils';

const NOW = 1_800_000_000;
const make = (payload: object, header: object = { alg: 'HS256', typ: 'JWT' }) =>
  `${encodeBase64Url(JSON.stringify(header))}.${encodeBase64Url(JSON.stringify(payload))}.c2lnbmF0dXJl`;

describe('jwt.utils', () => {
  it('decodes header, payload and time claims', () => {
    const r = decodeJwt(
      make({ sub: 'user_1', name: 'José 🚀', iat: NOW - 10, exp: NOW + 60 }),
      NOW,
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.header).toEqual({ alg: 'HS256', typ: 'JWT' });
    expect(r.value.payload['name']).toBe('José 🚀');
    expect(r.value.status).toBe('valid');
    expect(r.value.times.map((t) => t.claim)).toEqual(['iat', 'exp']);
    expect(r.value.times[1].date.getTime()).toBe((NOW + 60) * 1000);
    expect(r.value.signature).toBe('c2lnbmF0dXJl');
  });

  it('decodes the well-known jwt.io sample', () => {
    const token =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    const r = decodeJwt(token, NOW);
    expect(r.ok && r.value.payload).toEqual({
      sub: '1234567890',
      name: 'John Doe',
      iat: 1516239022,
    });
    expect(r.ok && r.value.status).toBe('noExpiry');
  });

  it('detects expired and not-yet-valid tokens', () => {
    expect(decodeJwt(make({ exp: NOW - 1 }), NOW)).toMatchObject({
      ok: true,
      value: { status: 'expired' },
    });
    expect(decodeJwt(make({ exp: NOW }), NOW)).toMatchObject({
      ok: true,
      value: { status: 'expired' },
    });
    expect(decodeJwt(make({ nbf: NOW + 100, exp: NOW + 200 }), NOW)).toMatchObject({
      ok: true,
      value: { status: 'notYetValid' },
    });
    expect(jwtTimeStatus({}, NOW)).toBe('noExpiry');
  });

  it('accepts a Bearer prefix and surrounding whitespace', () => {
    expect(decodeJwt(`  Bearer ${make({ a: 1 })}\n`, NOW).ok).toBe(true);
  });

  it('rejects malformed tokens', () => {
    expect(decodeJwt('', NOW)).toEqual({ ok: false, error: 'empty' });
    expect(decodeJwt('abc', NOW)).toEqual({ ok: false, error: 'structure' });
    expect(decodeJwt('a.b.c.d', NOW)).toEqual({ ok: false, error: 'structure' });
    expect(decodeJwt('a.b.c$', NOW)).toEqual({ ok: false, error: 'structure' });
    expect(decodeJwt(`!!!.${encodeBase64Url('{}')}.x`, NOW)).toEqual({
      ok: false,
      error: 'header',
    });
    expect(decodeJwt(`${encodeBase64Url('{}')}.${encodeBase64Url('not json')}.x`, NOW)).toEqual({
      ok: false,
      error: 'payload',
    });
    expect(decodeJwt(`${encodeBase64Url('[1]')}.${encodeBase64Url('{}')}.x`, NOW)).toEqual({
      ok: false,
      error: 'header',
    });
    expect(decodeJwt('a'.repeat(100_001), NOW)).toEqual({ ok: false, error: 'tooLarge' });
  });

  it('ignores non-numeric time claims', () => {
    const r = decodeJwt(make({ exp: 'tomorrow' }), NOW);
    expect(r.ok && r.value.times).toEqual([]);
    expect(r.ok && r.value.status).toBe('noExpiry');
  });
});
