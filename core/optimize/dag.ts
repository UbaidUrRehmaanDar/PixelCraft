import { buildCfg } from '../icg/cfg.ts';
import type { IRProgram, Operand, TacInstruction } from '../icg/tac.ts';

export interface DagNode {
  id: string;
  label: string;
  op: string;
  children: string[];
  blockId: string;
  instructionId: string;
  reused: boolean;
}

export interface DagBlock {
  functionId: string;
  functionName: string;
  blockId: string;
  nodes: DagNode[];
  labels: Array<{ name: string; nodeId: string }>;
  rows: Array<{ instructionId: string; text: string; nodeId: string | null; reused: boolean }>;
}

function valueText(value: number | string | boolean): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'boolean') return String(value);
  if (Object.is(value, -0)) return '-0';
  return String(value);
}

function operandText(operand: Operand): string {
  if (operand.kind === 'temp') return operand.id;
  if (operand.kind === 'slot') return operand.slot.name;
  return valueText(operand.value);
}

/**
 * Real per-basic-block DAG. Leaves are literals/slots; operation nodes are
 * interned by opcode, type and ordered child nodes. Variable labels are updated
 * on stores; calls clear all slot labels because a call may mutate globals.
 */
export function buildDag(program: IRProgram): DagBlock[] {
  const cfg = buildCfg(program);
  const result: DagBlock[] = [];
  for (const functionCfg of cfg.functions) {
    const fn = program.functions.find((candidate) => candidate.id === functionCfg.functionId);
    if (!fn) continue;
    for (const block of functionCfg.blocks) {
      if (block.instructionIds.length > 20 || block.end - block.start > 60) continue;
      const nodes: DagNode[] = [];
      const nodeById = new Map<string, DagNode>();
      const intern = (key: string, label: string, op: string, children: string[], instruction: TacInstruction) => {
        if (nodeById.has(key)) {
          const existing = nodeById.get(key) as DagNode;
          existing.reused = true;
          return existing;
        }
        const node: DagNode = {
          id: `n${nodes.length + 1}`,
          label,
          op,
          children,
          blockId: block.id,
          instructionId: instruction.id,
          reused: false,
        };
        nodes.push(node);
        nodeById.set(key, node);
        return node;
      };
      const leaf = (operand: Operand, instruction: TacInstruction): DagNode => {
        if (operand.kind === 'imm') {
          return intern(
            `imm:${operand.type}:${operand.kind === 'imm' ? valueText(operand.value) : ''}`,
            valueText(operand.value),
            'leaf',
            [],
            instruction,
          );
        }
        if (operand.kind === 'slot') {
          return intern(`slot:${operand.slot.id}`, operand.slot.name, 'leaf', [], instruction);
        }
        return intern(`temp:${operand.id}`, operand.id, 'leaf', [], instruction);
      };
      const tempToNode = new Map<string, DagNode>();
      const slotLabel = new Map<string, DagNode>();
      const rows: DagBlock['rows'] = [];
      for (let index = block.start; index <= block.end; index += 1) {
        const instruction = fn.instructions[index];
        if (!instruction) continue;
        if (
          instruction.op === 'LABEL' ||
          instruction.op === 'JMP' ||
          instruction.op === 'BR_TRUE' ||
          instruction.op === 'BR_FALSE' ||
          instruction.op === 'RET' ||
          instruction.op === 'THROW'
        ) {
          rows.push({
            instructionId: instruction.id,
            text: instruction.op,
            nodeId: null,
            reused: false,
          });
          continue;
        }
        if (instruction.op === 'CALL') {
          slotLabel.clear();
          if (instruction.dst) {
            const node = intern(
              `call:${instruction.id}`,
              `call ${instruction.functionName}`,
              'call',
              [],
              instruction,
            );
            tempToNode.set(instruction.dst.id, node);
            rows.push({ instructionId: instruction.id, text: `call ${instruction.functionName}`, nodeId: node.id, reused: false });
          } else {
            rows.push({ instructionId: instruction.id, text: `call ${instruction.functionName}`, nodeId: null, reused: false });
          }
          continue;
        }
        if (instruction.op === 'HOST') {
          rows.push({ instructionId: instruction.id, text: `host ${instruction.builtin}`, nodeId: null, reused: false });
          continue;
        }
        if (instruction.op === 'CONST') {
          const node = leaf(instruction.src, instruction);
          tempToNode.set(instruction.dst.id, node);
          rows.push({
            instructionId: instruction.id,
            text: `${instruction.dst.id} = ${valueText(instruction.src.value)}`,
            nodeId: node.id,
            reused: node.reused,
          });
          continue;
        }
        if (instruction.op === 'LOAD_SLOT') {
          const node = slotLabel.get(instruction.slot.id) ?? leaf({ kind: 'slot', slot: instruction.slot }, instruction);
          tempToNode.set(instruction.dst.id, node);
          rows.push({
            instructionId: instruction.id,
            text: `${instruction.dst.id} = ${instruction.slot.name}`,
            nodeId: node.id,
            reused: node.reused,
          });
          continue;
        }
        if (instruction.op === 'STORE_SLOT') {
          const node =
            instruction.src.kind === 'temp'
              ? tempToNode.get(instruction.src.id) ?? leaf(instruction.src, instruction)
              : leaf(instruction.src, instruction);
          slotLabel.set(instruction.slot.id, node);
          rows.push({
            instructionId: instruction.id,
            text: `${instruction.slot.name} = ${operandText(instruction.src)}`,
            nodeId: node.id,
            reused: node.reused,
          });
          continue;
        }
        if (instruction.op === 'MOVE') {
          const node =
            instruction.src.kind === 'temp'
              ? tempToNode.get(instruction.src.id) ?? leaf(instruction.src, instruction)
              : leaf(instruction.src, instruction);
          tempToNode.set(instruction.dst.id, node);
          rows.push({
            instructionId: instruction.id,
            text: `${instruction.dst.id} = ${operandText(instruction.src)}`,
            nodeId: node.id,
            reused: node.reused,
          });
          continue;
        }
        if (instruction.op === 'BIN' || instruction.op === 'UN') {
          const children =
            instruction.op === 'BIN'
              ? [operandNode(instruction.left), operandNode(instruction.right)]
              : [operandNode(instruction.operand)];
          const key =
            instruction.op === 'BIN'
              ? `bin:${instruction.operator}:${instruction.resultType}:${children[0]?.id}:${children[1]?.id}`
              : `un:${instruction.operator}:${instruction.resultType}:${children[0]?.id}`;
          const text =
            instruction.op === 'BIN'
              ? `${operandText(instruction.left)} ${instruction.operator} ${operandText(instruction.right)}`
              : `${instruction.operator}${operandText(instruction.operand)}`;
          const node = intern(key, text, instruction.op === 'BIN' ? instruction.operator : `unary ${instruction.operator}`, children.map((child) => child.id), instruction);
          tempToNode.set(instruction.dst.id, node);
          rows.push({
            instructionId: instruction.id,
            text: `${instruction.dst.id} = ${text}`,
            nodeId: node.id,
            reused: node.reused,
          });
          continue;
        }
        rows.push({ instructionId: instruction.id, text: instruction.op, nodeId: null, reused: false });

        function operandNode(operand: Operand): DagNode {
          if (operand.kind === 'temp') return tempToNode.get(operand.id) ?? leaf(operand, instruction);
          if (operand.kind === 'slot') return slotLabel.get(operand.slot.id) ?? leaf(operand, instruction);
          return leaf(operand, instruction);
        }
      }
      result.push({
        functionId: functionCfg.functionId,
        functionName: functionCfg.functionName,
        blockId: block.id,
        nodes,
        labels: [...slotLabel.entries()].map(([name, node]) => ({ name, nodeId: node.id })),
        rows,
      });
    }
  }
  return result;
}
