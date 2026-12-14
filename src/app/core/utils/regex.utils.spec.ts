import {
  buildSegments,
  executeRegex,
  MAX_REGEX_MATCHES,
  MAX_REGEX_PATTERN,
  MAX_REGEX_TEXT,
  validateFlags,
} from './regex.utils';

describe('regex.utils', () => {
  it('finds all matches with the global flag', () => {
    const r = executeRegex('\\d+', 'g', 'a1 b22 c333');
    expect(r.ok && r.matches.map((m) => m.value)).toEqual(['1', '22', '333']);
    expect(r.ok && r.matches[1]).toMatchObject({ index: 4, end: 6 });
  });

  it('returns only the first match without the global flag', () => {
    const r = executeRegex('\\d+', '', 'a1 b22');
    expect(r.ok && r.matches).toHaveLength(1);
  });

  it('captures numbered and named groups', () => {
    const r = executeRegex('(?<user>\\w+)@(\\w+)\\.com', 'g', 'jane@example.com');
    expect(r.ok && r.matches[0].groups).toEqual(['jane', 'example']);
    expect(r.ok && r.matches[0].named).toEqual({ user: 'jane' });
  });

  it('supports flags i, m, s, u, y, d', () => {
    expect(executeRegex('abc', 'gi', 'ABC abc')).toMatchObject({ ok: true, matches: [{}, {}] });
    expect(executeRegex('^x', 'gm', 'x\nx')).toMatchObject({ ok: true, matches: [{}, {}] });
    expect(executeRegex('a.b', 's', 'a\nb')).toMatchObject({
      ok: true,
      matches: [{ value: 'a\nb' }],
    });
    expect(executeRegex('\\u{1F680}', 'u', '🚀')).toMatchObject({
      ok: true,
      matches: [{ value: '🚀' }],
    });
    expect(executeRegex('a', 'gy', 'aab')).toMatchObject({ ok: true, matches: [{}, {}] });
    expect(executeRegex('a', 'd', 'a').ok).toBe(true);
  });

  it('handles empty matches without looping forever', () => {
    const r = executeRegex('x*', 'g', 'abc');
    expect(r.ok && r.matches.length).toBe(4);
  });

  it('caps the number of matches', () => {
    const r = executeRegex('a', 'g', 'a'.repeat(MAX_REGEX_MATCHES + 50));
    expect(r.ok && r.matches.length).toBe(MAX_REGEX_MATCHES);
    expect(r.ok && r.truncated).toBe(true);
  });

  it('reports invalid patterns and flags', () => {
    expect(executeRegex('(', 'g', 'x')).toMatchObject({ ok: false, error: 'invalidPattern' });
    expect(executeRegex('[a-', '', 'x')).toMatchObject({ ok: false, error: 'invalidPattern' });
    expect(executeRegex('a', 'gg', 'x')).toEqual({ ok: false, error: 'invalidFlags' });
    expect(executeRegex('a', 'z', 'x')).toEqual({ ok: false, error: 'invalidFlags' });
    expect(validateFlags('gimsuyd')).toBe(true);
  });

  it('enforces input limits', () => {
    expect(executeRegex('a'.repeat(MAX_REGEX_PATTERN + 1), '', '')).toEqual({
      ok: false,
      error: 'patternTooLong',
    });
    expect(executeRegex('a', '', 'a'.repeat(MAX_REGEX_TEXT + 1))).toEqual({
      ok: false,
      error: 'textTooLong',
    });
  });

  it('builds plain/match segments that reconstruct the text', () => {
    const text = 'one 2 three 45';
    const r = executeRegex('\\d+', 'g', text);
    const segments = buildSegments(text, r.ok ? r.matches : []);
    expect(segments.map((s) => s.text).join('')).toBe(text);
    expect(segments.filter((s) => s.match).map((s) => s.text)).toEqual(['2', '45']);
  });

  it('keeps markup in segments as plain text (rendered safely)', () => {
    const text = '<img src=x onerror=alert(1)>';
    const r = executeRegex('<img', 'g', text);
    const segments = buildSegments(text, r.ok ? r.matches : []);
    expect(segments[0]).toEqual({ text: '<img', match: true, matchIndex: 0 });
  });
});
