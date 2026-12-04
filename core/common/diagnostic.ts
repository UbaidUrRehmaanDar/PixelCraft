import type { Span } from './span.ts';

/** Phase identifiers shared by the compiler, UI and artifacts. */
export const PHASES = [
  'lexical',
  'syntax',
  'semantic',
  'type',
  'icg',
  'optimization',
  'target',
  'assembly',
  'jsgen',
  'runtime',
  'grammar',
  'io',
] as const;

export type Phase = (typeof PHASES)[number];

export type Severity = 'error' | 'warning' | 'info';

export interface RelatedDiagnostic {
  span: Span;
  message: string;
}

/** One stable diagnostic record. `code` is a primary registry code. */
export interface Diagnostic {
  id: string;
  code: string;
  phase: Phase;
  severity: Severity;
  message: string;
  span?: Span;
  related?: RelatedDiagnostic[];
  hint?: string;
  artifactId?: string;
}

export interface DiagnosticInput {
  code: string;
  phase: Phase;
  severity?: Severity;
  message: string;
  span?: Span;
  related?: RelatedDiagnostic[];
  hint?: string;
  artifactId?: string;
}

let diagnosticCounter = 0;

export function resetDiagnosticIds(): void {
  diagnosticCounter = 0;
}

export function makeDiagnostic(input: DiagnosticInput): Diagnostic {
  diagnosticCounter += 1;
  return {
    id: `d-${diagnosticCounter}`,
    code: input.code,
    phase: input.phase,
    severity: input.severity ?? 'error',
    message: input.message,
    ...(input.span ? { span: input.span } : {}),
    ...(input.related ? { related: input.related } : {}),
    ...(input.hint ? { hint: input.hint } : {}),
    ...(input.artifactId ? { artifactId: input.artifactId } : {}),
  };
}

/**
 * Bounded diagnostic collection. A cap is real evidence: the UI shows the
 * truncation banner, and no downstream phase runs while an error is present.
 */
export class DiagnosticBag {
  readonly #items: Diagnostic[] = [];
  readonly cap: number;
  truncated = false;

  constructor(cap = 20) {
    this.cap = Math.max(1, cap);
  }

  add(input: DiagnosticInput): Diagnostic | null {
    if (this.#items.length >= this.cap) {
      this.truncated = true;
      return null;
    }
    const diagnostic = makeDiagnostic(input);
    this.#items.push(diagnostic);
    return diagnostic;
  }

  get items(): readonly Diagnostic[] {
    return this.#items;
  }

  get errors(): readonly Diagnostic[] {
    return this.#items.filter((d) => d.severity === 'error');
  }

  get hasErrors(): boolean {
    return this.#items.some((d) => d.severity === 'error');
  }

  get isEmpty(): boolean {
    return this.#items.length === 0;
  }

  clear(): void {
    this.#items.length = 0;
    this.truncated = false;
  }
}

/** Legacy `CompileError` adapter retained for old tests only. */
export interface CompileError {
  phase: Phase;
  line: number;
  col: number;
  message: string;
  hint?: string;
}

export function toCompileError(diagnostic: Diagnostic): CompileError {
  return {
    phase: diagnostic.phase,
    line: diagnostic.span?.line ?? 1,
    col: diagnostic.span?.col ?? 1,
    message: diagnostic.message,
    ...(diagnostic.hint ? { hint: diagnostic.hint } : {}),
  };
}

export function isBlocking(diagnostics: readonly Diagnostic[]): boolean {
  return diagnostics.some((d) => d.severity === 'error');
}
