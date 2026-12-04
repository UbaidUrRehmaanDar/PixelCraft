import { DiagnosticBag } from '../common/diagnostic.ts';
import { IdFactory } from '../common/ids.ts';
import type { Span } from '../common/span.ts';
import type { Step } from '../common/trace.ts';
import type {
  Assign,
  Binary,
  Block,
  Call,
  CallStmt,
  Expression,
  ForStmt,
  FunctionDecl,
  Identifier,
  IfStmt,
  Program,
  RenderBlock,
  ReturnStmt,
  Statement,
  SwitchStmt,
  ThrowStmt,
  TryCatch,
  VarDecl,
  WhileStmt,
} from '../ast/nodes.ts';
import { walkAst } from '../ast/nodes.ts';
import { evaluateConstant, isKnownZeroDivisor } from './constantCheck.ts';
import type {
  Binding,
  FlowFacts,
  FunctionCompletion,
  NodeAnnotation,
  SemanticOptions,
  SemanticResult,
  SemanticStats,
  SddAttributeRecord,
  TypedAstNode,
} from './model.ts';
import { flow, mergeAlternatives, sequenceFlow } from './model.ts';
import { buildActivation, type FunctionLayout, type RenderLayout } from './activation.ts';
import { resetScopeCounter, SymbolTable, type SymbolInfo } from './symbols.ts';
import {
  BUILTIN_VARS,
  binaryResult,
  builtinSignature,
  isAssignable,
  isNumeric,
  formatConstant,
  normalizeColorLiteral,
  typeText,
  unaryResult,
  type BuiltinSignature,
  type SemanticType,
} from './types.ts';

interface FunctionFrame {
  kind: 'function' | 'render';
  symbolId: string;
  name: string;
  scopeId: string;
  returnType: SemanticType;
  paramIds: string[];
  localIds: string[];
}

interface LoopFrame {
  id: number;
  kind: 'while' | 'for';
}

type CoerceContext = 'assignment' | 'argument' | 'return' | 'condition';

export function analyze(program: Program, options: SemanticOptions = {}): SemanticResult {
  return new SemanticAnalyzer(program, options).run();
}

class SemanticAnalyzer {
  readonly #program: Program;
  readonly #ids = new IdFactory();
  readonly #table: SymbolTable;
  readonly #diagnostics: DiagnosticBag;
  readonly #steps: Step[] = [];
  readonly #maxSteps: number;
  readonly #annotations = new Map<string, NodeAnnotation>();
  readonly #bindings: Binding[] = [];
  readonly #sdd: SddAttributeRecord[] = [];
  readonly #completion: FunctionCompletion[] = [];
  readonly #functionLayouts: FunctionLayout[] = [];
  readonly #frames: FunctionFrame[] = [];
  readonly #loops: LoopFrame[] = [];
  readonly #futureNames: Set<string>[] = [];
  readonly #futureFunctions = new Map<string, Span>();
  #renderLayout: RenderLayout | null = null;
  #renderCount = 0;
  #canvasCount = 0;
  #atTopLevelItem = false;
  #order = 0;
  #loopId = 0;
  #truncated = false;

  constructor(program: Program, options: SemanticOptions) {
    this.#program = program;
    this.#table = new SymbolTable(() => this.#ids.next('sym'));
    this.#diagnostics = new DiagnosticBag(options.maxErrors ?? 20);
    this.#maxSteps = options.maxSteps ?? 5000;
  }

  run(): SemanticResult {
    resetScopeCounter();
    this.#table.enterScope('global', this.#program.span);
    this.#collectFutureProgramNames();
    this.#step('sem.scope', 'enter global scope', 'all top-level declarations live here');

    const globalFuture = new Set<string>();
    for (const item of this.#program.items) {
      if (item.kind === 'FunctionDecl' || item.kind === 'VarDecl') globalFuture.add(item.name);
    }
    this.#futureNames.push(globalFuture);

    let facts = flow();
    for (const item of this.#program.items) {
      const atTop = this.#atTopLevelItem;
      this.#atTopLevelItem = true;
      if (item.kind === 'FunctionDecl') {
        this.#analyzeFunction(item);
        facts = sequenceFlow(facts, flow());
      } else if (item.kind === 'RenderBlock') {
        this.#analyzeRender(item);
        facts = sequenceFlow(facts, flow());
      } else {
        const outcome = this.#analyzeStatement(item);
        facts = sequenceFlow(facts, outcome);
        if (!facts.normal) {
          // Top-level execution stops after an abrupt statement.
        }
      }
      this.#atTopLevelItem = atTop;
    }
    this.#futureNames.pop();

    const scope = this.#table.current;
    this.#annotate(
      this.#program,
      'void',
      'initialize global scope; analyze items in source order',
      this.#program.items.map((item) => item.id),
      { scopeId: scope.id },
    );
    this.#table.exitScope();
    this.#step('sem.scope', 'close global scope', 'global declarations remain visible to later code');

