import { DiagnosticBag } from '../common/diagnostic.ts';
import type { Span } from '../common/span.ts';
import type { Step } from '../common/trace.ts';
import type {
  Assign,
  Binary,
  Block,
  Call,
  Expression,
  ForStmt,
  FunctionDecl,
  IfStmt,
  RenderBlock,
  Statement,
  SwitchStmt,
  TryCatch,
  VarDecl,
  WhileStmt,
} from '../ast/nodes.ts';
import type { SemanticResult } from '../semantic/model.ts';
import type { SemanticType } from '../semantic/types.ts';
import { BackpatchError, Backpatcher, type BackpatchList } from './backpatch.ts';
import {
  immOperand,
  instructionText,
  tempOperand,
  type BackpatchEvent,
  type BinInstr,
  type BranchInstr,
  type CallInstr,
  type CanvasMetadata,
  type ConstInstr,
  type ConstantEntry,
  type GetExceptionInstr,
  type HostInstr,
  type IRFunction,
  type IRProgram,
  type JmpInstr,
  type LabelInstr,
  type LoadSlotInstr,
  type Operand,
  type PopHandlerInstr,
  type PushHandlerInstr,
  type ReadTickInstr,
  type RetInstr,
  type SlotRef,
  type StoreSlotInstr,
  type TacGenerationResult,
  type TacInstruction,
  type TempOperand,
  type ThrowInstr,
  type UnInstr,
} from './tac.ts';

interface FunctionFrame {
  id: string;
  name: string;
  kind: 'init' | 'render' | 'user';
  returnType: SemanticType;
  params: SlotRef[];
  locals: SlotRef[];
  record: IRFunction;
}

interface LoopContext {
  breakList: BackpatchList | null;
  continueList: BackpatchList | null;
  handlerDepth: number;
}

interface ConditionLists {
  trueList: BackpatchList;
  falseList: BackpatchList;
}

export function generateTac(semantic: SemanticResult, options: { maxSteps?: number } = {}): TacGenerationResult {
  return new TacGenerator(semantic, options).run();
}

class TacGenerator {
  readonly #semantic: SemanticResult;
  readonly #diagnostics = new DiagnosticBag(20);
  readonly #steps: Step[] = [];
  readonly #maxSteps: number;
  readonly #functions: IRFunction[] = [];
  readonly #functionBySymbol = new Map<string, IRFunction>();
  readonly #functionByName = new Map<string, IRFunction>();
  readonly #slotBySymbol = new Map<string, SlotRef>();
  readonly #instructionMap = new Map<string, TacInstruction>();
  readonly #constants = new Map<string, ConstantEntry>();
  readonly #backpatcher: Backpatcher;
  readonly #backpatchEvents: BackpatchEvent[];
  #current: FunctionFrame | null = null;
  #instructionIndex = 0;
  #tempIndex = 0;
  #labelIndex = 0;
  #constantIndex = 0;
  #truncated = false;
  #loops: LoopContext[] = [];
  #handlers: string[] = [];
  #canvas: CanvasMetadata = { width: 800, height: 600 };

  constructor(semantic: SemanticResult, options: { maxSteps?: number }) {
    this.#semantic = semantic;
    this.#maxSteps = options.maxSteps ?? 8000;
    this.#backpatcher = new Backpatcher(this.#instructionMap);
    this.#backpatchEvents = [];
  }

