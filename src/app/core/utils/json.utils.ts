/** Maximum number of characters accepted by the JSON tool (~2 MB of text). */
export const MAX_JSON_INPUT = 2_000_000;

export type JsonIndent = 2 | 4;

export type JsonErrorCode = 'empty' | 'tooLarge' | 'syntax';

export interface JsonError {
  code: JsonErrorCode;
  /** Raw engine message (English). Shown as technical detail only. */
  detail?: string;
  line?: number;
  column?: number;
}

export type JsonResult = { ok: true; value: string } | { ok: false; error: JsonError };

function guard(input: string): JsonError | null {
  if (input.trim().length === 0) return { code: 'empty' };
  if (input.length > MAX_JSON_INPUT) return { code: 'tooLarge' };
  return null;
}

/** Converts a character offset into a 1-based line/column pair. */
export function offsetToLineColumn(text: string, offset: number): { line: number; column: number } {
  const safe = Math.max(0, Math.min(offset, text.length));
  const before = text.slice(0, safe);
  const lines = before.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

/** Extracts a line/column from the different SyntaxError formats used by JS engines. */
export function describeJsonSyntaxError(input: string, error: unknown): JsonError {
  const detail = error instanceof Error ? error.message : String(error);
  const lineCol = /line (\d+) column (\d+)/i.exec(detail);
  if (lineCol) {
    return { code: 'syntax', detail, line: Number(lineCol[1]), column: Number(lineCol[2]) };
  }
  const position = /position (\d+)/i.exec(detail);
  if (position) {
    return { code: 'syntax', detail, ...offsetToLineColumn(input, Number(position[1])) };
  }
  return { code: 'syntax', detail };
}

function parse(input: string): { ok: true; value: unknown } | { ok: false; error: JsonError } {
  const guardError = guard(input);
  if (guardError) return { ok: false, error: guardError };
  try {
    return { ok: true, value: JSON.parse(input) as unknown };
  } catch (error) {
    return { ok: false, error: describeJsonSyntaxError(input, error) };
  }
}

export function formatJson(input: string, indent: JsonIndent = 2): JsonResult {
  const parsed = parse(input);
  return parsed.ok ? { ok: true, value: JSON.stringify(parsed.value, null, indent) } : parsed;
}

export function minifyJson(input: string): JsonResult {
  const parsed = parse(input);
  return parsed.ok ? { ok: true, value: JSON.stringify(parsed.value) } : parsed;
}

export function validateJson(input: string): { valid: true } | { valid: false; error: JsonError } {
  const parsed = parse(input);
  return parsed.ok ? { valid: true } : { valid: false, error: parsed.error };
}