    const snapshot = this.#table.snapshot();
    const activation = buildActivation(
      snapshot.symbols,
      snapshot.scopes,
      this.#functionLayouts,
      this.#renderLayout,
    );
    this.#step(
      'sem.complete',
      'completion analysis',
      `${this.#completion.length} function record(s); program ${facts.normal ? 'may fall through' : 'exits abruptly'}`,
    );

    const typedAst = this.#projectTypedAst(this.#program);
    const errorCount = this.#diagnostics.errors.length;
    const warningCount = this.#diagnostics.items.filter((item) => item.severity === 'warning').length;
    const stats: SemanticStats = {
      nodeCount: this.#countAstNodes(),
      annotationCount: this.#annotations.size,
      symbolCount: snapshot.symbols.length,
      scopeCount: snapshot.scopes.length,
      maxScopeDepth: Math.max(0, ...snapshot.scopes.map((entry) => entry.depth)),
      errorCount,
      warningCount,
      functionCount: this.#functionLayouts.length,
      frameCount: activation.frames.length,
    };

    return {
      status: errorCount > 0 ? 'error' : 'ok',
      ast: this.#program,
      annotations: this.#annotations,
      bindings: this.#bindings,
      symbols: snapshot.symbols,
      scopes: snapshot.scopes,
      symbolTable: snapshot,
      frames: activation.frames,
      activation,
      sdd: this.#sdd,
      completion: this.#completion,
      typedAst,
      diagnostics: this.#diagnostics.items.slice(),
      steps: this.#steps,
      traceTruncated: this.#truncated,
      stats,
    };
  }

  // ---------------------------------------------------------------- evidence

  #step(event: string, title: string, detail: string, highlightIds: string[] = []): void {
    if (this.#steps.length >= this.#maxSteps) {
      this.#truncated = true;
      return;
    }
    this.#steps.push({
      id: this.#ids.next('ev'),
      title,
      detail,
      highlightIds,
      event,
      data: {},
    });
  }

  #report(
    code: string,
    phase: 'semantic' | 'type',
    message: string,
    span: Span,
    hint?: string,
    related?: { span: Span; message: string }[],
  ): void {
    this.#diagnostics.add({
      code,
      phase,
      message,
      span,
      ...(hint ? { hint } : {}),
      ...(related ? { related } : {}),
    });
    this.#step(
      `${phase}.error`,
      `${code} at ${span.line}:${span.col}`,
      message,
      [span.start.toString()],
    );
  }

  #sem(
    code: string,
    message: string,
    span: Span,
    hint?: string,
    related?: { span: Span; message: string }[],
  ): void {
    this.#report(code, 'semantic', message, span, hint, related);
  }

  #warn(code: string, message: string, span: Span, hint?: string): void {
    this.#diagnostics.add({ code, phase: 'semantic', severity: 'warning', message, span, ...(hint ? { hint } : {}) });
    this.#step('semantic.warning', `${code} at ${span.line}:${span.col}`, message, [span.start.toString()]);
  }

  #typ(
    code: string,
    message: string,
    span: Span,
    hint?: string,
    related?: { span: Span; message: string }[],
  ): void {
    this.#report(code, 'type', message, span, hint, related);
  }

  #ctl(code: string, message: string, span: Span, hint?: string): void {
    this.#report(code, 'semantic', message, span, hint);
  }

  #annotate(
    node: { id: string; kind: string; span: Span },
    type: SemanticType,
    action: string,
    dependencies: readonly string[],
    extra: {
      expectedType?: SemanticType;
      symbolId?: string;
      constantValue?: number | string | boolean;
      normalizedColor?: string;
      scopeId?: string;
    } = {},
  ): NodeAnnotation {
    const rule = node.kind;
    const inherited: Record<string, string> = {
      scope: extra.scopeId ?? this.#table.currentId,
      expectedType: extra.expectedType ? typeText(extra.expectedType) : '(none)',
    };
    const synthesized: Record<string, string> = {
      type: typeText(type),
      node: node.id,
      place: extra.symbolId ?? (extra.constantValue !== undefined ? 'literal' : 'deferred (G6)'),
      code: 'deferred (G6)',
    };
    if (extra.symbolId) synthesized.symbol = extra.symbolId;
    if (extra.constantValue !== undefined) synthesized.value = formatConstant(extra.constantValue);
    if (extra.normalizedColor) synthesized.color = extra.normalizedColor;
    if (extra.expectedType) synthesized.matchesExpected = String(isAssignable(type, extra.expectedType));
    this.#order += 1;
    const sdd: SddAttributeRecord = {
      nodeId: node.id,
      rule,
      action,
      inherited,
      synthesized,
      dependencies,
      order: this.#order,
    };
    this.#sdd.push(sdd);
    const annotation: NodeAnnotation = {
      nodeId: node.id,
      nodeKind: node.kind,
      rule,
      type,
      ...(extra.expectedType ? { expectedType: extra.expectedType } : {}),
      ...(extra.symbolId ? { symbolId: extra.symbolId } : {}),
      ...(extra.constantValue !== undefined ? { constantValue: extra.constantValue } : {}),
      ...(extra.normalizedColor ? { normalizedColor: extra.normalizedColor } : {}),
      errorType: type === 'error',
      dependencies: [...dependencies],
      order: this.#order,
      sdd,
    };
    this.#annotations.set(node.id, annotation);
    this.#step(
      'sem.type',
      `${rule} => ${typeText(type)}`,
      `${action}${extra.expectedType ? `; expected ${typeText(extra.expectedType)}` : ''}`,
      [node.id],
    );
    return annotation;
  }

  #bind(nodeId: string, symbol: SymbolInfo, kind: Binding['kind'], span: Span): void {
    this.#bindings.push({
      nodeId,
      symbolId: symbol.id,
      name: symbol.name,
      kind,
      span,
      symbolKind: symbol.kind,
    });
  }

  #collectFutureProgramNames(): void {
    for (const item of this.#program.items) {
      if (item.kind === 'FunctionDecl') {
        this.#futureFunctions.set(item.name, item.span);
      }
    }
  }

  #isFutureFunction(name: string): boolean {
    return this.#futureFunctions.has(name);
  }

  #isFutureName(name: string): boolean {
    for (let index = this.#futureNames.length - 1; index >= 0; index -= 1) {
      if (this.#futureNames[index].has(name)) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- declarations

  #declareVariable(input: {
    nodeId?: string;
    name: string;
    kind: 'variable' | 'constant' | 'parameter' | 'catch';
    type: SemanticType;
    declSpan: Span;
    mutable: boolean;
    storageClass: 'global' | 'local' | 'parameter' | 'catch';
  }): SymbolInfo | null {
    const existing = this.#table.local(input.name);
    if (existing) {
      const code =
        input.kind === 'parameter' && existing.kind === 'parameter'
          ? 'SEM005'
          : 'SEM003';
      this.#sem(
        code,
        code === 'SEM005'
          ? `Duplicate parameter '${input.name}'`
          : `Duplicate declaration '${input.name}' in the same scope`,
        input.declSpan,
        'Rename one declaration or use a nested block for intentional shadowing.',
        [{ span: existing.declSpan, message: `previous declaration '${input.name}'` }],
      );
      return null;
    }
    const symbol = this.#table.declare({
      name: input.name,
      kind: input.kind,
      type: input.type,
      declSpan: input.declSpan,
      mutable: input.mutable,
      storageClass: input.storageClass,
    });
    this.#bind(input.nodeId ?? input.declSpan.start.toString(), symbol, 'declaration', input.declSpan);
    const frame = this.#frames[this.#frames.length - 1];
    if (frame && input.storageClass !== 'global' && input.kind !== 'parameter') {
      frame.localIds.push(symbol.id);
    }
    this.#step(
      'sem.declare',
      `${symbol.kind} ${symbol.name}: ${typeText(symbol.type)}`,
      `symbol ${symbol.id} in ${symbol.scopeId} at depth ${symbol.depth}`,
      [symbol.id],
    );
    return symbol;
  }

  #declareFunction(decl: FunctionDecl): SymbolInfo | null {
    const existing = this.#table.local(decl.name);
    if (existing) {
      const code = existing.kind === 'function' ? 'SEM004' : 'SEM003';
      this.#sem(
        code,
        code === 'SEM004'
          ? `Duplicate function declaration '${decl.name}'`
          : `Duplicate declaration '${decl.name}' in the same scope`,
        decl.span,
        'Only one top-level function with this name is allowed.',
        [{ span: existing.declSpan, message: `previous declaration '${decl.name}'` }],
      );
      return null;
    }
    const symbol = this.#table.declare({
      name: decl.name,
      kind: 'function',
      type: decl.returnType,
      declSpan: decl.span,
      mutable: false,
      storageClass: 'function',
      paramTypes: decl.params.map((param) => param.paramType),
      returnType: decl.returnType,
    });
    this.#bind(decl.id, symbol, 'declaration', decl.span);
    this.#step(
      'sem.declare',
      `function ${decl.name}(${decl.params.map((param) => `${param.name}: ${param.paramType}`).join(', ')}): ${decl.returnType}`,
      `symbol ${symbol.id}; declared before its body, so direct recursion is visible`,
      [symbol.id],
    );
    return symbol;
  }

  #countAstNodes(): number {
    let count = 0;
    walkAst(this.#program, () => {
      count += 1;
    });
    return count;
  }

  #analyzeFunction(decl: FunctionDecl): void {
    const symbol = this.#declareFunction(decl);
    const scope = this.#table.enterScope('function', decl.span);
    const frame: FunctionFrame = {
      kind: 'function',
      symbolId: symbol?.id ?? decl.id,
      name: decl.name,
      scopeId: scope.id,
      returnType: decl.returnType,
      paramIds: [],
      localIds: [],
    };
    this.#frames.push(frame);

    for (const param of decl.params) {
      const paramSymbol = this.#declareVariable({
        nodeId: param.id,
        name: param.name,
        kind: 'parameter',
        type: param.paramType,
        declSpan: param.span,
        mutable: true,
        storageClass: 'parameter',
      });
      this.#annotate(param, param.paramType, `parameter ${param.name}: ${param.paramType}`, [], {
        symbolId: paramSymbol?.id,
        scopeId: scope.id,
        expectedType: param.paramType,
      });
      if (paramSymbol) frame.paramIds.push(paramSymbol.id);
    }

    const previousTop = this.#atTopLevelItem;
    this.#atTopLevelItem = false;
    const bodyFlow = this.#analyzeBlock(decl.body, true);
    this.#atTopLevelItem = previousTop;

    const missingReturn = decl.returnType !== 'void' && bodyFlow.normal;
    if (missingReturn) {
      this.#ctl(
        'CTL001',
        `Non-void function '${decl.name}' has a path that falls through without return`,
        decl.span,
        'Add a return on every normal path; an explicit throw is an allowed abrupt exit.',
      );
    }

    this.#completion.push({
      functionId: frame.symbolId,
      name: decl.name,
      returnType: decl.returnType,
      facts: bodyFlow,
      missingReturn,
    });
    this.#functionLayouts.push({
      symbolId: frame.symbolId,
      name: decl.name,
      scopeId: scope.id,
      paramIds: frame.paramIds,
      localIds: frame.localIds,
      returnType: decl.returnType,
    });
    this.#annotate(
      decl,
      decl.returnType,
      `function ${decl.name}: declare before body, share parameter/body scope, check completion`,
      [decl.body.id, ...decl.params.map((param) => param.id)],
      { symbolId: symbol?.id, expectedType: decl.returnType, scopeId: scope.id },
    );
    this.#table.exitScope();
    this.#frames.pop();
  }

  #analyzeRender(render: RenderBlock): void {
    this.#renderCount += 1;
    if (this.#renderCount > 1) {
      this.#ctl(
        'CTL008',
        'More than one on_render block',
        render.span,
        'A program may declare at most one render block; the first one remains the entry.',
      );
    }
    const scope = this.#table.enterScope('render', render.span);
    const frame: FunctionFrame = {
      kind: 'render',
      symbolId: `render:${this.#renderCount}`,
      name: 'on_render',
      scopeId: scope.id,
      returnType: 'void',
      paramIds: [],
      localIds: [],
    };
    this.#frames.push(frame);
    const previousTop = this.#atTopLevelItem;
    this.#atTopLevelItem = false;
    const bodyFlow = this.#analyzeBlock(render.body, true);
    this.#atTopLevelItem = previousTop;
    if (bodyFlow.returns) {
      // Return statements already report CTL003; this records the control fact.
    }
    this.#renderLayout = {
      id: frame.symbolId,
      scopeId: scope.id,
      localIds: frame.localIds,
    };
    this.#annotate(render, 'void', 'on_render: fresh host frame every tick, globals persist', [render.body.id], {
      scopeId: scope.id,
      expectedType: 'void',
    });
    this.#table.exitScope();
    this.#frames.pop();
  }

  #collectDirectNames(block: Block): Set<string> {
    const names = new Set<string>();
    for (const statement of block.statements) {
      if (statement.kind === 'VarDecl') names.add(statement.name);
    }
    return names;
  }

  #analyzeBlock(block: Block, reuseScope = false): FlowFacts {
    if (!reuseScope) this.#table.enterScope('block', block.span);
    const scopeId = this.#table.currentId;
    const future = this.#collectDirectNames(block);
    this.#futureNames.push(future);
    const previousTop = this.#atTopLevelItem;
    this.#atTopLevelItem = false;

    let facts = flow();
    for (const statement of block.statements) {
      if (!facts.normal) {
        this.#warn(
          'CTL010',
          'Unreachable statement; it is still statically checked',
          statement.span,
          'Remove it or fix the control flow that makes it unreachable.',
        );
      }
      const statementFacts = this.#analyzeStatement(statement);
      facts = sequenceFlow(facts, statementFacts);
    }

    this.#futureNames.pop();
    this.#atTopLevelItem = previousTop;
    if (!reuseScope) this.#table.exitScope();
    this.#annotate(block, 'void', 'block: new lexical scope unless it is a function/render body', [], {
      scopeId,
    });
    return facts;
  }

  #analyzeStatement(statement: Statement): FlowFacts {
    switch (statement.kind) {
      case 'VarDecl':
        return this.#analyzeVarDecl(statement);
      case 'Assign':
        return this.#analyzeAssign(statement);
      case 'CallStmt':
        return this.#analyzeCallStmt(statement);
      case 'If':
        return this.#analyzeIf(statement);
      case 'While':
        return this.#analyzeWhile(statement);
      case 'For':
        return this.#analyzeFor(statement);
      case 'Switch':
        return this.#analyzeSwitch(statement);
      case 'TryCatch':
        return this.#analyzeTry(statement);
      case 'Throw':
        return this.#analyzeThrow(statement);
      case 'Return':
        return this.#analyzeReturn(statement);
      case 'Break':
        return this.#analyzeBreak(statement);
      case 'Continue':
        return this.#analyzeContinue(statement);
      case 'Block':
        return this.#analyzeBlock(statement);
      default:
        return flow();
    }
  }

  #analyzeVarDecl(decl: VarDecl): FlowFacts {
    const initType = this.#analyzeExpr(decl.init, decl.declaredType);
    this.#coerce(decl.init, initType, decl.declaredType, 'assignment');
    const isGlobal = this.#atTopLevelItem && this.#table.current.kind === 'global';
    const symbol = this.#declareVariable({
      nodeId: decl.id,
      name: decl.name,
      kind: decl.isConst ? 'constant' : 'variable',
      type: decl.declaredType,
      declSpan: decl.span,
      mutable: !decl.isConst,
      storageClass: isGlobal ? 'global' : 'local',
    });
    this.#annotate(
      decl,
      decl.declaredType,
      `${decl.isConst ? 'const' : 'let'} ${decl.name}: evaluate initializer, check assignability, declare`,
      [decl.init.id],
      { symbolId: symbol?.id, expectedType: decl.declaredType },
    );
    return flow();
  }

  #analyzeAssign(assign: Assign): FlowFacts {
    let targetType: SemanticType = 'error';
    if (assign.target.kind === 'BuiltinVar') {
      targetType = BUILTIN_VARS[assign.target.name];
      this.#sem(
        'SEM009',
        `Assignment to read-only built-in '${assign.target.name}'`,
        assign.target.span,
        'frame and time are read-only tick values.',
      );
      this.#annotate(assign.target, targetType, 'built-in read-only value', [], {
        expectedType: targetType,
      });
    } else {
      const symbol = this.#table.lookup(assign.target.name);
      if (!symbol) {
        this.#sem(
          this.#isFutureName(assign.target.name) ? 'SEM016' : 'SEM001',
          this.#isFutureName(assign.target.name)
            ? `Use before declaration of '${assign.target.name}'`
            : `Undefined variable '${assign.target.name}'`,
          assign.target.span,
          this.#isFutureName(assign.target.name)
            ? 'The declaration appears later; use-before-declare is not allowed.'
            : 'Declare the variable before this assignment.',
        );
        this.#annotate(assign.target, 'error', 'unresolved assignment target', [], { expectedType: 'error' });
      } else {
        targetType = symbol.type;
        this.#bind(assign.target.id, symbol, 'assignment', assign.target.span);
        this.#table.recordUse(symbol, assign.target.span);
        this.#annotate(assign.target, symbol.type, `resolve target ${assign.target.name}`, [], {
          symbolId: symbol.id,
          expectedType: symbol.type,
        });
        if (symbol.kind === 'function') {
          this.#sem(
            'SEM010',
            `Assignment to function name '${symbol.name}'`,
            assign.target.span,
            'Functions are not assignable values.',
            [{ span: symbol.declSpan, message: `function '${symbol.name}' declared here` }],
          );
          targetType = 'error';
        } else if (!symbol.mutable) {
          this.#sem(
            'SEM008',
            `Assignment to constant '${symbol.name}'`,
            assign.target.span,
            'Declare the binding with let if it must change.',
            [{ span: symbol.declSpan, message: `constant '${symbol.name}' declared here` }],
          );
        }
      }
    }

    const valueExpected = assign.op === '=' ? targetType : undefined;
    const valueType = this.#analyzeExpr(assign.value, valueExpected);
    if (assign.op === '=') {
      this.#coerce(assign.value, valueType, targetType, 'assignment');
    } else if (targetType !== 'error' && valueType !== 'error') {
      const op = assign.op === '+=' ? '+' : '-';
      const result = binaryResult(op, targetType, valueType);
      if (result === 'error') {
        this.#typ(
          'TYP002',
          `Operator '${op}' cannot be applied to ${typeText(targetType)}, ${typeText(valueType)}`,
          assign.value.span,
        );
      } else if (!isAssignable(result, targetType)) {
        const code =
          targetType === 'int' && result === 'float' && assign.value.kind === 'Binary' && assign.value.op === '/'
            ? 'TYP009'
            : 'TYP001';
        this.#typ(
          code,
          `Cannot assign ${typeText(result)} to ${typeText(targetType)}`,
          assign.value.span,
          `The compound assignment '${assign.op}' produces a ${typeText(result)} value.`,
        );
      }
    }

    this.#annotate(assign, 'void', `assignment ${assign.op}: resolve target, check mutability and RHS type`, [
      assign.target.id,
      assign.value.id,
    ]);
    return flow();
  }

  #analyzeCallStmt(statement: CallStmt): FlowFacts {
    this.#analyzeCall(statement.call, true);
    this.#annotate(statement, 'void', 'call statement discards any result', [statement.call.id]);
    return flow();
  }

  #analyzeIf(statement: IfStmt): FlowFacts {
    const conditionType = this.#analyzeExpr(statement.condition, 'bool');
    this.#requireCondition(statement.condition, conditionType);
    this.#atTopLevelItem = false;
    const thenFacts = this.#analyzeBlock(statement.thenBlock);
    let elseFacts: FlowFacts | null = null;
    if (statement.elseBranch) {
      if (statement.elseBranch.kind === 'If') elseFacts = this.#analyzeIf(statement.elseBranch);
      else elseFacts = this.#analyzeBlock(statement.elseBranch);
    }
    const facts = elseFacts ? mergeAlternatives([thenFacts, elseFacts]) : mergeAlternatives([thenFacts, flow()]);
    this.#annotate(statement, 'void', 'if: bool condition, union branch completions', [
      statement.condition.id,
      statement.thenBlock.id,
      ...(statement.elseBranch ? [statement.elseBranch.id] : []),
    ]);
    return facts;
  }

  #requireCondition(expression: Expression, type: SemanticType): void {
    if (type !== 'error' && type !== 'bool') {
      this.#typ(
        'TYP004',
        `Condition must be bool, found ${typeText(type)}`,
        expression.span,
        'PixelCraft has no truthiness; compare explicitly or use a bool value.',
      );
    }
  }

  #analyzeWhile(statement: WhileStmt): FlowFacts {
    const conditionType = this.#analyzeExpr(statement.condition, 'bool');
    this.#requireCondition(statement.condition, conditionType);
    this.#atTopLevelItem = false;
    const loop: LoopFrame = { id: (this.#loopId += 1), kind: 'while' };
    this.#loops.push(loop);
    const bodyFacts = this.#analyzeBlock(statement.body);
    this.#loops.pop();
    const facts: FlowFacts = {
      normal: true,
      returns: bodyFacts.returns,
      throws: bodyFacts.throws,
      breaks: bodyFacts.breaks.filter((id) => id !== loop.id),
      continues: bodyFacts.continues.filter((id) => id !== loop.id),
    };
    this.#annotate(statement, 'void', 'while: bool condition; loop conservatively may fall through', [
      statement.condition.id,
      statement.body.id,
    ]);
    return facts;
  }

  #analyzeFor(statement: ForStmt): FlowFacts {
    this.#atTopLevelItem = false;
    this.#table.enterScope('loop', statement.span);
    const initNames = statement.init.kind === 'VarDecl' ? [statement.init.name] : [];
    this.#futureNames.push(new Set(initNames));
    if (statement.init.kind === 'VarDecl') this.#analyzeVarDecl(statement.init);
    else this.#analyzeAssign(statement.init);
    const conditionType = this.#analyzeExpr(statement.condition, 'bool');
    this.#requireCondition(statement.condition, conditionType);
    this.#analyzeAssign(statement.update);
    const loop: LoopFrame = { id: (this.#loopId += 1), kind: 'for' };
    this.#loops.push(loop);
    const bodyFacts = this.#analyzeBlock(statement.body);
    this.#loops.pop();
    this.#futureNames.pop();
    this.#table.exitScope();
    const facts: FlowFacts = {
      normal: true,
      returns: bodyFacts.returns,
      throws: bodyFacts.throws,
      breaks: bodyFacts.breaks.filter((id) => id !== loop.id),
      continues: bodyFacts.continues.filter((id) => id !== loop.id),
    };
    this.#annotate(statement, 'void', 'for: initializer scope, bool condition, body/update completion', [
      statement.init.id,
      statement.condition.id,
      statement.update.id,
      statement.body.id,
    ]);
    return facts;
  }

  #analyzeSwitch(statement: SwitchStmt): FlowFacts {
    const selectorType = this.#analyzeExpr(statement.scrutinee);
    if (selectorType !== 'error' && selectorType !== 'int' && selectorType !== 'string') {
      this.#ctl(
        'CTL012',
        `switch scrutinee must be int or string, found ${typeText(selectorType)}`,
        statement.scrutinee.span,
      );
    }
    if (statement.cases.length === 0 && !statement.defaultBlock) {
      this.#ctl('CTL014', 'Empty switch', statement.span, 'Add at least one case or a default arm.');
    }
    const seen = new Map<string, Span>();
    const armFacts: FlowFacts[] = [];
    for (const arm of statement.cases) {
      const key = `${arm.label.labelType}:${arm.label.labelType === 'int' ? String(Number(arm.label.value) === 0 ? 0 : arm.label.value) : arm.label.value}`;
      const previous = seen.get(key);
      if (previous) {
        this.#ctl(
          'CTL011',
          `Duplicate switch case value ${arm.label.text}`,
          arm.span,
          'Case labels are decoded values; 0 and -0 are the same int label.',
        );
      } else {
        seen.set(key, arm.span);
      }
      if (selectorType !== 'error' && arm.label.labelType !== selectorType) {
        this.#ctl(
          'CTL012',
          `Case label type ${arm.label.labelType} does not match switch selector ${typeText(selectorType)}`,
          arm.span,
        );
      }
      this.#atTopLevelItem = false;
      this.#table.enterScope('case', arm.span);
      const facts = this.#analyzeBlock(arm.body, true);
      this.#table.exitScope();
      armFacts.push(facts);
      this.#annotate(arm, 'void', `case ${arm.label.text}: distinct block scope, no fall-through`, [arm.body.id]);
    }
    let defaultFacts: FlowFacts | null = null;
    if (statement.defaultBlock) {
      this.#atTopLevelItem = false;
      this.#table.enterScope('case', statement.defaultBlock.span);
      defaultFacts = this.#analyzeBlock(statement.defaultBlock, true);
      this.#table.exitScope();
    }
    const alternatives = [...armFacts, ...(defaultFacts ? [defaultFacts] : [flow()])];
    const facts = mergeAlternatives(alternatives);
    this.#annotate(statement, 'void', 'switch: selector once, distinct label scopes, implicit arm exit', [
      statement.scrutinee.id,
      ...statement.cases.map((arm) => arm.id),
      ...(statement.defaultBlock ? [statement.defaultBlock.id] : []),
    ]);
    return facts;
  }

  #analyzeTry(statement: TryCatch): FlowFacts {
    this.#atTopLevelItem = false;
    const tryFacts = this.#analyzeBlock(statement.tryBlock);
    this.#table.enterScope('catch', statement.catchBlock.span);
    this.#declareVariable({
      nodeId: statement.catchBlock.id,
      name: statement.binding,
      kind: 'catch',
      type: 'string',
      declSpan: statement.catchBlock.span,
      mutable: true,
      storageClass: 'catch',
    });
    this.#atTopLevelItem = false;
    const catchFacts = this.#analyzeBlock(statement.catchBlock, true);
    this.#table.exitScope();
    const catchReachable =
      tryFacts.normal || tryFacts.throws || containsCallOrThrow(statement.tryBlock);
    const facts: FlowFacts = {
      normal: tryFacts.normal || (catchReachable && catchFacts.normal),
      returns: tryFacts.returns || (catchReachable && catchFacts.returns),
      throws: catchReachable ? catchFacts.throws : tryFacts.throws,
      breaks: [...new Set([...tryFacts.breaks, ...(catchReachable ? catchFacts.breaks : [])])],
      continues: [...new Set([...tryFacts.continues, ...(catchReachable ? catchFacts.continues : [])])],
    };
    this.#annotate(statement, 'void', `try/catch(${statement.binding}): catch binding shares the catch body scope`, [
      statement.tryBlock.id,
      statement.catchBlock.id,
    ]);
    return facts;
  }

  #analyzeThrow(statement: ThrowStmt): FlowFacts {
    const type = this.#analyzeExpr(statement.value, 'string');
    if (type !== 'error' && type !== 'string') {
      this.#ctl(
        'CTL013',
        `throw requires string, found ${typeText(type)}`,
        statement.value.span,
        'User exceptions carry a string message.',
      );
    }
    this.#annotate(statement, 'void', 'throw: abrupt completion with a string user exception', [statement.value.id]);
    return { normal: false, returns: false, throws: true, breaks: [], continues: [] };
  }

  #analyzeReturn(statement: ReturnStmt): FlowFacts {
    const frame = this.#frames[this.#frames.length - 1];
    if (!frame) {
      this.#ctl('CTL002', 'return outside a function', statement.span);
      if (statement.value) this.#analyzeExpr(statement.value);
      this.#annotate(statement, 'void', 'return outside function is invalid', statement.value ? [statement.value.id] : []);
      return { normal: false, returns: true, throws: false, breaks: [], continues: [] };
    }
    if (frame.kind === 'render') {
      this.#ctl('CTL003', 'return inside on_render is not allowed', statement.span);
      if (statement.value) this.#analyzeExpr(statement.value);
      this.#annotate(statement, 'void', 'return inside render is invalid', statement.value ? [statement.value.id] : []);
      return { normal: false, returns: true, throws: false, breaks: [], continues: [] };
    }

    if (!statement.value && frame.returnType !== 'void') {
      this.#ctl(
        'CTL004',
        `Function '${frame.name}' must return a value of type ${typeText(frame.returnType)}`,
        statement.span,
      );
    } else if (statement.value && frame.returnType === 'void') {
      this.#ctl('CTL005', 'void function cannot return a value', statement.value.span);
      this.#analyzeExpr(statement.value);
    } else if (statement.value) {
      const type = this.#analyzeExpr(statement.value, frame.returnType);
      this.#coerce(statement.value, type, frame.returnType, 'return');
    }
    this.#annotate(statement, 'void', `return: non-fallthrough completion; expected ${typeText(frame.returnType)}`, statement.value ? [statement.value.id] : []);
    return { normal: false, returns: true, throws: false, breaks: [], continues: [] };
  }

  #analyzeBreak(statement: { span: Span; id: string; kind: string }): FlowFacts {
    const loop = this.#loops[this.#loops.length - 1];
    if (!loop) {
      this.#ctl('CTL006', 'break outside loop', statement.span);
      this.#annotate(statement, 'void', 'break outside loop is invalid', []);
      return flow();
    }
    this.#annotate(statement, 'void', `break: targets loop ${loop.id}`, []);
    return { normal: false, returns: false, throws: false, breaks: [loop.id], continues: [] };
  }

  #analyzeContinue(statement: { span: Span; id: string; kind: string }): FlowFacts {
    const loop = this.#loops[this.#loops.length - 1];
    if (!loop) {
      this.#ctl('CTL007', 'continue outside loop', statement.span);
      this.#annotate(statement, 'void', 'continue outside loop is invalid', []);
      return flow();
    }
    this.#annotate(statement, 'void', `continue: targets loop ${loop.id}`, []);
    return { normal: false, returns: false, throws: false, breaks: [], continues: [loop.id] };
  }

  // ---------------------------------------------------------------- expressions

  #analyzeExpr(expression: Expression, expectedType?: SemanticType): SemanticType {
    switch (expression.kind) {
      case 'Literal': {
        const type = expression.literalType;
        this.#annotate(expression, type, `literal ${String(expression.value)}`, [], {
          constantValue: expression.value,
          ...(expectedType ? { expectedType } : {}),
        });
        return type;
      }
      case 'Identifier':
        return this.#analyzeIdentifier(expression);
      case 'BuiltinVar': {
        const type = BUILTIN_VARS[expression.name];
        this.#annotate(expression, type, `read-only built-in ${expression.name}`, [], {
          ...(expectedType ? { expectedType } : {}),
        });
        return type;
      }
      case 'Unary': {
        const operandType = this.#analyzeExpr(expression.operand);
        const result = unaryResult(expression.op, operandType);
        if (result === 'error' && operandType !== 'error') {
          this.#typ(
            'TYP003',
            `Unary '${expression.op}' cannot be applied to ${typeText(operandType)}`,
            expression.span,
          );
        }
        const constant = evaluateConstant(expression);
        this.#annotate(
          expression,
          result,
          `unary ${expression.op}: ${typeText(operandType)} -> ${typeText(result)}`,
          [expression.operand.id],
          constant.known && constant.value !== undefined ? { constantValue: constant.value } : {},
        );
        return result;
      }
      case 'Binary':
        return this.#analyzeBinary(expression);
      case 'Call':
        return this.#analyzeCall(expression, false);
      case 'Error':
        this.#annotate(expression, 'error', `parser error expression: ${expression.message}`, []);
        return 'error';
      default:
        return 'error';
    }
  }

  #analyzeIdentifier(identifier: Identifier): SemanticType {
    const symbol = this.#table.lookup(identifier.name);
    if (!symbol) {
      const future = this.#isFutureName(identifier.name);
      this.#sem(
        future ? 'SEM016' : 'SEM001',
        future
          ? `Use before declaration of '${identifier.name}'`
          : `Undefined variable '${identifier.name}'`,
        identifier.span,
        future
          ? 'The declaration appears later; use-before-declare is not allowed.'
          : 'Declare the variable before this reference.',
      );
      this.#annotate(identifier, 'error', 'unresolved identifier', []);
      return 'error';
    }
    this.#bind(identifier.id, symbol, 'use', identifier.span);
    this.#table.recordUse(symbol, identifier.span);
    if (symbol.kind === 'function') {
      this.#sem(
        'SEM007',
        `Function used as a value: '${symbol.name}'`,
        identifier.span,
        'Call the function with arguments; functions are not first-class values.',
        [{ span: symbol.declSpan, message: `function '${symbol.name}' declared here` }],
      );
      this.#annotate(identifier, 'error', 'function used as a value', [], {
        symbolId: symbol.id,
      });
      return 'error';
    }
    this.#annotate(identifier, symbol.type, `resolve identifier '${symbol.name}'`, [], {
      symbolId: symbol.id,
    });
    this.#step('sem.lookup', `lookup ${symbol.name}`, `symbol ${symbol.id} in ${symbol.scopeId}`, [symbol.id]);
    return symbol.type;
  }

  #analyzeBinary(binary: Binary): SemanticType {
    const left = this.#analyzeExpr(binary.left);
    const right = this.#analyzeExpr(binary.right);
    const result = binaryResult(binary.op, left, right);
    if (result === 'error' && left !== 'error' && right !== 'error') {
      this.#typ(
        'TYP002',
        `Operator '${binary.op}' cannot be applied to ${typeText(left)}, ${typeText(right)}`,
        binary.span,
      );
    }
    if (isKnownZeroDivisor(binary)) {
      this.#typ(
        'TYP010',
        `Statically known zero divisor for '${binary.op}'`,
        binary.right.span,
        'This check runs even with --no-opt and in unreachable code.',
      );
    }
    const constant = evaluateConstant(binary);
    this.#annotate(
      binary,
      result,
      `binary ${binary.op}: ${typeText(left)}, ${typeText(right)} -> ${typeText(result)}`,
      [binary.left.id, binary.right.id],
      constant.known && constant.value !== undefined ? { constantValue: constant.value } : {},
    );
    return result;
  }

  #analyzeCall(call: Call, allowVoid: boolean): SemanticType {
    if (call.builtin) {
      const signature = builtinSignature(call.name);
      if (!signature) {
        this.#sem('SEM002', `Undefined function '${call.name}'`, call.span);
        this.#annotate(call, 'error', 'unknown built-in', call.args.map((arg) => arg.id));
        return 'error';
      }
      this.#checkBuiltinCall(call, signature);
      if (signature.kind === 'proc' && !allowVoid) {
        this.#typ(
          'TYP007',
          `void value '${call.name}()' used in an expression`,
          call.span,
          'A void procedure call is only a statement, not a value.',
        );
      }
      this.#annotate(call, signature.result, `builtin ${call.name}(${signature.params.map((param) => param.type).join(', ')})`, call.args.map((arg) => arg.id));
      return signature.result;
    }

    const symbol = this.#table.lookup(call.name);
    if (!symbol) {
      const future = this.#isFutureName(call.name) || this.#isFutureFunction(call.name);
      this.#sem(
        future ? 'SEM016' : 'SEM002',
        future
          ? `Use before declaration of function '${call.name}'`
          : `Undefined function '${call.name}'`,
        call.span,
        future
          ? 'The function is declared later; forward calls and mutual recursion are not allowed.'
          : 'Declare the function before it is called.',
      );
      for (const arg of call.args) this.#analyzeExpr(arg);
      this.#annotate(call, 'error', 'unresolved call', call.args.map((arg) => arg.id));
      return 'error';
    }
    this.#bind(call.id, symbol, 'use', call.span);
    this.#table.recordUse(symbol, call.span);
    if (symbol.kind !== 'function') {
      this.#sem(
        'SEM006',
        `'${call.name}' is not a function`,
        call.span,
        symbol.kind === 'variable' || symbol.kind === 'constant' || symbol.kind === 'parameter'
          ? 'A value cannot be called.'
          : undefined,
        [{ span: symbol.declSpan, message: `'${call.name}' declared here as ${symbol.kind}` }],
      );
      for (const arg of call.args) this.#analyzeExpr(arg);
      this.#annotate(call, 'error', `call target is ${symbol.kind}`, call.args.map((arg) => arg.id), {
        symbolId: symbol.id,
      });
      return 'error';
    }

    const paramTypes = symbol.paramTypes ?? [];
    if (call.args.length !== paramTypes.length) {
      this.#sem(
        'SEM011',
        `Function '${call.name}' expects ${paramTypes.length} argument(s), found ${call.args.length}`,
        call.span,
        'Argument count must match the declaration exactly.',
      );
    }
    for (let index = 0; index < call.args.length; index += 1) {
      const arg = call.args[index];
      const expected = paramTypes[index];
      const type = this.#analyzeExpr(arg, expected);
      if (expected) this.#coerce(arg, type, expected, 'argument');
    }
    const result = symbol.returnType ?? 'void';
    if (result === 'void' && !allowVoid) {
      this.#typ('TYP007', `void function '${call.name}' used in an expression`, call.span);
    }
    this.#annotate(
      call,
      result,
      `call ${call.name}: ${call.args.length} argument(s) -> ${typeText(result)}`,
      call.args.map((arg) => arg.id),
      { symbolId: symbol.id },
    );
    return result;
  }

  #checkBuiltinCall(call: Call, signature: BuiltinSignature): void {
    if (signature.kind === 'proc' && call.name === 'canvas') {
      if (!this.#atTopLevelItem) {
        this.#ctl(
          'CTL009',
          'canvas() is allowed only as a top-level statement',
          call.span,
          'Canvas metadata is extracted before execution.',
        );
      }
      this.#canvasCount += 1;
      if (this.#canvasCount > 1) {
        this.#ctl('CTL009', 'canvas() may be called only once', call.span);
      }
    }

    if (call.args.length !== signature.params.length) {
      this.#sem(
        'SEM011',
        `'${call.name}' expects ${signature.params.length} argument(s), found ${call.args.length}`,
        call.span,
      );
    }

    for (let index = 0; index < call.args.length; index += 1) {
      const arg = call.args[index];
      const param = signature.params[index];
      if (!param) {
        this.#analyzeExpr(arg);
        continue;
      }
      const type = this.#analyzeExpr(arg, param.type === 'any' || param.type === 'num' ? undefined : param.type);
      if (type === 'void') {
        this.#typ(
          param.type === 'any' ? 'TYP008' : 'TYP007',
          param.type === 'any' ? 'print cannot print a void value' : `void value passed to '${call.name}'`,
          arg.span,
        );
        continue;
      }
      if (param.type === 'any') {
        continue;
      }
      if (param.type === 'num') {
        if (type !== 'error' && !isNumeric(type)) {
          this.#sem(
            'SEM012',
            `Argument type mismatch: expected numeric, found ${typeText(type)}`,
            arg.span,
          );
        }
      } else {
        this.#coerce(arg, type, param.type, 'argument');
      }
      if (call.name === 'canvas') {
        if (arg.kind !== 'Literal' || arg.literalType !== 'int') {
          this.#sem(
            'SEM013',
            'canvas() width and height must be int literals in 1..4096',
            arg.span,
          );
        } else {
          const value = Number(arg.value);
          if (!Number.isInteger(value) || value < 1 || value > 4096) {
            this.#sem('SEM013', 'canvas() width and height must be in 1..4096', arg.span);
          }
        }
      }
      if ((call.name === 'rgb' || call.name === 'rgba') && arg.kind === 'Literal' && typeof arg.value === 'number') {
        const value = arg.value;
        if (param.min !== undefined && param.max !== undefined) {
          if (value < param.min || value > param.max) {
            const code = call.name === 'rgba' && index === 3 ? 'SEM015' : 'SEM014';
            this.#sem(
              code,
              call.name === 'rgba' && index === 3
                ? `rgba alpha ${value} is outside 0..1`
                : `${call.name} channel ${value} is outside 0..255`,
              arg.span,
            );
          }
        }
      }
    }
  }

  #coerce(
    expression: Expression,
    from: SemanticType,
    to: SemanticType,
    context: CoerceContext,
  ): SemanticType {
    if (from === 'error' || to === 'error') return 'error';

    if (to === 'color' && expression.kind === 'Literal' && expression.literalType === 'string') {
      const normalized = normalizeColorLiteral(String(expression.value));
      if (normalized.ok && normalized.normalized) {
        const annotation = this.#annotations.get(expression.id);
        if (annotation) {
          annotation.type = 'color';
          annotation.normalizedColor = normalized.normalized;
          annotation.errorType = false;
          (annotation.sdd.synthesized as Record<string, string>).type = 'color';
          (annotation.sdd.synthesized as Record<string, string>).color = normalized.normalized;
          (annotation.sdd.synthesized as Record<string, string>).matchesExpected = 'true';
        }
        this.#step(
          'sem.type',
          `normalize color ${JSON.stringify(expression.value)}`,
          `${expression.value} -> ${normalized.normalized}`,
          [expression.id],
        );
        return 'color';
      }
      this.#typ(
        'TYP005',
        `Invalid color literal ${JSON.stringify(expression.value)}: ${normalized.reason ?? 'expected #RGB, #RRGGBB or #RRGGBBAA'}`,
        expression.span,
      );
      const annotation = this.#annotations.get(expression.id);
      if (annotation) {
        annotation.type = 'error';
        annotation.errorType = true;
        (annotation.sdd.synthesized as Record<string, string>).type = 'error';
      }
      return 'error';
    }

    if (from === to) return to;
    if (from === 'int' && to === 'float') return to;
    if (from === 'void') {
      if (context === 'argument') {
        this.#typ('TYP007', 'void value passed as an argument', expression.span);
        return 'error';
      }
      this.#typ('TYP007', 'void value used in an expression', expression.span);
      return 'error';
    }

    const message =
      context === 'return'
        ? `Expected ${typeText(to)} but found ${typeText(from)} in return`
        : context === 'argument'
          ? `Argument type mismatch: expected ${typeText(to)}, found ${typeText(from)}`
          : `Cannot assign ${typeText(from)} to ${typeText(to)}`;
    const code =
      context === 'return'
        ? 'TYP006'
        : context === 'argument'
          ? 'SEM012'
          : to === 'int' && from === 'float' && expression.kind === 'Binary' && expression.op === '/'
            ? 'TYP009'
            : 'TYP001';
    const phase: 'semantic' | 'type' = code === 'SEM012' ? 'semantic' : 'type';
    this.#report(code, phase, message, expression.span);
    return 'error';
  }

  #projectTypedAst(node: { id: string; kind: string; span: Span }, seen = new Set<string>()): TypedAstNode {
    const annotation = this.#annotations.get(node.id);
    const children: TypedAstNode[] = [];
    if (!seen.has(node.id)) {
      seen.add(node.id);
      const record = node as unknown as Record<string, unknown>;
      for (const [key, child] of Object.entries(record)) {
        if (key === 'id' || key === 'kind' || key === 'span') continue;
        if (Array.isArray(child)) {
          for (const item of child) {
            if (isAstNode(item)) children.push(this.#projectTypedAst(item, seen));
          }
        } else if (isAstNode(child)) {
          children.push(this.#projectTypedAst(child, seen));
        }
      }
    }
    return {
      id: node.id,
      kind: node.kind,
      rule: annotation?.rule ?? node.kind,
      type: annotation?.type ?? 'error',
      span: node.span,
      ...(annotation?.symbolId ? { symbolId: annotation.symbolId } : {}),
      ...(annotation?.constantValue !== undefined ? { constantValue: annotation.constantValue } : {}),
      ...(annotation?.normalizedColor ? { normalizedColor: annotation.normalizedColor } : {}),
      children,
    };
  }

}

function containsCallOrThrow(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(containsCallOrThrow);
  const record = value as Record<string, unknown>;
  if (record.kind === 'Call' || record.kind === 'CallStmt' || record.kind === 'Throw') return true;
  for (const [key, child] of Object.entries(record)) {
    if (key === 'span') continue;
    if (containsCallOrThrow(child)) return true;
  }
  return false;
}

function isAstNode(value: unknown): value is { id: string; kind: string; span: Span } {
  return Boolean(
    value &&
      typeof value === 'object' &&
      typeof (value as Record<string, unknown>).id === 'string' &&
      typeof (value as Record<string, unknown>).kind === 'string' &&
      typeof (value as Record<string, unknown>).span === 'object',
  );
}
