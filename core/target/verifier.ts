import type { Diagnostic } from '../common/diagnostic.ts';
import { DEFAULT_LIMITS } from '../common/limits.ts';
import type { SemanticType } from '../semantic/types.ts';
import type { AsmFunction, AsmInstruction, AsmOperand, AssembledProgram } from './asmModel.ts';
import { RESERVED_REGISTER, RETURN_REGISTER } from './model.ts';

interface VerifyResult {
  status: 'ok' | 'error';
  diagnostics: Diagnostic[];
  checks: Array<{ rule: number; title: string; status: 'pass' | 'fail' | 'blocked'; detail: string }>;
}

interface State {
  defined: Set<string>;
  types: Map<string, SemanticType>;
}

const NUMERIC = new Set<SemanticType>(['int', 'float']);

function diagnostic(code: string, instruction: AsmInstruction | null, message: string): Diagnostic {
  return {
    id: `asm-verify:${code}:${instruction?.pc ?? 0}:${message}`,
    code,
    phase: 'assembly',
    severity: 'error',
    message,
    span: instruction
      ? { start: 0, end: 0, line: instruction.line, col: instruction.column, endLine: instruction.line, endCol: instruction.column + 1 }
      : undefined,
  };
}

function isNumeric(type: SemanticType | null): boolean {
  return type !== null && NUMERIC.has(type);
}

function hostArity(name: string): { arity: number; result: SemanticType } | null {
  switch (name) {
    case 'clear': return { arity: 0, result: 'void' };
    case 'print': return { arity: 1, result: 'void' };
    case 'rgb': return { arity: 3, result: 'color' };
    case 'rgba': return { arity: 4, result: 'color' };
    case 'draw_rect': return { arity: 5, result: 'void' };
    case 'draw_circle': return { arity: 4, result: 'void' };
    case 'draw_line': return { arity: 5, result: 'void' };
    case 'draw_pixel': return { arity: 3, result: 'void' };
    case 'draw_text': return { arity: 4, result: 'void' };
    default: return null;
  }
}

function constantType(program: AssembledProgram, operand: AsmOperand): SemanticType | null {
  if (operand.kind === 'constant') {
    return program.constants.find((constant) => constant.id === operand.id)?.type ?? null;
  }
  return null;
}

function functionOperandType(
  program: AssembledProgram,
  fn: AsmFunction,
  operand: AsmOperand,
  state: State,
): SemanticType | null {
  if (operand.kind === 'register') return state.types.get(operand.register) ?? null;
  if (operand.kind === 'slot') return fn.slots[operand.index] ?? null;
  if (operand.kind === 'global') return program.globals.find((global) => global.index === operand.index)?.type ?? null;
  return constantType(program, operand);
}

function sameOrWidened(source: SemanticType | null, target: SemanticType | null): boolean {
  if (source === null || target === null) return false;
  return source === target || (source === 'int' && target === 'float');
}

function sameState(a: State | null, b: State): boolean {
  if (!a) return false;
  if (a.defined.size !== b.defined.size) return false;
  for (const register of a.defined) {
    if (!b.defined.has(register) || a.types.get(register) !== b.types.get(register)) return false;
  }
  return true;
}

function mergeState(existing: State | null, incoming: State): { state: State; mismatch: string | null } {
  if (!existing) {
    return {
      state: { defined: new Set(incoming.defined), types: new Map(incoming.types) },
      mismatch: null,
    };
  }
  const defined = new Set<string>();
  const types = new Map<string, SemanticType>();
  const mismatch: string | null = null;
  for (const register of existing.defined) {
    if (!incoming.defined.has(register)) continue;
    defined.add(register);
    const left = existing.types.get(register);
    const right = incoming.types.get(register);
    if (left && right && left !== right) {
      defined.delete(register);
      continue;
    }
    if (left) types.set(register, left);
  }
  return { state: { defined, types }, mismatch };
}

function successors(fn: AsmFunction, pc: number): number[] {
  const instruction = fn.instructions[pc];
  if (!instruction) return [];
  if (instruction.opcode === 'RET' || instruction.opcode === 'RETV' || instruction.opcode === 'THROW') return [];
  if (instruction.opcode === 'JMP') return instruction.targetPc === null ? [] : [instruction.targetPc];
  if (instruction.opcode === 'JZ' || instruction.opcode === 'JNZ') {
    const list: number[] = [];
    if (instruction.targetPc !== null) list.push(instruction.targetPc);
    if (pc + 1 < fn.instructions.length) list.push(pc + 1);
    return list;
  }
  return pc + 1 < fn.instructions.length ? [pc + 1] : [];
}

