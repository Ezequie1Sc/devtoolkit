export const MAX_REGEX_PATTERN = 1_000;
export const MAX_REGEX_TEXT = 100_000;
export const MAX_REGEX_MATCHES = 1_000;
export const SUPPORTED_FLAGS = ['g', 'i', 'm', 's', 'u', 'y', 'd'] as const;

export type RegexErrorCode =
  'patternTooLong' | 'textTooLong' | 'invalidFlags' | 'invalidPattern' | 'timeout';

export interface RegexMatch {
  index: number;
  end: number;
  value: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined>;
}

export interface RegexSuccess {
  ok: true;
  matches: RegexMatch[];
  truncated: boolean;
}

export interface RegexFailure {
  ok: false;
  error: RegexErrorCode;
  detail?: string;
}

export type RegexResult = RegexSuccess | RegexFailure;

export interface TextSegment {
  text: string;
  match: boolean;
  /** 0-based match index when `match` is true. */
  matchIndex?: number;
}

export function validateFlags(flags: string): boolean {
  const seen = new Set<string>();
  for (const flag of flags) {
    if (!(SUPPORTED_FLAGS as readonly string[]).includes(flag) || seen.has(flag)) return false;
    seen.add(flag);
  }
  return true;
}

/** Executes a regular expression with input limits. Safe to run inside a Web Worker. */
export function executeRegex(pattern: string, flags: string, text: string): RegexResult {
  if (pattern.length > MAX_REGEX_PATTERN) return { ok: false, error: 'patternTooLong' };
  if (text.length > MAX_REGEX_TEXT) return { ok: false, error: 'textTooLong' };
  if (!validateFlags(flags)) return { ok: false, error: 'invalidFlags' };

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (error) {
    return {
      ok: false,
      error: 'invalidPattern',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
  if (pattern === '') return { ok: true, matches: [], truncated: false };

  const toMatch = (m: RegExpExecArray): RegexMatch => ({
    index: m.index,
    end: m.index + m[0].length,
    value: m[0],
    groups: m.slice(1),
    named: m.groups ? { ...m.groups } : {},
  });

  if (!regex.global) {
    const m = regex.exec(text);
    return { ok: true, matches: m ? [toMatch(m)] : [], truncated: false };
  }

  const matches: RegexMatch[] = [];
  let truncated = false;
  regex.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (matches.length >= MAX_REGEX_MATCHES) {
      truncated = true;
      break;
    }
    matches.push(toMatch(m));
    if (m[0].length === 0) regex.lastIndex++; // avoid infinite loops on empty matches
    if (regex.sticky && m[0].length === 0) break;
  }
  return { ok: true, matches, truncated };
}

/** Splits the text into plain/match segments. Rendered via text interpolation (no innerHTML). */
export function buildSegments(text: string, matches: RegexMatch[]): TextSegment[] {
  const segments: TextSegment[] = [];
  let cursor = 0;
  matches.forEach((match, matchIndex) => {
    if (match.end === match.index || match.index < cursor) return;
    if (match.index > cursor)
      segments.push({ text: text.slice(cursor, match.index), match: false });
    segments.push({ text: text.slice(match.index, match.end), match: true, matchIndex });
    cursor = match.end;
  });
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments;
}
