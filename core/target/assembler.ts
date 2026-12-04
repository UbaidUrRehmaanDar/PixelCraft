import type { Diagnostic } from '../common/diagnostic.ts';
import { DEFAULT_LIMITS } from '../common/limits.ts';
import type { SemanticType } from '../semantic/types.ts';
import { sha256 } from './hash.ts';
import type {
  AsmConstant,
  AsmFunction,
  AsmInstruction,
  AsmOperand,
  AssembledProgram,
  AssemblerResult,
  DebugMapEntry,
} from './asmModel.ts';
import type { RegisterName } from './model.ts';
import { verifyAssembled } from './verifier.ts';

const VALUE_TYPES = new Set(['int', 'float', 'string', 'bool', 'color']);
const ALL_TYPES = new Set([...VALUE_TYPES, 'void']);
const OPCODES = new Set([
  'LDI', 'MOV', 'LDG', 'STG', 'LDS', 'STS', 'WIDEN',
  'ADD.i', 'ADD.f', 'SUB.i', 'SUB.f', 'MUL.i', 'MUL.f', 'DIV.f', 'MOD.i', 'CONCAT.s',
  'NEG.i', 'NEG.f', 'NOT.b',
  'EQ.b', 'NE.b', 'LT.b', 'LE.b', 'GT.b', 'GE.b',
  'JMP', 'JZ', 'JNZ',
  'CALL', 'CALLV', 'RET', 'RETV',
  'HOST', 'HOSTV', 'READ_FRAME', 'READ_TIME',
  'PUSH_H', 'POP_H', 'GET_ERR', 'THROW',
]);
const BINARY = new Set([
  'ADD.i', 'ADD.f', 'SUB.i', 'SUB.f', 'MUL.i', 'MUL.f', 'DIV.f', 'MOD.i', 'CONCAT.s',
  'EQ.b', 'NE.b', 'LT.b', 'LE.b', 'GT.b', 'GE.b',
]);
const UNARY = new Set(['NEG.i', 'NEG.f', 'NOT.b']);

interface DraftFunction {
  name: string;
  paramsCount: number;
  slotsCount: number;
  returnType: SemanticType;
  paramRows: Map<number, SemanticType>;
  slotRows: Map<number, SemanticType>;
  instructions: AsmInstruction[];
  labels: Map<string, number>;
  line: number;
}

function makeDiagnostic(code: string, line: number, col: number, message: string): Diagnostic {
  return {
    id: `asm:${code}:${line}:${col}:${message}`,
    code,
    phase: 'assembly',
    severity: 'error',
    message,
    span: {
      start: 0,
      end: 0,
      line,
      col,
      endLine: line,
      endCol: col + 1,
    },
  };
}

function stripComment(line: string): string {
  let inString = false;
  let escaped = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
    } else if (character === '"') {
      inString = true;
    } else if (character === ';') {
      return line.slice(0, index);
    }
  }
  return line;
}

function splitTopLevel(text: string, separator = ','): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (const character of text) {
    if (inString) {
      current += character;
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') {
      inString = true;
      current += character;
      continue;
    }
    if (character === '[') depth += 1;
    if (character === ']') depth -= 1;
    if (character === separator && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += character;
  }
  if (current.trim().length > 0) parts.push(current.trim());
  return parts;
}

function sourceComment(raw: string): { tacId: string | null; sourceLine: number | null; sourceColumn: number | null } {
  const match = /;\s*(tac:\d+)\s+L(\d+):(\d+)/.exec(raw);
  return match
    ? { tacId: match[1] ?? null, sourceLine: Number(match[2]), sourceColumn: Number(match[3]) }
    : { tacId: null, sourceLine: null, sourceColumn: null };
}

function attachDebug(instruction: AsmInstruction, raw: string): void {
  const info = sourceComment(raw);
  instruction.tacId = info.tacId;
  instruction.sourceLine = info.sourceLine;
  instruction.sourceColumn = info.sourceColumn;
}

function splitHead(text: string): [string, string] {
  const trimmed = text.trim();
  const index = trimmed.search(/\s/);
  if (index < 0) return [trimmed, ''];
  return [trimmed.slice(0, index), trimmed.slice(index).trim()];
}

function parseType(text: string): SemanticType | null {
  return ALL_TYPES.has(text) ? (text as SemanticType) : null;
}