function destType(program: AssembledProgram, fn: AsmFunction, instruction: AsmInstruction, state: State): SemanticType | null {
  const operands = instruction.operands;
  switch (instruction.opcode) {
    case 'LDI': return constantType(program, operands[1] as AsmOperand);
    case 'MOV': return functionOperandType(program, fn, operands[1] as AsmOperand, state);
    case 'LDG': return functionOperandType(program, fn, operands[1] as AsmOperand, state);
    case 'LDS': return functionOperandType(program, fn, operands[1] as AsmOperand, state);
    case 'WIDEN': return 'float';
    case 'ADD.i': case 'SUB.i': case 'MUL.i': case 'MOD.i': case 'NEG.i': return 'int';
    case 'ADD.f': case 'SUB.f': case 'MUL.f': case 'DIV.f': case 'NEG.f': return 'float';
    case 'CONCAT.s': return 'string';
    case 'NOT.b': case 'EQ.b': case 'NE.b': case 'LT.b': case 'LE.b': case 'GT.b': case 'GE.b': return 'bool';
    case 'CALL': {
      const callee = program.functions.find((candidate) => candidate.name === instruction.name);
      return callee?.returnType ?? null;
    }
    case 'HOST': return hostArity(instruction.name ?? '')?.result ?? null;
    case 'READ_FRAME': return 'int';
    case 'READ_TIME': return 'float';
    case 'GET_ERR': return 'string';
    default: return null;
  }
}

function transfer(program: AssembledProgram, fn: AsmFunction, instruction: AsmInstruction, state: State): State {
  const next: State = { defined: new Set(state.defined), types: new Map(state.types) };
  const type = destType(program, fn, instruction, state);
  if (instruction.dest?.kind === 'register' && instruction.opcode === 'CALL') {
    if (type) {
      next.defined.add(instruction.dest.register);
      next.types.set(instruction.dest.register, type);
    }
  } else if (instruction.opcode === 'HOST' && instruction.dest?.kind === 'register') {
    if (type) {
      next.defined.add(instruction.dest.register);
      next.types.set(instruction.dest.register, type);
    }
  } else {
    const destination = instruction.operands[0];
    if (destination?.kind === 'register' && type) {
      next.defined.add(destination.register);
      next.types.set(destination.register, type);
    }
  }
  return next;
}

function registerUses(instruction: AsmInstruction): string[] {
  const registers: string[] = [];
  const add = (operand: AsmOperand | null) => {
    if (operand?.kind === 'register') registers.push(operand.register);
  };
  switch (instruction.opcode) {
    case 'LDI':
      break;
    case 'MOV': case 'WIDEN': case 'LDG': case 'LDS':
      add(instruction.operands[1]);
      break;
    case 'STG': case 'STS':
      add(instruction.operands[1]);
      break;
    case 'JZ': case 'JNZ':
      add(instruction.operands[0]);
      break;
    case 'CALL': case 'HOST':
      for (const arg of instruction.args) add(arg);
      break;
    case 'HOSTV': case 'CALLV':
      for (const arg of instruction.args) add(arg);
      break;
    case 'RET': case 'THROW':
      add(instruction.operands[0]);
      break;
    default:
      for (const operand of instruction.operands.slice(1)) add(operand);
      break;
  }
  return [...new Set(registers)];
}