  run(): TacGenerationResult {
    try {
      this.#prepareCanvas();
      this.#prepareSlots();
      this.#prepareFunctions();
      for (const frame of this.#functionFrames()) this.#generateFunction(frame);
      this.#backpatcher.assertResolved([...this.#instructionMap.values()]);
    } catch (error) {
      if (error instanceof BackpatchError) {
        this.#error(error.code, error.message, this.#semantic.ast.span);
      } else {
        this.#error('ICG002', (error as Error).message, this.#semantic.ast.span);
      }
    }
    this.#backpatchEvents.push(...this.#backpatcher.events);
    const instructions = [...this.#instructionMap.values()];
    const program: IRProgram = {
      version: 1,
      globals: this.#semantic.activation.globals.map((slot) => {
        const existing = this.#slotBySymbol.get(slot.symbolId);
        if (existing) return existing;
        return {
          id: `g:${slot.symbolId}`,
          name: slot.name,
          type: slot.type,
          storage: 'global',
        };
      }),
      functions: this.#functions,
      initId: '__init',
      ...(this.#functionByName.has('__render') ? { renderId: '__render' } : {}),
      canvas: this.#canvas,
      constants: [...this.#constants.values()],
    };
    return {
      status: this.#diagnostics.hasErrors ? 'error' : 'ok',
      program,
      instructions,
      diagnostics: this.#diagnostics.items.slice(),
      steps: this.#steps,
      backpatch: this.#backpatchEvents,
      traceTruncated: this.#truncated,
    };
  }

  #functionFrames(): FunctionFrame[] {
    // __init is generated first, then user functions; __render is already in
    // the list but has no top-level call ordering dependency.
    return this.#framesInOrder;
  }

  readonly #framesInOrder: FunctionFrame[] = [];

  #prepareCanvas(): void {
    for (const item of this.#semantic.ast.items) {
      if (item.kind !== 'CallStmt' || item.call.name !== 'canvas') continue;
      const [width, height] = item.call.args;
      if (
        width?.kind === 'Literal' &&
        height?.kind === 'Literal' &&
        width.literalType === 'int' &&
        height.literalType === 'int'
      ) {
        this.#canvas = { width: Number(width.value), height: Number(height.value) };
      }
    }
  }