function parseOperand(
  raw: string,
  line: number,
  col: number,
  diagnostics: Diagnostic[],
): AsmOperand | null {
  const text = raw.trim();
  if (/^R[0-7]$/.test(text)) {
    return { kind: 'register', register: text as RegisterName };
  }
  if (/^G\d+$/.test(text)) return { kind: 'global', index: Number(text.slice(1)) };
  if (/^S\d+$/.test(text)) return { kind: 'slot', index: Number(text.slice(1)) };
  if (/^c\d+$/.test(text)) return { kind: 'constant', id: text };
  diagnostics.push(makeDiagnostic('ASM003', line, col, `Invalid operand "${text}".`));
  return null;
}

function parseOperandList(
  raw: string,
  line: number,
  col: number,
  diagnostics: Diagnostic[],
): AsmOperand[] {
  const inner = raw.trim();
  if (!inner.startsWith('[') || !inner.endsWith(']')) {
    diagnostics.push(makeDiagnostic('ASM003', line, col, 'Argument list must be enclosed in [ ].'));
    return [];
  }
  const body = inner.slice(1, -1).trim();
  if (body.length === 0) return [];
  const operands: AsmOperand[] = [];
  for (const part of splitTopLevel(body)) {
    const operand = parseOperand(part, line, col, diagnostics);
    if (operand) operands.push(operand);
  }
  return operands;
}

function requireOperand(
  raw: string | undefined,
  line: number,
  col: number,
  diagnostics: Diagnostic[],
): AsmOperand | null {
  if (raw === undefined) {
    diagnostics.push(makeDiagnostic('ASM003', line, col, 'Missing operand.'));
    return null;
  }
  return parseOperand(raw, line, col, diagnostics);
}

function parseConstantValue(
  text: string,
  type: SemanticType,
  line: number,
  col: number,
  diagnostics: Diagnostic[],
): number | string | boolean | null {
  if (type === 'int') {
    if (!/^-?\d+$/.test(text)) {
      diagnostics.push(makeDiagnostic('ASM010', line, col, `Invalid int constant ${text}.`));
      return null;
    }
    const value = Number(text);
    if (!Number.isSafeInteger(value)) {
      diagnostics.push(makeDiagnostic('ASM010', line, col, `Integer constant ${text} is not safe.`));
      return null;
    }
    return value;
  }
  if (type === 'float') {
    const value = Number(text);
    if (!Number.isFinite(value) || !/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(text)) {
      diagnostics.push(makeDiagnostic('ASM010', line, col, `Invalid float constant ${text}.`));
      return null;
    }
    return value;
  }
  if (type === 'bool') {
    if (text === 'true') return true;
    if (text === 'false') return false;
    diagnostics.push(makeDiagnostic('ASM010', line, col, `Invalid bool constant ${text}.`));
    return null;
  }
  try {
    const value = JSON.parse(text) as unknown;
    if (typeof value !== 'string') throw new Error('not a string');
    if (type === 'color') {
      if (!/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value)) {
        diagnostics.push(makeDiagnostic('ASM010', line, col, `Invalid color constant ${text}.`));
        return null;
      }
      return value.toLowerCase();
    }
    return value;
  } catch {
    diagnostics.push(makeDiagnostic('ASM010', line, col, `Invalid string constant ${text}.`));
    return null;
  }
}