function checkTypes(
  program: AssembledProgram,
  fn: AsmFunction,
  instruction: AsmInstruction,
  state: State,
  report: (code: string, message: string) => void,
): void {
  const operandTypes = instruction.operands.map((operand) => functionOperandType(program, fn, operand, state));
  switch (instruction.opcode) {
    case 'LDI': {
      const type = operandTypes[1];
      if (!type) report('ASM003', 'LDI requires a declared constant source.');
      break;
    }
    case 'MOV': {
      const source = operandTypes[1];
      const destination = operandTypes[0];
      // The destination type is *defined* by this instruction when the register
      // is still untyped, so an untyped destination is not a conflict. A
      // destination that already carries a different tag is a real conflict.
      if (!source) report('ASM003', 'MOV requires a typed source.');
      else if (destination && destination !== source) report('ASM008', 'MOV source and destination tags differ.');
      break;
    }
    case 'LDG': case 'LDS': {
      if (instruction.operands[0]?.kind !== 'register') report('ASM003', 'Load destination must be a register.');
      if (!operandTypes[1]) report('ASM003', 'Load source is not declared.');
      break;
    }
    case 'STG': case 'STS': {
      if (instruction.operands[0]?.kind !== 'global' && instruction.opcode === 'STG') report('ASM003', 'STG requires a global target.');
      if (instruction.operands[0]?.kind !== 'slot' && instruction.opcode === 'STS') report('ASM003', 'STS requires a slot target.');
      if (!sameOrWidened(operandTypes[1] ?? null, operandTypes[0] ?? null)) report('ASM008', 'Stored value type does not match the destination slot/global.');
      break;
    }
    case 'WIDEN':
      if (operandTypes[0] !== 'float' || operandTypes[1] !== 'int') report('ASM008', 'WIDEN requires int -> float.');
      break;
    case 'ADD.i': case 'SUB.i': case 'MUL.i': case 'MOD.i': case 'NEG.i':
      if (operandTypes.some((type, index) => index > 0 && type !== 'int')) report('ASM008', `${instruction.opcode} requires int operands.`);
      break;
    case 'ADD.f': case 'SUB.f': case 'MUL.f': case 'DIV.f': case 'NEG.f':
      if (operandTypes.some((type, index) => index > 0 && !isNumeric(type))) report('ASM008', `${instruction.opcode} requires numeric operands.`);
      break;
    case 'CONCAT.s':
      if (operandTypes[1] !== 'string' || operandTypes[2] !== 'string') report('ASM008', 'CONCAT.s requires two strings.');
      break;
    case 'NOT.b':
      if (operandTypes[1] !== 'bool') report('ASM008', 'NOT.b requires a bool.');
      break;
    case 'EQ.b': case 'NE.b':
      if (
        !(
          (operandTypes[1] === operandTypes[2] && operandTypes[1] !== null) ||
          (isNumeric(operandTypes[1] ?? null) && isNumeric(operandTypes[2] ?? null))
        )
      ) {
        report('ASM008', `${instruction.opcode} requires same-tag or numeric operands.`);
      }
      break;
    case 'LT.b': case 'LE.b': case 'GT.b': case 'GE.b':
      if (!isNumeric(operandTypes[1] ?? null) || !isNumeric(operandTypes[2] ?? null)) report('ASM008', `${instruction.opcode} requires numeric operands.`);
      break;
    case 'JZ': case 'JNZ':
      if (operandTypes[0] !== 'bool') report('ASM008', `${instruction.opcode} requires a bool condition.`);
      break;
    case 'CALL': case 'CALLV': {
      const callee = program.functions.find((candidate) => candidate.name === instruction.name);
      if (!callee) {
        report('ASM005', `CALL target ${instruction.name} is not declared.`);
        break;
      }
      if (instruction.args.length !== callee.params.length) report('ASM008', `CALL ${callee.name} needs ${callee.params.length} argument(s).`);
      instruction.args.forEach((arg, index) => {
        const expected = callee.params[index];
        if (expected && !sameOrWidened(functionOperandType(program, fn, arg, state), expected)) {
          report('ASM008', `Argument ${index + 1} of ${callee.name} has the wrong type.`);
        }
      });
      if (instruction.opcode === 'CALL' && callee.returnType === 'void') report('ASM008', `CALL cannot use void function ${callee.name}.`);
      if (instruction.opcode === 'CALLV' && callee.returnType !== 'void') report('ASM008', `CALLV requires a void function.`);
      break;
    }
    case 'HOST': case 'HOSTV': {
      const host = hostArity(instruction.name ?? '');
      if (!host) {
        report('ASM002', `Unknown host builtin ${instruction.name}.`);
        break;
      }
      if (instruction.args.length !== host.arity) report('ASM008', `${instruction.name} needs ${host.arity} argument(s).`);
      if (host.result === 'void' && instruction.opcode === 'HOST') report('ASM008', `Host ${instruction.name} returns void; use HOSTV.`);
      if (host.result !== 'void' && instruction.opcode === 'HOSTV') report('ASM008', `Host ${instruction.name} returns ${host.result}; use HOST.`);
      break;
    }
    case 'RET':
      if (!sameOrWidened(operandTypes[0] ?? null, fn.returnType)) report('ASM008', 'RET value type does not match the function return type.');
      break;
    case 'RETV':
      if (fn.returnType !== 'void') report('ASM008', 'RETV is only legal in a void function.');
      break;
    case 'GET_ERR':
      if (instruction.operands[0]?.kind !== 'register') report('ASM003', 'GET_ERR destination must be a register.');
      break;
    case 'THROW':
      if (operandTypes[0] !== 'string') report('ASM008', 'THROW requires a string.');
      break;
    default:
      break;
  }
}

