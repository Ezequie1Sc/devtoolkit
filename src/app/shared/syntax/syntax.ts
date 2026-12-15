/**
 * Tiny, dependency-free tokenizers used for VS Code–style highlighting.
 * They never alter the text: concatenating every token's `t` returns the original input,
 * and tokens are rendered with text interpolation (no innerHTML), so highlighting is XSS-safe.
 */
export type TokenKind =
  | 'key'
  | 'string'
  | 'number'
  | 'bool'
  | 'null'
  | 'punct'
  | 'escape'
  | 'invalid'
  | 'group'
  | 'quant'
  | 'op'
  | 'anchor'
  | 'class'
  | 'jwt-header'
  | 'jwt-payload'
  | 'jwt-signature'
  | 'plain';

export interface Token {
  t: string;
  k: TokenKind;
}

export type Language = 'json' | 'jwt' | 'plain';

const JSON_RE =
  /("(?:[^"\\\n]|\\.)*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false)\b|\b(null)\b|([{}[\],:])|(\s+)|([^\s{}[\],:"]+|"[^\n]*)/g;

/** Splits a JSON string token into string / escape parts. */
function stringTokens(s: string, kind: 'key' | 'string', out: Token[]): void {
  const re = /\\(?:u[0-9a-fA-F]{4}|.)/g;
  let last = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m.index > last) out.push({ t: s.slice(last, m.index), k: kind });
    out.push({ t: m[0], k: 'escape' });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last), k: kind });
}

export function tokenizeJson(src: string): Token[] {
  const out: Token[] = [];
  JSON_RE.lastIndex = 0;
  for (let m = JSON_RE.exec(src); m; m = JSON_RE.exec(src)) {
    if (m[1] !== undefined) {
      stringTokens(m[1], m[2] ? 'key' : 'string', out);
      if (m[2]) {
        const ws = m[2].slice(0, -1);
        if (ws) out.push({ t: ws, k: 'plain' });
        out.push({ t: ':', k: 'punct' });
      }
    } else if (m[3] !== undefined) out.push({ t: m[3], k: 'number' });
    else if (m[4] !== undefined) out.push({ t: m[4], k: 'bool' });
    else if (m[5] !== undefined) out.push({ t: m[5], k: 'null' });
    else if (m[6] !== undefined) out.push({ t: m[6], k: 'punct' });
    else if (m[7] !== undefined) out.push({ t: m[7], k: 'plain' });
    else out.push({ t: m[0], k: 'invalid' });
  }
  return out;
}

export function tokenizeJwt(src: string): Token[] {
  const kinds: TokenKind[] = ['jwt-header', 'jwt-payload', 'jwt-signature'];
  const out: Token[] = [];
  src.split('.').forEach((part, i) => {
    if (i) out.push({ t: '.', k: 'punct' });
    if (part) out.push({ t: part, k: kinds[i] ?? 'invalid' });
  });
  return out;
}

/** Highlights a regular-expression source (pattern only, without slashes or flags). */
export function tokenizeRegex(src: string): Token[] {
  const re =
    /(\\(?:[dDwWsSbBnrtfv0]|u\{?[0-9a-fA-F]+\}?|x[0-9a-fA-F]{2}|c[A-Za-z]|k<[^>]*>|\d+|.))|(\[(?:\\.|[^\]\\])*\]?)|(\((?:\?(?:[:=!]|<[=!]|<[^>]*>))?|\))|([*+?]\??|\{\d+(?:,\d*)?\}\??)|([|])|([\^$])|(\.)/g;
  const out: Token[] = [];
  let last = 0;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    if (m.index > last) out.push({ t: src.slice(last, m.index), k: 'plain' });
    const k: TokenKind = m[1]
      ? 'escape'
      : m[2]
        ? 'class'
        : m[3]
          ? 'group'
          : m[4]
            ? 'quant'
            : m[5]
              ? 'op'
              : m[6]
                ? 'anchor'
                : 'op';
    out.push({ t: m[0], k });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ t: src.slice(last), k: 'plain' });
  return out;
}

export function tokenize(src: string, lang: Language): Token[] {
  if (lang === 'json') return tokenizeJson(src);
  if (lang === 'jwt') return tokenizeJwt(src);
  return src ? [{ t: src, k: 'plain' }] : [];
}

/** Splits a token stream into lines (tokens spanning newlines are cut). */
export function toLines(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]];
  for (const tok of tokens) {
    const parts = tok.t.split('\n');
    parts.forEach((p, i) => {
      if (i) lines.push([]);
      if (p) lines[lines.length - 1].push({ t: p, k: tok.k });
    });
  }
  return lines;
}