export function assemble(text: string): AssemblerResult {
  const diagnostics: Diagnostic[] = [];
  if (new TextEncoder().encode(text).length > DEFAULT_LIMITS.assemblyBytes) {
    diagnostics.push(makeDiagnostic('ASM009', 1, 1, `Assembly text exceeds the ${DEFAULT_LIMITS.assemblyBytes}-byte cap.`));
    return {
      status: 'error',
      program: null,
      text,
      diagnostics,
      stats: { functions: 0, instructions: 0, constants: 0, labels: 0, globals: 0 },
      verifier: {
        status: 'error',
        checks: [{ rule: 12, title: 'Resource limits', status: 'fail', detail: 'Assembly text exceeds the configured byte cap.' }],
      },
    };
  }
  const lines = text.split(/\r\n|\r|\n/);
  let stage = 0;
  let versionSeen = false;
  let canvasSeen = false;
  let entrySeen = false;
  let renderSeen = false;
  let functionsStarted = false;
  let canvas = { width: 0, height: 0 };
  let globalsCount = -1;
  const globals = new Map<number, SemanticType>();
  const constants = new Map<string, AsmConstant>();
  const functions: DraftFunction[] = [];
  const functionNames = new Set<string>();
  let entry = '';
  let render: string | null = null;
  let current: DraftFunction | null = null;

  const finishFunction = () => {
    if (!current) return;
    const fn = current;
    current = null;
    if (functionNames.has(fn.name)) {
      diagnostics.push(makeDiagnostic('ASM004', fn.line, 1, `Duplicate function ${fn.name}.`));
    }
    functionNames.add(fn.name);
    if (fn.instructions.length > DEFAULT_LIMITS.tacInstructionsPerFunction) {
      diagnostics.push(makeDiagnostic('ASM009', fn.line, 1, `${fn.name} exceeds the instruction cap.`));
    }
    if (fn.paramsCount < 0 || fn.slotsCount < fn.paramsCount) {
      diagnostics.push(makeDiagnostic('ASM005', fn.line, 1, `Invalid params/slots counts for ${fn.name}.`));
    }
    if (fn.paramRows.size !== fn.paramsCount) {
      diagnostics.push(makeDiagnostic('ASM005', fn.line, 1, `${fn.name} needs exactly ${fn.paramsCount} .param row(s).`));
    }
    for (let index = 0; index < fn.paramsCount; index += 1) {
      if (!fn.paramRows.has(index)) diagnostics.push(makeDiagnostic('ASM005', fn.line, 1, `Missing .param ${index} in ${fn.name}.`));
    }
    for (const [index] of fn.slotRows) {
      if (index < fn.paramsCount || index >= fn.slotsCount) {
        diagnostics.push(makeDiagnostic('ASM005', fn.line, 1, `Slot ${index} is outside ${fn.name}'s non-parameter range.`));
      }
    }
    for (let index = fn.paramsCount; index < fn.slotsCount; index += 1) {
      if (!fn.slotRows.has(index)) diagnostics.push(makeDiagnostic('ASM005', fn.line, 1, `Missing .slot ${index} in ${fn.name}.`));
    }
    const slotTypes: SemanticType[] = [];
    for (let index = 0; index < fn.slotsCount; index += 1) {
      const type = index < fn.paramsCount ? fn.paramRows.get(index) : fn.slotRows.get(index);
      slotTypes.push(type ?? 'int');
    }
    const params: SemanticType[] = [];
    for (let index = 0; index < fn.paramsCount; index += 1) params.push(fn.paramRows.get(index) ?? 'int');
    for (const instruction of fn.instructions) {
      if (instruction.target) {
        const target = fn.labels.get(instruction.target);
        if (target === undefined) {
          diagnostics.push(makeDiagnostic('ASM004', instruction.line, instruction.column, `Unknown label ${instruction.target}.`));
        } else {
          instruction.targetPc = target;
        }
      }
    }
    functions.push(fn);
  };

  const parseInstruction = (mnemonic: string, rest: string, line: number, column: number) => {
    if (!current) {
      diagnostics.push(makeDiagnostic('ASM001', line, column, 'Instruction outside a function.'));
      return;
    }
    if (!OPCODES.has(mnemonic)) {
      diagnostics.push(makeDiagnostic('ASM002', line, column, `Unknown opcode ${mnemonic}.`));
      return;
    }
    const instruction: AsmInstruction = {
      pc: current.instructions.length,
      opcode: mnemonic,
      operands: [],
      dest: null,
      name: null,
      args: [],
      label: null,
      target: null,
      targetPc: null,
      line,
      column,
      text: `${mnemonic}${rest ? ` ${rest}` : ''}`,
      tacId: null,
      sourceLine: null,
      sourceColumn: null,
    };
    const parts = splitTopLevel(rest);
    const operandAt = (index: number) => requireOperand(parts[index], line, column, diagnostics);
    if (mnemonic === 'LDI') {
      const dest = operandAt(0);
      const source = operandAt(1);
      if (dest) instruction.operands.push(dest);
      if (source) instruction.operands.push(source);
    } else if (mnemonic === 'MOV' || mnemonic === 'WIDEN') {
      const dest = operandAt(0);
      const source = operandAt(1);
      if (dest) instruction.operands.push(dest);
      if (source) instruction.operands.push(source);
    } else if (mnemonic === 'LDG' || mnemonic === 'LDS') {
      const dest = operandAt(0);
      const source = operandAt(1);
      if (dest) instruction.operands.push(dest);
      if (source) instruction.operands.push(source);
    } else if (mnemonic === 'STG' || mnemonic === 'STS') {
      const target = operandAt(0);
      const source = operandAt(1);
      if (target) instruction.operands.push(target);
      if (source) instruction.operands.push(source);
    } else if (BINARY.has(mnemonic)) {
      const dest = operandAt(0);
      const left = operandAt(1);
      const right = operandAt(2);
      if (dest) instruction.operands.push(dest);
      if (left) instruction.operands.push(left);
      if (right) instruction.operands.push(right);
    } else if (UNARY.has(mnemonic)) {
      const dest = operandAt(0);
      const source = operandAt(1);
      if (dest) instruction.operands.push(dest);
      if (source) instruction.operands.push(source);
    } else if (mnemonic === 'JMP') {
      instruction.target = parts[0]?.trim() ?? '';
    } else if (mnemonic === 'JZ' || mnemonic === 'JNZ') {
      const cond = operandAt(0);
      if (cond) instruction.operands.push(cond);
      instruction.target = parts[1]?.trim() ?? '';
    } else if (mnemonic === 'CALL' || mnemonic === 'CALLV') {
      const offset = mnemonic === 'CALL' ? 1 : 0;
      if (mnemonic === 'CALL') instruction.dest = operandAt(0);
      instruction.name = parts[offset]?.trim() ?? '';
      instruction.args = parseOperandList(parts[offset + 1] ?? '[]', line, column, diagnostics);
    } else if (mnemonic === 'HOST' || mnemonic === 'HOSTV') {
      const offset = mnemonic === 'HOST' ? 1 : 0;
      if (mnemonic === 'HOST') instruction.dest = operandAt(0);
      instruction.name = parts[offset]?.trim() ?? '';
      instruction.args = parseOperandList(parts[offset + 1] ?? '[]', line, column, diagnostics);
    } else if (mnemonic === 'RET') {
      const value = operandAt(0);
      if (value) instruction.operands.push(value);
    } else if (mnemonic === 'RETV' || mnemonic === 'POP_H') {
      // no operands
    } else if (mnemonic === 'PUSH_H') {
      instruction.target = parts[0]?.trim() ?? '';
    } else if (mnemonic === 'GET_ERR' || mnemonic === 'READ_FRAME' || mnemonic === 'READ_TIME') {
      const dest = operandAt(0);
      if (dest) instruction.operands.push(dest);
    } else if (mnemonic === 'THROW') {
      const value = operandAt(0);
      if (value) instruction.operands.push(value);
    }
    current.instructions.push(instruction);
  };

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lineIndex + 1;
    const raw = lines[lineIndex] ?? '';
    const stripped = stripComment(raw).trim();
    if (stripped.length === 0) continue;
    if (current) {
      if (stripped === '.end') {
        finishFunction();
        continue;
      }
      if (stripped.startsWith('.param ')) {
        const parts = stripped.split(/\s+/);
        const index = Number(parts[1]);
        const type = parseType(parts[2] ?? '');
        if (!Number.isInteger(index) || !type) diagnostics.push(makeDiagnostic('ASM005', line, 1, 'Malformed .param row.'));
        else current.paramRows.set(index, type);
        continue;
      }
      if (stripped.startsWith('.slot ')) {
        const parts = stripped.split(/\s+/);
        const index = Number(parts[1]);
        const type = parseType(parts[2] ?? '');
        if (!Number.isInteger(index) || !type) diagnostics.push(makeDiagnostic('ASM005', line, 1, 'Malformed .slot row.'));
        else current.slotRows.set(index, type);
        continue;
      }
      const labelMatch = /^([A-Za-z_][A-Za-z0-9_]*):(.*)$/.exec(stripped);
      if (labelMatch) {
        const name = labelMatch[1] as string;
        if (current.labels.has(name)) diagnostics.push(makeDiagnostic('ASM004', line, 1, `Duplicate label ${name}.`));
        current.labels.set(name, current.instructions.length);
        const remainder = (labelMatch[2] ?? '').trim();
        if (remainder.length > 0) {
          const before = current.instructions.length;
          const [mnemonic, rest] = splitHead(remainder);
          parseInstruction(mnemonic, rest, line, 1);
          const added = current.instructions[before];
          if (added) attachDebug(added, raw);
        }
        continue;
      }
      const before = current.instructions.length;
      const [mnemonic, rest] = splitHead(stripped);
      parseInstruction(mnemonic, rest, line, 1);
      const added = current.instructions[before];
      if (added) attachDebug(added, raw);
      continue;
    }

    if (stripped.startsWith('.pcasm')) {
      const parts = stripped.split(/\s+/);
      if (stage !== 0) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.pcasm must appear exactly once at the start.'));
      if (parts[1] !== '1') diagnostics.push(makeDiagnostic('ASM001', line, 1, 'Only .pcasm 1 is accepted.'));
      versionSeen = true;
      stage = 1;
      continue;
    }
    if (!versionSeen) {
      diagnostics.push(makeDiagnostic('ASM001', line, 1, 'The first directive must be .pcasm 1.'));
      versionSeen = true;
    }
    if (stripped.startsWith('.canvas ')) {
      if (stage !== 1) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.canvas must follow .pcasm exactly once.'));
      stage = 2;
      const parts = stripped.split(/\s+/);
      const width = Number(parts[1]);
      const height = Number(parts[2]);
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || width > 4096 || height < 1 || height > 4096) {
        diagnostics.push(makeDiagnostic('ASM001', line, 1, 'Canvas dimensions must be integers in 1..4096.'));
      } else canvas = { width, height };
      canvasSeen = true;
      continue;
    }
    if (stripped.startsWith('.globals ')) {
      if (stage !== 2) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.globals must follow .canvas exactly once.'));
      stage = 3;
      globalsCount = Number(stripped.split(/\s+/)[1]);
      continue;
    }
    if (stripped.startsWith('.global ')) {
      if (stage !== 3) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.global rows must immediately follow .globals.'));
      const parts = stripped.split(/\s+/);
      const index = Number(parts[1]);
      const type = parseType(parts[2] ?? '');
      if (!Number.isInteger(index) || !type || type === 'void') {
        diagnostics.push(makeDiagnostic('ASM003', line, 1, 'Malformed .global row.'));
      } else globals.set(index, type);
      continue;
    }
    if (stripped.startsWith('.entry ')) {
      if (stage !== 3) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.entry must follow the global rows exactly once.'));
      stage = 4;
      entry = stripped.split(/\s+/)[1] ?? '';
      entrySeen = true;
      continue;
    }
    if (stripped.startsWith('.render ')) {
      if (stage !== 4) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.render must follow .entry exactly once.'));
      stage = 5;
      render = stripped.split(/\s+/)[1] ?? 'none';
      if (render === 'none') render = null;
      renderSeen = true;
      continue;
    }
    if (stripped.startsWith('.const ')) {
      if (stage !== 5 && stage !== 6) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.const rows must follow .render and precede functions.'));
      stage = 6;
      const match = /^\.const\s+(\S+)\s+(\S+)\s+(.+)$/.exec(stripped);
      if (!match) {
        diagnostics.push(makeDiagnostic('ASM010', line, 1, 'Malformed .const row.'));
        continue;
      }
      const id = match[1] as string;
      const type = parseType(match[2] as string);
      if (!type || type === 'void') {
        diagnostics.push(makeDiagnostic('ASM010', line, 1, `Invalid constant type for ${id}.`));
        continue;
      }
      if (!/^c\d+$/.test(id)) diagnostics.push(makeDiagnostic('ASM010', line, 1, `Constant ID ${id} must match c<digits>.`));
      if (constants.has(id)) diagnostics.push(makeDiagnostic('ASM004', line, 1, `Duplicate constant ${id}.`));
      const value = parseConstantValue(match[3] as string, type, line, 1, diagnostics);
      if (value !== null) constants.set(id, { id, type, value });
      continue;
    }
    if (stripped.startsWith('.func ')) {
      if (stage < 5) diagnostics.push(makeDiagnostic('ASM001', line, 1, '.func may not appear before the header directives.'));
      stage = 7;
      functionsStarted = true;
      const rest = stripped.slice('.func '.length);
      const signature = /^([A-Za-z_][A-Za-z0-9_]*)\s+params=(\d+)\s+slots=(\d+)\s+ret=(\w+)$/.exec(rest);
      if (!signature) {
        diagnostics.push(makeDiagnostic('ASM005', line, 1, 'Malformed .func signature.'));
        continue;
      }
      const ret = parseType(signature[4] as string);
      if (!ret) {
        diagnostics.push(makeDiagnostic('ASM005', line, 1, 'Invalid return type.'));
        continue;
      }
      current = {
        name: signature[1] as string,
        paramsCount: Number(signature[2]),
        slotsCount: Number(signature[3]),
        returnType: ret,
        paramRows: new Map(),
        slotRows: new Map(),
        instructions: [],
        labels: new Map(),
        line,
      };
      continue;
    }
    diagnostics.push(makeDiagnostic('ASM001', line, 1, `Unrecognised directive or line: ${stripped}`));
  }
  if (current) {
    diagnostics.push(makeDiagnostic('ASM001', current.line, 1, `Function ${current.name} is missing .end.`));
    finishFunction();
  }
  if (!versionSeen) diagnostics.push(makeDiagnostic('ASM001', 1, 1, 'Missing .pcasm 1 header.'));
  if (!canvasSeen) diagnostics.push(makeDiagnostic('ASM001', 1, 1, 'Missing .canvas directive.'));
  if (globalsCount < 0) diagnostics.push(makeDiagnostic('ASM001', 1, 1, 'Missing .globals directive.'));
  if (globals.size !== globalsCount) {
    diagnostics.push(makeDiagnostic('ASM003', 1, 1, `Declared ${globalsCount} global(s) but found ${globals.size} .global row(s).`));
  }
  for (let index = 0; index < globalsCount; index += 1) {
    if (!globals.has(index)) diagnostics.push(makeDiagnostic('ASM003', 1, 1, `Missing .global ${index}.`));
  }
  if (!entrySeen) diagnostics.push(makeDiagnostic('ASM001', 1, 1, 'Missing .entry directive.'));
  if (!renderSeen) diagnostics.push(makeDiagnostic('ASM001', 1, 1, 'Missing .render directive.'));
  if (functionsStarted && functions.length === 0 && diagnostics.length === 0) {
    diagnostics.push(makeDiagnostic('ASM005', 1, 1, 'No function was declared.'));
  }
  if (entry && !functionNames.has(entry)) diagnostics.push(makeDiagnostic('ASM005', 1, 1, `.entry ${entry} is not a declared function.`));
  if (render && !functionNames.has(render)) diagnostics.push(makeDiagnostic('ASM005', 1, 1, `.render ${render} is not a declared function.`));

  const debugMap: DebugMapEntry[] = [];
  const asmFunctions: AsmFunction[] = functions.map((fn) => {
    for (const instruction of fn.instructions) {
      debugMap.push({
        functionName: fn.name,
        pc: instruction.pc,
        assemblyLine: instruction.line,
        tacId: instruction.tacId,
        sourceLine: instruction.sourceLine,
        sourceColumn: instruction.sourceColumn,
      });
    }
    return {
      name: fn.name,
      params: ([] as SemanticType[]).concat(
        Array.from({ length: fn.paramsCount }, (_unused, index) => fn.paramRows.get(index) ?? 'int'),
      ),
      slots: Array.from({ length: fn.slotsCount }, (_unused, index) =>
        index < fn.paramsCount ? fn.paramRows.get(index) ?? 'int' : fn.slotRows.get(index) ?? 'int',
      ),
      returnType: fn.returnType,
      entry: 0,
      instructions: fn.instructions,
      labels: Object.fromEntries(fn.labels),
      paramTypes: Array.from({ length: fn.paramsCount }, (_unused, index) => fn.paramRows.get(index) ?? 'int'),
    };
  });
  const program: AssembledProgram = {
    version: 1,
    canvas,
    globals: [...globals.entries()].sort(([a], [b]) => a - b).map(([index, type]) => ({ index, type })),
    constants: [...constants.values()].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1))),
    functions: asmFunctions,
    entry,
    render,
    debugMap,
    text,
    textHash: sha256(text),
  };
  const verifier = verifyAssembled(program);
  diagnostics.push(...verifier.diagnostics);
  return {
    status: diagnostics.length > 0 ? 'error' : 'ok',
    program: diagnostics.length > 0 ? null : program,
    text,
    diagnostics,
    stats: {
      functions: asmFunctions.length,
      instructions: asmFunctions.reduce((sum, fn) => sum + fn.instructions.length, 0),
      constants: constants.size,
      labels: asmFunctions.reduce((sum, fn) => sum + Object.keys(fn.labels).length, 0),
      globals: globals.size,
    },
    verifier: { status: verifier.status, checks: verifier.checks },
  };
}