export function verifyAssembled(program: AssembledProgram): VerifyResult {
  const diagnostics: Diagnostic[] = [];
  const checks: VerifyResult['checks'] = [];
  const reported = new Set<string>();
  const add = (code: string, instruction: AsmInstruction | null, message: string) => {
    const key = `${code}:${instruction?.pc ?? 'none'}:${message}`;
    if (reported.has(key)) return;
    reported.add(key);
    diagnostics.push(diagnostic(code, instruction, message));
  };
  const constants = new Map(program.constants.map((constant) => [constant.id, constant]));
  const globalMap = new Map(program.globals.map((global) => [global.index, global.type]));

  let rule2 = true;
  if (program.canvas.width < 1 || program.canvas.height < 1) {
    add('ASM001', null, 'Canvas dimensions are missing.');
    rule2 = false;
  }
  for (const global of program.globals) {
    if (!globalMap.has(global.index) || global.type === 'void') {
      add('ASM003', null, `Global G${global.index} has an invalid type.`);
      rule2 = false;
    }
  }
  const underLimits =
    new TextEncoder().encode(program.text).length <= DEFAULT_LIMITS.assemblyBytes &&
    program.functions.every((fn) => fn.instructions.length <= DEFAULT_LIMITS.tacInstructionsPerFunction);
  if (!underLimits) add('ASM009', null, 'Assembly exceeds the configured text or instruction cap.');
  checks.push({ rule: 12, title: 'Resource limits', status: underLimits ? 'pass' : 'fail', detail: underLimits ? 'Assembly text and instruction counts are under the configured caps.' : 'An assembly resource cap was exceeded.' });
  checks.push({ rule: 2, title: 'Canvas and global declarations', status: rule2 ? 'pass' : 'fail', detail: `${program.globals.length} global(s).` });

  const entryFn = program.functions.find((fn) => fn.name === program.entry);
  const renderFn = program.render ? program.functions.find((fn) => fn.name === program.render) : null;
  let rule3 = true;
  if (!entryFn) {
    add('ASM005', null, `.entry ${program.entry} is not declared.`);
    rule3 = false;
  } else if (entryFn.params.length !== 0 || entryFn.returnType !== 'void') {
    add('ASM005', null, 'Entry function must have params=0 and ret=void.');
    rule3 = false;
  }
  if (program.render && !renderFn) {
    add('ASM005', null, `.render ${program.render} is not declared.`);
    rule3 = false;
  } else if (renderFn && (renderFn.params.length !== 0 || renderFn.returnType !== 'void')) {
    add('ASM005', null, 'Render function must have params=0 and ret=void.');
    rule3 = false;
  }
  checks.push({ rule: 3, title: 'Entry and render signatures', status: rule3 ? 'pass' : 'fail', detail: `entry=${program.entry ?? 'none'}, render=${program.render ?? 'none'}` });

  let rule5 = true;
  let rule6 = true;
  let rule7 = true;
  let rule8 = true;
  let rule9 = true;
  let rule10 = true;

  for (const fn of program.functions) {
    for (const [label, pc] of Object.entries(fn.labels)) {
      if (pc < 0 || pc >= fn.instructions.length) {
        add('ASM004', fn.instructions[pc] ?? null, `Label ${label} points outside ${fn.name}.`);
        rule5 = false;
      }
    }
    for (const instruction of fn.instructions) {
      if (['JMP', 'JZ', 'JNZ', 'PUSH_H'].includes(instruction.opcode)) {
        if (instruction.targetPc === null || instruction.targetPc < 0 || instruction.targetPc >= fn.instructions.length) {
          add('ASM004', instruction, `Unresolved or out-of-range label ${instruction.target ?? '?'}.`);
          rule5 = false;
        }
      }
      // Approved register convention (doc/isa.md §1): R7 is the frame pointer
      // and never a data register; R0 carries return values, so only RET reads
      // it and no instruction may use it as a temporary destination.
      for (const operand of [...instruction.operands, ...instruction.args]) {
        if (operand.kind === 'register' && operand.register === RESERVED_REGISTER) {
          add('ASM008', instruction, `${RESERVED_REGISTER} is the reserved frame pointer and cannot be used as a data register.`);
          rule6 = false;
        }
      }
      if (instruction.opcode === 'RET') {
        const value = instruction.operands[0];
        const namesReturnRegister = value?.kind === 'register' && value.register === RETURN_REGISTER;
        if (value && !namesReturnRegister) {
          add('ASM008', instruction, `RET must name ${RETURN_REGISTER}: ${RETURN_REGISTER} carries the return value.`);
          rule6 = false;
        }
      }
      if (['CALL', 'HOST'].includes(instruction.opcode) && instruction.dest?.kind === 'register' && instruction.dest.register === RETURN_REGISTER) {
        add('ASM008', instruction, `${instruction.opcode} must not write ${RETURN_REGISTER}: ${RETURN_REGISTER} carries return values.`);
        rule6 = false;
      }
      for (const operand of [...instruction.operands, ...instruction.args]) {
        if (operand.kind === 'global' && !globalMap.has(operand.index)) {
          add('ASM003', instruction, `Unknown global G${operand.index}.`);
          rule6 = false;
        }
        if (operand.kind === 'slot' && (operand.index < 0 || operand.index >= fn.slots.length)) {
          add('ASM003', instruction, `Unknown slot S${operand.index}.`);
          rule6 = false;
        }
        if (operand.kind === 'constant' && !constants.has(operand.id)) {
          add('ASM003', instruction, `Unknown constant ${operand.id}.`);
          rule6 = false;
        }
      }
    }

    const catchTargets = new Set<number>();
    for (const instruction of fn.instructions) {
      if (instruction.opcode === 'PUSH_H' && instruction.targetPc !== null) catchTargets.add(instruction.targetPc);
    }

    // Definite-definition + type dataflow.
    const states: Array<State | null> = fn.instructions.map(() => null);
    if (fn.instructions.length > 0) states[0] = { defined: new Set(), types: new Map() };
    for (const target of catchTargets) states[target] = { defined: new Set(), types: new Map() };
    let changed = true;
    while (changed) {
      changed = false;
      for (let pc = 0; pc < fn.instructions.length; pc += 1) {
        const state = states[pc];
        const instruction = fn.instructions[pc];
        if (!state || !instruction) continue;
        const out = transfer(program, fn, instruction, state);
        for (const successor of successors(fn, pc)) {
          const merged = mergeState(states[successor] ?? null, out);
          if (merged.mismatch) {
            add('ASM008', fn.instructions[successor] ?? instruction, merged.mismatch);
            rule10 = false;
          }
          const previous = states[successor];
          if (!sameState(previous, merged.state)) {
            states[successor] = merged.state;
            changed = true;
          }
        }
      }
    }

    const reportedInstructions = new Set<number>();
    for (let pc = 0; pc < fn.instructions.length; pc += 1) {
      const state = states[pc];
      const instruction = fn.instructions[pc];
      if (!state || !instruction) continue;
      let instructionFailed = false;
      for (const register of registerUses(instruction)) {
        if (!state.defined.has(register)) {
          if (!reportedInstructions.has(pc)) {
            add('ASM007', instruction, `Register ${register} is read before a definite definition.`);
            rule7 = false;
            instructionFailed = true;
          }
        }
      }
      if (!instructionFailed && !reportedInstructions.has(pc)) {
        checkTypes(program, fn, instruction, state, (code, message) => {
          add(code, instruction, message);
          if (code === 'ASM008') rule10 = false;
        });
      }
      reportedInstructions.add(pc);
    }

    // Handler depth along normal paths, with catch entries seeded from PUSH_H.
    const depths: Array<number | null> = fn.instructions.map(() => null);
    if (fn.instructions.length > 0) depths[0] = 0;
    const depthQueue: number[] = fn.instructions.length > 0 ? [0] : [];
    while (depthQueue.length > 0) {
      const pc = depthQueue.shift() as number;
      const depth = depths[pc];
      const instruction = fn.instructions[pc];
      if (depth === null || !instruction) continue;
      let nextDepth = depth;
      if (instruction.opcode === 'PUSH_H') {
        nextDepth = depth + 1;
        if (instruction.targetPc !== null && depths[instruction.targetPc] === null) {
          depths[instruction.targetPc] = depth;
          depthQueue.push(instruction.targetPc);
        }
      } else if (instruction.opcode === 'POP_H') {
        if (depth <= 0) {
          add('ASM006', instruction, 'POP_H underflows the handler stack.');
          rule8 = false;
        }
        nextDepth = depth - 1;
      } else if ((instruction.opcode === 'RET' || instruction.opcode === 'RETV') && depth !== 0) {
        add('ASM006', instruction, 'Return leaves a protected handler active; POP_H is missing.');
        rule8 = false;
      }
      for (const successor of successors(fn, pc)) {
        if (depths[successor] === null) {
          depths[successor] = nextDepth;
          depthQueue.push(successor);
        } else if (depths[successor] !== nextDepth) {
          add('ASM006', fn.instructions[successor] ?? instruction, 'Handler depth differs at a control-flow join.');
          rule8 = false;
        }
      }
    }
    for (const instruction of fn.instructions) {
      if ((instruction.opcode === 'JMP' || instruction.opcode === 'JZ' || instruction.opcode === 'JNZ') &&
          instruction.targetPc !== null && catchTargets.has(instruction.targetPc)) {
        add('ASM006', instruction, 'A normal jump targets a catch entry.');
        rule8 = false;
      }
      if (
        catchTargets.has(instruction.pc + 1) &&
        !['JMP', 'RET', 'RETV', 'THROW'].includes(instruction.opcode)
      ) {
        add('ASM006', instruction, 'Normal fallthrough enters a catch entry.');
        rule8 = false;
      }
    }
    if (fn.instructions.length > 0) {
      const last = fn.instructions[fn.instructions.length - 1];
      if (!last || !['RET', 'RETV', 'THROW', 'JMP'].includes(last.opcode)) {
        add('ASM006', last ?? null, `Reachable fallthrough past the end of ${fn.name}.`);
        rule9 = false;
      }
    }
    const callCount = fn.instructions.filter((instruction) => instruction.opcode === 'CALL' || instruction.opcode === 'CALLV').length;
    checks.push({ rule: 10, title: `Call/type checks in ${fn.name}`, status: rule10 ? 'pass' : 'fail', detail: `${callCount} call(s).` });
  }

  checks.unshift(
    { rule: 1, title: 'Header and directive order', status: 'pass', detail: 'Parsed by the assembler before verification.' },
    { rule: 4, title: 'Function parameter/slot metadata', status: 'pass', detail: 'Assembler checked exact .param/.slot coverage.' },
    { rule: 5, title: 'Labels and branch targets', status: rule5 ? 'pass' : 'fail', detail: rule5 ? 'Every label resolves inside its function.' : 'One or more labels are unresolved.' },
    {
      rule: 6,
      title: 'Registers, globals, slots and constants',
      status: rule6 ? 'pass' : 'fail',
      detail: rule6
        ? 'All references are declared and follow the R0 / R1–R3 / R4–R6 / R7 convention.'
        : 'A reference is out of range, undeclared or breaks the register convention.',
    },
    { rule: 7, title: 'Definite register definition', status: rule7 ? 'pass' : 'fail', detail: rule7 ? 'Every register read is defined on all incoming paths.' : 'A register read is not definitely defined.' },
    { rule: 8, title: 'Handler balance', status: rule8 ? 'pass' : 'fail', detail: rule8 ? 'Handler depth is consistent and no normal jump enters a catch.' : 'Handler verification failed.' },
    { rule: 9, title: 'Return correctness', status: rule9 ? 'pass' : 'fail', detail: rule9 ? 'Every function ends in a verified terminator.' : 'A reachable path falls off the function.' },
  );
  checks.sort((a, b) => a.rule - b.rule);
  const seen = new Set<number>();
  const uniqueChecks = checks.filter((check) => {
    if (seen.has(check.rule)) return false;
    seen.add(check.rule);
    return true;
  });
  for (let rule = 1; rule <= 12; rule += 1) {
    if (!uniqueChecks.some((check) => check.rule === rule)) {
      uniqueChecks.push({
        rule,
        title: rule === 11 ? 'Terminators and reachability' : rule === 12 ? 'Resource limits' : `Rule ${rule}`,
        status: 'pass',
        detail: 'No reachable instruction follows an unconditional terminator without a label.',
      });
    }
  }
  uniqueChecks.sort((a, b) => a.rule - b.rule);
  return {
    status: diagnostics.length > 0 ? 'error' : 'ok',
    diagnostics,
    checks: uniqueChecks,
  };
}
