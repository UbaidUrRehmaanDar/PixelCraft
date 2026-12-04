import type { ActivationFrame, ActivationResult, FrameSlot } from './model.ts';
import type { ScopeInfo, SymbolInfo } from './symbols.ts';
import type { SemanticType } from './types.ts';

export interface FunctionLayout {
  symbolId: string;
  name: string;
  scopeId: string;
  paramIds: readonly string[];
  localIds: readonly string[];
  returnType: SemanticType;
}

export interface RenderLayout {
  id: string;
  scopeId: string;
  localIds: readonly string[];
}

function slot(symbol: SymbolInfo, kind: 'parameter' | 'local'): FrameSlot {
  return {
    symbolId: symbol.id,
    name: symbol.name,
    type: symbol.type,
    kind,
    mutable: symbol.mutable,
  };
}

export function buildActivation(
  symbols: readonly SymbolInfo[],
  scopes: readonly ScopeInfo[],
  functions: readonly FunctionLayout[],
  render: RenderLayout | null,
): ActivationResult {
  const byId = new Map(symbols.map((symbol) => [symbol.id, symbol]));
  const scopeById = new Map(scopes.map((scope) => [scope.id, scope]));
  const globals = symbols
    .filter((symbol) => symbol.storageClass === 'global' && symbol.kind !== 'function')
    .map((symbol) => slot(symbol, 'local'));

  const frames: ActivationFrame[] = functions.map((layout) => {
    const params: FrameSlot[] = [];
    const locals: FrameSlot[] = [];
    for (const id of layout.paramIds) {
      const symbol = byId.get(id);
      if (symbol) params.push(slot(symbol, 'parameter'));
    }
    for (const id of layout.localIds) {
      const symbol = byId.get(id);
      if (symbol) locals.push(slot(symbol, 'local'));
    }
    const scope = scopeById.get(layout.scopeId);
    return {
      id: `frame:${layout.symbolId}`,
      functionId: layout.symbolId,
      name: layout.name,
      kind: 'function',
      params,
      locals,
      returnType: layout.returnType,
      dynamicLink: 'caller frame (dynamic link)',
      returnLocation: 'return PC saved by CALL',
      globals,
      freshPerCall: true,
      note: `lexical scope ${scope?.id ?? layout.scopeId}; each recursive call creates another dynamic frame of the same scope`,
    };
  });

  if (render) {
    const scope = scopeById.get(render.scopeId);
    const locals: FrameSlot[] = [];
    for (const id of render.localIds) {
      const symbol = byId.get(id);
      if (symbol) locals.push(slot(symbol, 'local'));
    }
    frames.push({
      id: render.id,
      functionId: 'render',
      name: 'on_render',
      kind: 'render',
      params: [],
      locals,
      returnType: 'void',
      dynamicLink: 'host callback frame',
      returnLocation: 'host returns after tick',
      globals,
      freshPerCall: true,
      note: `lexical scope ${scope?.id ?? render.scopeId}; a fresh render frame is created each tick, while globals persist`,
    });
  }

  return {
    frames,
    globals,
    note:
      'Static conceptual layout only: slot offsets, spill slots and saved registers are finalized after liveness and allocation (G8). Scope is lexical visibility; an activation record is dynamic storage for one call.',
  };
}
