import {
  formatJson,
  MAX_JSON_INPUT,
  minifyJson,
  offsetToLineColumn,
  validateJson,
} from './json.utils';

describe('json.utils', () => {
  it('formats with 2 and 4 spaces', () => {
    expect(formatJson('{"a":1,"b":[1,2]}', 2)).toEqual({
      ok: true,
      value: '{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}',
    });
    const four = formatJson('{"a":1}', 4);
    expect(four.ok && four.value).toBe('{\n    "a": 1\n}');
  });

  it('minifies JSON', () => {
    expect(minifyJson('{\n  "a" : 1 ,\n "b": "x y"\n}')).toEqual({
      ok: true,
      value: '{"a":1,"b":"x y"}',
    });
  });

  it('preserves unicode content', () => {
    const r = formatJson('{"emoji":"🚀","name":"José"}');
    expect(r.ok && r.value).toContain('🚀');
  });

  it('accepts primitives and nested values', () => {
    expect(validateJson('null')).toEqual({ valid: true });
    expect(validateJson('[[[]]]')).toEqual({ valid: true });
  });

  it('reports empty input', () => {
    expect(validateJson('   ')).toEqual({ valid: false, error: { code: 'empty' } });
  });

  it('reports syntax errors with location', () => {
    const r = validateJson('{\n  "a": 1,\n}');
    expect(r.valid).toBe(false);
    if (!r.valid) {
      expect(r.error.code).toBe('syntax');
      expect(r.error.detail).toBeTruthy();
      expect(r.error.line).toBeGreaterThanOrEqual(2);
    }
  });

  it('rejects trailing garbage and single quotes', () => {
    expect(validateJson("{'a':1}").valid).toBe(false);
    expect(validateJson('{"a":1} x').valid).toBe(false);
  });

  it('enforces the input limit', () => {
    const r = formatJson(' '.repeat(MAX_JSON_INPUT) + '1');
    expect(r).toEqual({ ok: false, error: { code: 'tooLarge' } });
  });

  it('converts offsets to line/column', () => {
    expect(offsetToLineColumn('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
    expect(offsetToLineColumn('abc', 0)).toEqual({ line: 1, column: 1 });
  });
});
