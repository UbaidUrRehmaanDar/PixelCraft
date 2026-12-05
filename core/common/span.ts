/**
 * Source positions for PixelCraft.
 *
 * Offsets are UTF-16 code units, half-open [start, end). Lines and columns are
 * 1-based. CRLF is folded to one logical newline for line counting, while the
 * original offsets are preserved. A tab counts as one source character.
 */

export interface Span {
  start: number;
  end: number;
  line: number;
  col: number;
  endLine: number;
  endCol: number;
}

export interface Position {
  offset: number;
  line: number;
  col: number;
}

/**
 * Offsets at which each logical line starts. Handles \\n, \\r\\n and lone \\r;
 * for \\r\\n the returned next line starts after both code units.
 */
export function computeLineStarts(source: string): number[] {
  const starts = [0];
  for (let i = 0; i < source.length; i += 1) {
    const ch = source.charCodeAt(i);
    if (ch === 13) {
      if (source.charCodeAt(i + 1) === 10) {
        i += 1;
      }
      starts.push(i + 1);
    } else if (ch === 10) {
      starts.push(i + 1);
    }
  }
  return starts;
}

function normalizeOffset(source: string, offset: number): number {
  if (!Number.isFinite(offset)) return 0;
  return Math.max(0, Math.min(source.length, Math.trunc(offset)));
}

/**
 * One-entry cache of the line-start table. `positionAt` is called once per
 * token *and* once per scanner transition, so recomputing the table each time
 * made scanning quadratic in source length (2.5 kB took ~90 ms; the 256 kB
 * limit was effectively unreachable). The cache is single-slot on purpose: it
 * only ever holds the source currently being compiled, so nothing is retained
 * after a compile finishes.
 */
let cachedSource: string | null = null;
let cachedLineStarts: number[] | null = null;

function lineStartsFor(source: string): number[] {
  if (cachedLineStarts !== null && cachedSource === source) return cachedLineStarts;
  const starts = computeLineStarts(source);
  cachedSource = source;
  cachedLineStarts = starts;
  return starts;
}

/** Line/column (1-based) for a UTF-16 offset. */
export function positionAt(source: string, offset: number): Position {
  const clamped = normalizeOffset(source, offset);
  const starts = lineStartsFor(source);
  let low = 0;
  let high = starts.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (starts[mid] <= clamped) low = mid + 1;
    else high = mid - 1;
  }
  const lineIndex = Math.max(0, high);
  return {
    offset: clamped,
    line: lineIndex + 1,
    col: clamped - starts[lineIndex] + 1,
  };
}

/** Build a Span from a half-open offset range. */
export function spanFromOffsets(source: string, start: number, end: number): Span {
  const safeStart = normalizeOffset(source, start);
  const safeEnd = Math.max(safeStart, normalizeOffset(source, end));
  const from = positionAt(source, safeStart);
  const to = positionAt(source, safeEnd);
  return {
    start: safeStart,
    end: safeEnd,
    line: from.line,
    col: from.col,
    endLine: to.line,
    endCol: to.col,
  };
}

/** Span of a single position (zero width). */
export function pointSpan(source: string, offset: number): Span {
  return spanFromOffsets(source, offset, offset);
}

/** A synthetic span is explicit evidence, never a guessed source location. */
export function syntheticSpan(): Span {
  return { start: 0, end: 0, line: 1, col: 1, endLine: 1, endCol: 1 };
}

export function isZeroWidth(span: Span): boolean {
  return span.start === span.end;
}

/** Human-readable `line:col` used by diagnostics and the editor. */
export function formatSpan(span: Span): string {
  return `${span.line}:${span.col}`;
}

/** The source text covered by a span, clamped and safe. */
export function spanText(source: string, span: Span): string {
  return source.slice(
    normalizeOffset(source, span.start),
    normalizeOffset(source, span.end),
  );
}
