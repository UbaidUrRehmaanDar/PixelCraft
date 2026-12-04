import { describe, expect, it } from 'vitest';
import {
  computeLineStarts,
  formatSpan,
  positionAt,
  spanFromOffsets,
  spanText,
} from '../../core/common/span.ts';

describe('span and positions', () => {
  it('uses 1-based line and column and half-open offsets', () => {
    const source = 'let x : int = 10;\nprint(x);';
    const span = spanFromOffsets(source, 0, 3);
    expect(span).toEqual({
      start: 0,
      end: 3,
      line: 1,
      col: 1,
      endLine: 1,
      endCol: 4,
    });
    expect(spanText(source, span)).toBe('let');
    expect(formatSpan(span)).toBe('1:1');
  });

  it('finds positions across lines', () => {
    const source = 'a\nbb\nccc';
    expect(computeLineStarts(source)).toEqual([0, 2, 5]);
    expect(positionAt(source, 0)).toEqual({ offset: 0, line: 1, col: 1 });
    expect(positionAt(source, 2)).toEqual({ offset: 2, line: 2, col: 1 });
    expect(positionAt(source, 6)).toEqual({ offset: 6, line: 3, col: 2 });
  });

  it('counts CRLF as one logical newline while preserving offsets', () => {
    const source = 'a\r\nb\r\nc';
    expect(computeLineStarts(source)).toEqual([0, 3, 6]);
    expect(positionAt(source, 3)).toEqual({ offset: 3, line: 2, col: 1 });
    expect(positionAt(source, 6)).toEqual({ offset: 6, line: 3, col: 1 });
    expect(spanFromOffsets(source, 0, 1).endLine).toBe(1);
  });

  it('counts a tab as one source character for columns', () => {
    const source = '\tx';
    expect(positionAt(source, 1)).toEqual({ offset: 1, line: 1, col: 2 });
  });

  it('clamps out-of-range offsets instead of producing negative positions', () => {
    const source = 'abc';
    expect(spanFromOffsets(source, -5, 99)).toMatchObject({
      start: 0,
      end: 3,
      line: 1,
      col: 1,
      endLine: 1,
      endCol: 4,
    });
    expect(positionAt(source, Number.NaN).line).toBe(1);
  });

  it('handles an empty file and a trailing newline', () => {
    expect(positionAt('', 0)).toEqual({ offset: 0, line: 1, col: 1 });
    const source = 'x\n';
    expect(computeLineStarts(source)).toEqual([0, 2]);
    expect(positionAt(source, 2)).toEqual({ offset: 2, line: 2, col: 1 });
  });
});