  #prepareSlots(): void {
    for (const global of this.#semantic.activation.globals) {
      this.#slotBySymbol.set(global.symbolId, {
        id: `g:${global.symbolId}`,
        name: global.name,
        type: global.type,
        storage: 'global',
      });
    }
    for (const frame of this.#semantic.frames) {
      for (const slot of [...frame.params, ...frame.locals]) {
        if (this.#slotBySymbol.has(slot.symbolId)) continue;
        this.#slotBySymbol.set(slot.symbolId, {
          id: `l:${slot.symbolId}`,
          name: slot.name,
          type: slot.type,
          storage: slot.kind === 'parameter' ? 'parameter' : 'local',
        });
      }
    }
    // Top-level blocks and catch bindings in __init are not part of a
    // user/render activation frame, but they still need a local slot.
    for (const symbol of this.#semantic.symbols) {
      if (symbol.storageClass !== 'local' && symbol.storageClass !== 'catch') continue;
      if (this.#slotBySymbol.has(symbol.id)) continue;
      this.#slotBySymbol.set(symbol.id, {
        id: `l:${symbol.id}`,
        name: symbol.name,
        type: symbol.type,
        storage: 'local',
      });
    }
  }

  #prepareFunctions(): void {
    const frameByFunction = new Map(
      this.#semantic.frames
        .filter((frame) => frame.kind === 'function')
        .map((frame) => [frame.functionId, frame]),
    );
    const renderFrame = this.#semantic.frames.find((frame) => frame.kind === 'render') ?? null;

    const initLocals = this.#semantic.symbols
      .filter((symbol) => symbol.storageClass === 'local' || symbol.storageClass === 'catch')
      .filter((symbol) => {
        for (const frame of this.#semantic.frames) {
          if (frame.params.some((slot) => slot.symbolId === symbol.id)) return false;
          if (frame.locals.some((slot) => slot.symbolId === symbol.id)) return false;
        }
        return true;
      })
      .map((symbol) => this.#slotBySymbol.get(symbol.id))
      .filter((slot): slot is SlotRef => Boolean(slot));

    const initRecord = this.#makeRecord('__init', '__init', 'init', [], initLocals, 'void');
    this.#functionByName.set('__init', initRecord);

    if (renderFrame) {
      const locals = renderFrame.locals
        .map((slot) => this.#slotBySymbol.get(slot.symbolId))
        .filter((slot): slot is SlotRef => Boolean(slot));
      const renderRecord = this.#makeRecord('__render', '__render', 'render', [], locals, 'void');
      this.#functionByName.set('__render', renderRecord);
    }

    for (const item of this.#semantic.ast.items) {
      if (item.kind !== 'FunctionDecl') continue;
      const symbolId = this.#semantic.annotations.get(item.id)?.symbolId;
      if (!symbolId) continue;
      const frame = frameByFunction.get(symbolId);
      if (!frame) continue;
      const params = frame.params
        .map((slot) => this.#slotBySymbol.get(slot.symbolId))
        .filter((slot): slot is SlotRef => Boolean(slot));
      const locals = frame.locals
        .map((slot) => this.#slotBySymbol.get(slot.symbolId))
        .filter((slot): slot is SlotRef => Boolean(slot));
      const record = this.#makeRecord(symbolId, item.name, 'user', params, locals, item.returnType);
      this.#functionBySymbol.set(symbolId, record);
      this.#functionByName.set(item.name, record);
    }
  }

  #makeRecord(
    id: string,
    name: string,
    kind: 'init' | 'render' | 'user',
    params: SlotRef[],
    locals: SlotRef[],
    returnType: SemanticType,
  ): IRFunction {
    const record: IRFunction = {
      id,
      name,
      kind,
      params,
      locals,
      returnType,
      instructions: [],
    };
    this.#functions.push(record);
    const frame: FunctionFrame = { id, name, kind, returnType, params, locals, record };
    this.#framesInOrder.push(frame);
    return record;
  }

  #generateFunction(frame: FunctionFrame): void {
    this.#current = frame;
    this.#loops = [];
    this.#handlers = [];
    if (frame.kind === 'init') {
      for (const item of this.#semantic.ast.items) {
        if (item.kind === 'FunctionDecl' || item.kind === 'RenderBlock') continue;
        this.#genStatement(item);
      }
    } else if (frame.kind === 'render') {
      const render = this.#semantic.ast.items.find(
        (item): item is RenderBlock => item.kind === 'RenderBlock',
      );
      if (render) this.#genBlock(render.body);
    } else {
      const decl = this.#semantic.ast.items.find(
        (item): item is FunctionDecl => item.kind === 'FunctionDecl' && item.name === frame.name,
      );
      if (decl) this.#genBlock(decl.body);
    }
    if (frame.kind !== 'user' || frame.returnType === 'void') {
      this.#emit({ op: 'RET', value: null }, this.#semantic.ast, 'return');
    }
  }

  #newTemp(type: SemanticType): TempOperand {
    this.#tempIndex += 1;
    return tempOperand(`t${this.#tempIndex}`, type);
  }

  #newLabel(prefix = 'L'): string {
    this.#labelIndex += 1;
    return `${prefix}${this.#labelIndex}`;
  }

  #emit<T extends TacInstruction>(
    draft: Record<string, unknown>,
    node: { id: string; span: Span },
    effect: TacInstruction['effect'],
  ): T {
    if (!this.#current) throw new Error('No current IR function');
    this.#instructionIndex += 1;
    const instruction = {
      ...draft,
      id: `tac:${this.#instructionIndex}`,
      span: node.span,
      originIds: [node.id],
      effect,
    } as T;
    this.#current.record.instructions.push(instruction);
    this.#instructionMap.set(instruction.id, instruction);
    if (this.#steps.length < this.#maxSteps) {
      this.#steps.push({
        id: `ev:tac:${this.#instructionIndex}`,
        title: `${instruction.op} ${instruction.id}`,
        detail: `${this.#current.name}: ${instructionText(instruction)}`,
        highlightIds: [instruction.id, ...instruction.originIds],
        sourceSpans: [node.span],
        event: 'tac.emit',
        data: { functionId: this.#current.id, instructionId: instruction.id },
      });
    } else {
      this.#truncated = true;
    }
    return instruction;
  }

  #error(code: string, message: string, span: Span): void {
    this.#diagnostics.add({ code, phase: 'icg', message, span });
  }

  #jump(node: { id: string; span: Span }): BackpatchList {
    const instruction = this.#emit<JmpInstr>(
      { op: 'JMP', target: '?' },
      node,
      'control',
    );
    return this.#backpatcher.makelist(instruction.id);
  }

  #branch(
    op: 'BR_TRUE' | 'BR_FALSE',
    cond: Operand,
    node: { id: string; span: Span },
  ): BackpatchList {
    const instruction = this.#emit<BranchInstr>(
      { op, cond, target: '?' },
      node,
      'control',
    );
    return this.#backpatcher.makelist(instruction.id);
  }

  #patch(list: BackpatchList | null, label: string): void {
    if (list) this.#backpatcher.backpatch(list, label);
  }

  #merge(left: BackpatchList | null, right: BackpatchList | null): BackpatchList | null {
    if (!left) return right;
    if (!right) return left;
    return this.#backpatcher.merge(left, right);
  }

  #emitPopHandlers(targetDepth: number): void {
    const count = Math.max(0, this.#handlers.length - targetDepth);
    for (let index = 0; index < count; index += 1) {
      this.#emit<PopHandlerInstr>(
        { op: 'POP_HANDLER' },
        this.#semantic.ast,
        'handler',
      );
    }
  }

  #addConstant(value: number | string | boolean, type: SemanticType): ConstantEntry {
    const key = `${type}:${typeof value}:${Object.is(value, -0) ? '-0' : String(value)}`;
    const existing = this.#constants.get(key);
    if (existing) return existing;
    this.#constantIndex += 1;
    const entry: ConstantEntry = { id: `c${this.#constantIndex}`, value, type };
    this.#constants.set(key, entry);
    return entry;
  }

  #slotFor(nodeId: string): SlotRef | null {
    const symbolId = this.#semantic.annotations.get(nodeId)?.symbolId;
    if (!symbolId) return null;
    return this.#slotBySymbol.get(symbolId) ?? null;
  }

  #typeOf(nodeId: string): SemanticType {
    return this.#semantic.annotations.get(nodeId)?.type ?? 'error';
  }

  // ---------------------------------------------------------------- statements

  #genBlock(block: Block): void {
    for (const statement of block.statements) this.#genStatement(statement);
  }

  #genStatement(statement: Statement): void {
    switch (statement.kind) {
      case 'VarDecl':
        this.#genVarDecl(statement);
        break;
      case 'Assign':
        this.#genAssign(statement);
        break;
      case 'CallStmt':
        this.#genCall(statement.call, true);
        break;
      case 'If':
        this.#genIf(statement);
        break;
      case 'While':
        this.#genWhile(statement);
        break;
      case 'For':
        this.#genFor(statement);
        break;
      case 'Switch':
        this.#genSwitch(statement);
        break;
      case 'TryCatch':
        this.#genTry(statement);
        break;
      case 'Throw':
        this.#genThrow(statement);
        break;
      case 'Return':
        this.#genReturn(statement);
        break;
      case 'Break':
        this.#genBreak(statement);
        break;
      case 'Continue':
        this.#genContinue(statement);
        break;
      case 'Block':
        this.#genBlock(statement);
        break;
      default:
        break;
    }
  }

  #genVarDecl(decl: VarDecl): void {
    const slot = this.#slotFor(decl.id);
    if (!slot) {
      this.#error('ICG002', `No resolved slot for declaration '${decl.name}'`, decl.span);
      return;
    }
    const value = this.#genExpr(decl.init);
    this.#emit<StoreSlotInstr>(
      { op: 'STORE_SLOT', slot, src: value },
      decl,
      'write',
    );
  }

  #genAssign(assign: Assign): void {
    const slot = this.#slotFor(assign.target.id);
    if (!slot) {
      this.#error('ICG002', `No resolved slot for assignment target '${assign.target.kind === 'Identifier' ? assign.target.name : assign.target.name}'`, assign.span);
      this.#genExpr(assign.value);
      return;
    }
    if (assign.op === '=') {
      const value = this.#genExpr(assign.value);
      this.#emit<StoreSlotInstr>(
        { op: 'STORE_SLOT', slot, src: value },
        assign,
        'write',
      );
      return;
    }
    const current = this.#newTemp(slot.type);
    this.#emit<LoadSlotInstr>(
      { op: 'LOAD_SLOT', dst: current, slot },
      assign,
      'read',
    );
    const value = this.#genExpr(assign.value);
    const result = this.#newTemp(slot.type);
    this.#emit<BinInstr>(
      {
        op: 'BIN',
        operator: assign.op === '+=' ? '+' : '-',
        dst: result,
        left: current,
        right: value,
        resultType: slot.type,
      },
      assign,
      'pure',
    );
    this.#emit<StoreSlotInstr>(
      { op: 'STORE_SLOT', slot, src: result },
      assign,
      'write',
    );
  }

  #genIf(statement: IfStmt): void {
    const thenLabel = this.#newLabel();
    const elseLabel = this.#newLabel();
    const endLabel = this.#newLabel();
    const condition = this.#genCondition(statement.condition);
    this.#patch(condition.trueList, thenLabel);
    this.#patch(condition.falseList, elseLabel);
    this.#emit<LabelInstr>({ op: 'LABEL', label: thenLabel }, statement, 'control');
    this.#genBlock(statement.thenBlock);
    let next: BackpatchList | null = this.#jump(statement);
    this.#emit<LabelInstr>({ op: 'LABEL', label: elseLabel }, statement, 'control');
    if (statement.elseBranch) {
      if (statement.elseBranch.kind === 'If') this.#genIf(statement.elseBranch);
      else this.#genBlock(statement.elseBranch);
    }
    next = this.#merge(next, this.#jump(statement));
    this.#emit<LabelInstr>({ op: 'LABEL', label: endLabel }, statement, 'control');
    this.#patch(next, endLabel);
  }

  #genWhile(statement: WhileStmt): void {
    const testLabel = this.#newLabel();
    const bodyLabel = this.#newLabel();
    const exitLabel = this.#newLabel();
    const loop: LoopContext = {
      breakList: null,
      continueList: null,
      handlerDepth: this.#handlers.length,
    };
    this.#loops.push(loop);
    this.#emit<LabelInstr>({ op: 'LABEL', label: testLabel }, statement, 'control');
    const condition = this.#genCondition(statement.condition);
    this.#patch(condition.trueList, bodyLabel);
    this.#patch(condition.falseList, exitLabel);
    this.#emit<LabelInstr>({ op: 'LABEL', label: bodyLabel }, statement, 'control');
    this.#genBlock(statement.body);
    this.#emit<JmpInstr>({ op: 'JMP', target: testLabel }, statement, 'control');
    this.#emit<LabelInstr>({ op: 'LABEL', label: exitLabel }, statement, 'control');
    this.#patch(loop.breakList, exitLabel);
    this.#patch(loop.continueList, testLabel);
    this.#loops.pop();
  }

  #genFor(statement: ForStmt): void {
    if (statement.init.kind === 'VarDecl') this.#genVarDecl(statement.init);
    else this.#genAssign(statement.init);
    const testLabel = this.#newLabel();
    const bodyLabel = this.#newLabel();
    const updateLabel = this.#newLabel();
    const exitLabel = this.#newLabel();
    const loop: LoopContext = {
      breakList: null,
      continueList: null,
      handlerDepth: this.#handlers.length,
    };
    this.#loops.push(loop);
    this.#emit<LabelInstr>({ op: 'LABEL', label: testLabel }, statement, 'control');
    const condition = this.#genCondition(statement.condition);
    this.#patch(condition.trueList, bodyLabel);
    this.#patch(condition.falseList, exitLabel);
    this.#emit<LabelInstr>({ op: 'LABEL', label: bodyLabel }, statement, 'control');
    this.#genBlock(statement.body);
    this.#emit<JmpInstr>({ op: 'JMP', target: updateLabel }, statement, 'control');
    this.#emit<LabelInstr>({ op: 'LABEL', label: updateLabel }, statement, 'control');
    this.#genAssign(statement.update);
    this.#emit<JmpInstr>({ op: 'JMP', target: testLabel }, statement, 'control');
    this.#emit<LabelInstr>({ op: 'LABEL', label: exitLabel }, statement, 'control');
    this.#patch(loop.breakList, exitLabel);
    this.#patch(loop.continueList, updateLabel);
    this.#loops.pop();
  }

  #genSwitch(statement: SwitchStmt): void {
    const selector = this.#genExpr(statement.scrutinee);
    const endLabel = this.#newLabel();
    const defaultLabel = this.#newLabel();
    const matches: BackpatchList[] = [];
    const armLabels: string[] = [];

    for (const arm of statement.cases) {
      const armLabel = this.#newLabel();
      armLabels.push(armLabel);
      const value = immOperand(
        arm.label.value,
        arm.label.labelType === 'int' ? 'int' : 'string',
      );
      const compare = this.#newTemp('bool');
      this.#emit<BinInstr>(
        { op: 'BIN', operator: '==', dst: compare, left: selector, right: value, resultType: 'bool' },
        arm,
        'pure',
      );
      matches.push(this.#branch('BR_TRUE', compare, arm));
    }

    const defaultJump = this.#jump(statement);
    let endList: BackpatchList | null = null;
    for (let index = 0; index < statement.cases.length; index += 1) {
      const arm = statement.cases[index];
      this.#emit<LabelInstr>(
        { op: 'LABEL', label: armLabels[index] },
        arm,
        'control',
      );
      this.#patch(matches[index], armLabels[index]);
      this.#genBlock(arm.body);
      endList = this.#merge(endList, this.#jump(arm));
    }

    this.#emit<LabelInstr>({ op: 'LABEL', label: defaultLabel }, statement, 'control');
    this.#patch(defaultJump, defaultLabel);
    if (statement.defaultBlock) {
      this.#genBlock(statement.defaultBlock);
      endList = this.#merge(endList, this.#jump(statement));
    }
    this.#emit<LabelInstr>({ op: 'LABEL', label: endLabel }, statement, 'control');
    this.#patch(endList, endLabel);
  }

  #genTry(statement: TryCatch): void {
    const catchLabel = this.#newLabel('C');
    const endLabel = this.#newLabel();
    const push = this.#emit<PushHandlerInstr>(
      { op: 'PUSH_HANDLER', target: '?' },
      statement,
      'handler',
    );
    const handlerList = this.#backpatcher.makelist(push.id);
    this.#handlers.push(catchLabel);
    this.#genBlock(statement.tryBlock);
    this.#emit<PopHandlerInstr>({ op: 'POP_HANDLER' }, statement, 'handler');
    this.#handlers.pop();
    const normalJump = this.#jump(statement);
    this.#emit<LabelInstr>({ op: 'LABEL', label: catchLabel }, statement, 'control');
    this.#patch(handlerList, catchLabel);
    const exception = this.#newTemp('string');
    this.#emit<GetExceptionInstr>(
      { op: 'GET_EXCEPTION', dst: exception },
      statement,
      'handler',
    );
    const binding = this.#semantic.bindings.find(
      (entry) => entry.nodeId === statement.catchBlock.id && entry.kind === 'declaration',
    );
    if (binding) {
      const slot = this.#slotBySymbol.get(binding.symbolId);
      if (slot) {
        this.#emit<StoreSlotInstr>(
          { op: 'STORE_SLOT', slot, src: exception },
          statement.catchBlock,
          'write',
        );
      }
    }
    this.#genBlock(statement.catchBlock);
    this.#emit<LabelInstr>({ op: 'LABEL', label: endLabel }, statement, 'control');
    this.#patch(normalJump, endLabel);
  }

  #genThrow(statement: Extract<Statement, { kind: 'Throw' }>): void {
    const value = this.#genExpr(statement.value);
    this.#emit<ThrowInstr>({ op: 'THROW', value }, statement, 'throw');
  }

  #genReturn(statement: Extract<Statement, { kind: 'Return' }>): void {
    const value = statement.value ? this.#genExpr(statement.value) : null;
    this.#emitPopHandlers(0);
    this.#emit<RetInstr>({ op: 'RET', value }, statement, 'return');
  }

  #genBreak(statement: Extract<Statement, { kind: 'Break' }>): void {
    const loop = this.#loops[this.#loops.length - 1];
    if (!loop) {
      this.#error('ICG002', 'break outside loop reached ICG', statement.span);
      return;
    }
    this.#emitPopHandlers(loop.handlerDepth);
    loop.breakList = this.#merge(loop.breakList, this.#jump(statement));
  }

  #genContinue(statement: Extract<Statement, { kind: 'Continue' }>): void {
    const loop = this.#loops[this.#loops.length - 1];
    if (!loop) {
      this.#error('ICG002', 'continue outside loop reached ICG', statement.span);
      return;
    }
    this.#emitPopHandlers(loop.handlerDepth);
    loop.continueList = this.#merge(loop.continueList, this.#jump(statement));
  }

  // ---------------------------------------------------------------- expressions

  #genExpr(expression: Expression): Operand {
    switch (expression.kind) {
      case 'Literal': {
        const colorAnnotation = this.#semantic.annotations.get(expression.id);
        const type: SemanticType =
          expression.literalType === 'string' && colorAnnotation?.type === 'color'
            ? 'color'
            : expression.literalType;
        const value =
          type === 'color'
            ? (colorAnnotation?.normalizedColor ?? expression.value)
            : expression.value;
        this.#addConstant(value, type);
        const dst = this.#newTemp(type);
        this.#emit<ConstInstr>(
          { op: 'CONST', dst, src: immOperand(value, type) },
          expression,
          'pure',
        );
        return dst;
      }
      case 'Identifier': {
        const slot = this.#slotFor(expression.id);
        if (!slot) {
          this.#error('ICG002', `No resolved slot for identifier '${expression.name}'`, expression.span);
          const fallback = this.#newTemp('int');
          this.#emit<ConstInstr>(
            { op: 'CONST', dst: fallback, src: immOperand(0, 'int') },
            expression,
            'pure',
          );
          return fallback;
        }
        const dst = this.#newTemp(slot.type);
        this.#emit<LoadSlotInstr>(
          { op: 'LOAD_SLOT', dst, slot },
          expression,
          'read',
        );
        return dst;
      }
      case 'BuiltinVar': {
        const type: SemanticType = expression.name === 'frame' ? 'int' : 'float';
        const dst = this.#newTemp(type);
        this.#emit<ReadTickInstr>(
          { op: 'READ_TICK', dst, which: expression.name },
          expression,
          'read',
        );
        return dst;
      }
      case 'Unary': {
        const operand = this.#genExpr(expression.operand);
        const type = this.#typeOf(expression.id);
        const dst = this.#newTemp(
          type === 'error'
            ? operand.kind === 'slot'
              ? operand.slot.type
              : operand.type
            : type,
        );
        this.#emit<UnInstr>(
          { op: 'UN', operator: expression.op, dst, operand, resultType: type },
          expression,
          'pure',
        );
        return dst;
      }
      case 'Binary': {
        if (expression.op === '&&' || expression.op === '||') {
          return this.#genBoolValue(expression);
        }
        const left = this.#genExpr(expression.left);
        const right = this.#genExpr(expression.right);
        const type = this.#typeOf(expression.id);
        const dst = this.#newTemp(type === 'error' ? 'int' : type);
        this.#emit<BinInstr>(
          {
            op: 'BIN',
            operator: expression.op,
            dst,
            left,
            right,
            resultType: type,
          },
          expression,
          'pure',
        );
        return dst;
      }
      case 'Call': {
        const result = this.#genCall(expression, false);
        if (result) return result;
        const fallback = this.#newTemp('int');
        this.#emit<ConstInstr>(
          { op: 'CONST', dst: fallback, src: immOperand(0, 'int') },
          expression,
          'pure',
        );
        return fallback;
      }
      case 'Error': {
        this.#error('ICG002', `Error expression reached ICG: ${expression.message}`, expression.span);
        const fallback = this.#newTemp('int');
        this.#emit<ConstInstr>(
          { op: 'CONST', dst: fallback, src: immOperand(0, 'int') },
          expression,
          'pure',
        );
        return fallback;
      }
      default:
        return immOperand(0, 'int');
    }
  }

  #genBoolValue(expression: Binary): Operand {
    const result = this.#newTemp('bool');
    const trueLabel = this.#newLabel();
    const falseLabel = this.#newLabel();
    const endLabel = this.#newLabel();
    const condition = this.#genCondition(expression);
    this.#patch(condition.trueList, trueLabel);
    this.#patch(condition.falseList, falseLabel);
    this.#emit<LabelInstr>({ op: 'LABEL', label: trueLabel }, expression, 'control');
    this.#emit<ConstInstr>(
      { op: 'CONST', dst: result, src: immOperand(true, 'bool') },
      expression,
      'pure',
    );
    const endList = this.#jump(expression);
    this.#emit<LabelInstr>({ op: 'LABEL', label: falseLabel }, expression, 'control');
    this.#emit<ConstInstr>(
      { op: 'CONST', dst: result, src: immOperand(false, 'bool') },
      expression,
      'pure',
    );
    this.#emit<LabelInstr>({ op: 'LABEL', label: endLabel }, expression, 'control');
    this.#patch(endList, endLabel);
    return result;
  }

  #genCondition(expression: Expression): ConditionLists {
    if (expression.kind === 'Unary' && expression.op === '!') {
      const inner = this.#genCondition(expression.operand);
      return { trueList: inner.falseList, falseList: inner.trueList };
    }
    if (expression.kind === 'Binary' && (expression.op === '&&' || expression.op === '||')) {
      const left = this.#genCondition(expression.left);
      const rightLabel = this.#newLabel();
      if (expression.op === '&&') {
        this.#patch(left.trueList, rightLabel);
        this.#emit<LabelInstr>({ op: 'LABEL', label: rightLabel }, expression, 'control');
        const right = this.#genCondition(expression.right);
        return {
          trueList: right.trueList,
          falseList: this.#merge(left.falseList, right.falseList) as BackpatchList,
        };
      }
      this.#patch(left.falseList, rightLabel);
      this.#emit<LabelInstr>({ op: 'LABEL', label: rightLabel }, expression, 'control');
      const right = this.#genCondition(expression.right);
      return {
        trueList: this.#merge(left.trueList, right.trueList) as BackpatchList,
        falseList: right.falseList,
      };
    }

    const value = this.#genExpr(expression);
    return {
      trueList: this.#branch('BR_TRUE', value, expression),
      falseList: this.#branch('BR_FALSE', value, expression),
    };
  }

  #genCall(call: Call, discard: boolean): Operand | null {
    if (call.builtin) {
      if (call.name === 'canvas') return null;
      const args = call.args.map((arg) => this.#genExpr(arg));
      const resultType = this.#typeOf(call.id);
      if (resultType === 'void') {
        this.#emit<HostInstr>(
          {
            op: 'HOST',
            dst: null,
            builtin: call.name,
            args,
            resultType: 'void',
          },
          call,
          'host',
        );
        return null;
      }
      const dst = this.#newTemp(resultType);
      this.#emit<HostInstr>(
        { op: 'HOST', dst, builtin: call.name, args, resultType },
        call,
        'host',
      );
      return dst;
    }

    const symbolId = this.#semantic.annotations.get(call.id)?.symbolId;
    const target = symbolId ? this.#functionBySymbol.get(symbolId) : this.#functionByName.get(call.name);
    if (!target) {
      this.#error('ICG002', `No IR function for call '${call.name}'`, call.span);
      return null;
    }
    const args = call.args.map((arg) => this.#genExpr(arg));
    const resultType = this.#typeOf(call.id);
    const dst = resultType === 'void' ? null : this.#newTemp(resultType);
    this.#emit<CallInstr>(
      {
        op: 'CALL',
        dst,
        functionId: target.id,
        functionName: target.name,
        args,
        resultType,
      },
      call,
      'call',
    );
    if (discard) return dst;
    return dst;
  }
}
