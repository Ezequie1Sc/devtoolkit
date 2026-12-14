import {
  decodeBase64,
  encodeBase64,
  encodeBase64Url,
  MAX_BASE64_INPUT,
  normalizeBase64,
} from './base64.utils';

describe('base64.utils', () => {
  it('encodes ASCII (RFC 4648 vectors)', () => {
    const vectors: [string, string][] = [
      ['', ''],
      ['f', 'Zg=='],
      ['fo', 'Zm8='],
      ['foo', 'Zm9v'],
      ['foobar', 'Zm9vYmFy'],
    ];
    for (const [plain, encoded] of vectors) {
      expect(encodeBase64(plain)).toEqual({ ok: true, value: encoded });
      expect(decodeBase64(encoded)).toEqual({ ok: true, value: plain });
    }
  });

  it('round-trips Unicode, accents and emojis', () => {
    const text = 'Añoranza, café, niño — 日本語 🚀👩‍💻';
    const encoded = encodeBase64(text);
    expect(encoded.ok).toBe(true);
    if (encoded.ok) expect(decodeBase64(encoded.value)).toEqual({ ok: true, value: text });
    expect(encodeBase64('é')).toEqual({ ok: true, value: 'w6k=' });
    expect(encodeBase64('🚀')).toEqual({ ok: true, value: '8J+agA==' });
  });

  it('decodes URL-safe input without padding and ignores whitespace', () => {
    expect(decodeBase64('8J-agA')).toEqual({ ok: true, value: '🚀' });
    expect(decodeBase64(' Zm9v\nYmFy ')).toEqual({ ok: true, value: 'foobar' });
  });

  it('rejects invalid Base64', () => {
    expect(decodeBase64('abc$')).toEqual({ ok: false, error: 'invalidBase64' });
    expect(decodeBase64('a')).toEqual({ ok: false, error: 'invalidBase64' });
    expect(decodeBase64('Zm=9v')).toEqual({ ok: false, error: 'invalidBase64' });
    expect(normalizeBase64('***')).toBeNull();
  });

  it('rejects bytes that are not valid UTF-8', () => {
    expect(decodeBase64('/w==')).toEqual({ ok: false, error: 'invalidUtf8' });
  });

  it('enforces the input limit', () => {
    expect(encodeBase64('a'.repeat(MAX_BASE64_INPUT + 1))).toEqual({
      ok: false,
      error: 'tooLarge',
    });
  });

  it('encodes Base64URL without padding', () => {
    expect(encodeBase64Url('🚀')).toBe('8J-agA');
    expect(encodeBase64Url('??>')).toBe('Pz8-');
  });
});
