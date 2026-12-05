import type { Span } from '../common/span.ts';
import type { SemanticType } from './types.ts';

export type SymbolKind = 'variable' | 'constant' | 'parameter' | 'function' | 'catch';
export type StorageClass = 'global' | 'local' | 'parameter' | 'function' | 'catch';

export interface SymbolInfo {
  id: string;
  name: string;
  kind: SymbolKind;
  type: SemanticType;
  scopeId: string;
  depth: number;
  declSpan: Span;
  mutable: boolean;
  uses: Span[];
  storageClass: StorageClass;
  paramTypes?: SemanticType[];
  returnType?: SemanticType;
}

export type ScopeKind = 'global' | 'function' | 'block' | 'loop' | 'render' | 'catch' | 'case';

export interface ScopeInfo {
  id: string;
  parentId: string | null;
  depth: number;
  kind: ScopeKind;
  symbols: string[];
  span: Span;
  closed: boolean;
}

export interface SymbolTableSnapshot {
  scopes: ScopeInfo[];
  symbols: SymbolInfo[];
}

export interface DeclareInput {
  /** AST node that owns this declaration, used for the binding map. */
  nodeId?: string;
  name: string;
  kind: SymbolKind;
  type: SemanticType;
  declSpan: Span;
  mutable: boolean;
  storageClass: StorageClass;
  paramTypes?: SemanticType[];
  returnType?: SemanticType;
}

let scopeCounter = 0;

export function resetScopeCounter(): void {
  scopeCounter = 0;
}

/**
 * Scope stack with parent links and a retained, closed-scope history. Every
 * declaration and reference receives a stable symbol ID; names are never used
 * as identity in later phases.
 */
export class SymbolTable {
  readonly #scopes: ScopeInfo[] = [];
  readonly #symbols = new Map<string, SymbolInfo>();
  readonly #byName = new Map<string, string[]>();
  readonly #stack: ScopeInfo[] = [];
  readonly #newId: () => string;

  constructor(newSymbolId: () => string) {
    this.#newId = newSymbolId;
  }

  get current(): ScopeInfo {
    const scope = this.#stack[this.#stack.length - 1];
    if (!scope) throw new Error('No active scope');
    return scope;
  }

  get currentId(): string {
    return this.current.id;
  }

  get depth(): number {
    return this.current.depth;
  }

  get scopes(): readonly ScopeInfo[] {
    return this.#scopes;
  }

  get symbols(): readonly SymbolInfo[] {
    return [...this.#symbols.values()];
  }

  symbol(id: string): SymbolInfo | undefined {
    return this.#symbols.get(id);
  }

  scope(id: string): ScopeInfo | undefined {
    return this.#scopes.find((scope) => scope.id === id);
  }

  enterScope(kind: ScopeKind, span: Span): ScopeInfo {
    scopeCounter += 1;
    const parent = this.#stack[this.#stack.length - 1] ?? null;
    const scope: ScopeInfo = {
      id: `scope:${scopeCounter}`,
      parentId: parent?.id ?? null,
      depth: parent ? parent.depth + 1 : 0,
      kind,
      symbols: [],
      span,
      closed: false,
    };
    this.#scopes.push(scope);
    this.#stack.push(scope);
    return scope;
  }

  exitScope(): ScopeInfo {
    const scope = this.#stack.pop();
    if (!scope) throw new Error('Cannot exit the global scope');
    scope.closed = true;
    return scope;
  }

  declare(input: DeclareInput): SymbolInfo {
    const scope = this.current;
    const symbol: SymbolInfo = {
      id: this.#newId(),
      name: input.name,
      kind: input.kind,
      type: input.type,
      scopeId: scope.id,
      depth: scope.depth,
      declSpan: input.declSpan,
      mutable: input.mutable,
      uses: [],
      storageClass: input.storageClass,
      ...(input.paramTypes ? { paramTypes: input.paramTypes } : {}),
      ...(input.returnType ? { returnType: input.returnType } : {}),
    };
    this.#symbols.set(symbol.id, symbol);
    scope.symbols.push(symbol.id);
    const names = this.#byName.get(symbol.name) ?? [];
    names.push(symbol.id);
    this.#byName.set(symbol.name, names);
    return symbol;
  }

  /** A declaration in the current scope, used for duplicate diagnostics. */
  local(name: string): SymbolInfo | undefined {
    const candidates = this.#byName.get(name);
    if (!candidates) return undefined;
    const scopeId = this.current.id;
    for (const id of candidates) {
      const symbol = this.#symbols.get(id);
      if (symbol?.scopeId === scopeId) return symbol;
    }
    return undefined;
  }

  /**
   * Nearest visible declaration, walking parent links. Uses the name index
   * instead of scanning every symbol in the scope: the previous linear scan
   * made each declaration O(scope size), so a 150 kB file spent seconds in
   * symbol lookup alone. Scope links still decide visibility, so shadowing
   * behaves exactly as before.
   */
  lookup(name: string): SymbolInfo | undefined {
    const candidates = this.#byName.get(name);
    if (!candidates) return undefined;
    for (let index = this.#stack.length - 1; index >= 0; index -= 1) {
      const scopeId = this.#stack[index].id;
      for (const id of candidates) {
        const symbol = this.#symbols.get(id);
        if (symbol?.scopeId === scopeId) return symbol;
      }
    }
    return undefined;
  }

  recordUse(symbol: SymbolInfo, span: Span): void {
    symbol.uses.push(span);
  }

  snapshot(): SymbolTableSnapshot {
    return {
      scopes: this.#scopes.map((scope) => ({ ...scope, symbols: scope.symbols.slice() })),
      symbols: [...this.#symbols.values()].map((symbol) => ({
        ...symbol,
        uses: symbol.uses.slice(),
      })),
    };
  }
}

export function isFunctionSymbol(symbol: SymbolInfo): boolean {
  return symbol.kind === 'function';
}

export function symbolKindLabel(symbol: SymbolInfo): string {
  if (symbol.kind === 'function') return 'function';
  if (symbol.kind === 'parameter') return 'parameter';
  if (symbol.kind === 'constant') return 'constant';
  if (symbol.kind === 'catch') return 'catch binding';
  return symbol.storageClass === 'global' ? 'global variable' : 'local variable';
}
