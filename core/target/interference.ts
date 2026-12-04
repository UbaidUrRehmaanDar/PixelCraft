import type { IRFunction, Operand, TacInstruction } from '../icg/tac.ts';
import type { SemanticType } from '../semantic/types.ts';
import type {
  FunctionInterference,
  FunctionLiveness,
  InterferenceEdge,
  InterferenceNode,
} from './model.ts';

function addOperandType(map: Map<string, SemanticType>, operand: Operand | null | undefined): void {
  if (operand?.kind === 'temp') map.set(operand.id, operand.type);
}

function collectTempTypes(fn: IRFunction): Map<string, SemanticType> {
  const types = new Map<string, SemanticType>();
  const scan = (instruction: TacInstruction) => {
    if ('dst' in instruction && instruction.dst) types.set(instruction.dst.id, instruction.dst.type);
    switch (instruction.op) {
      case 'MOVE':
      case 'STORE_SLOT':
        addOperandType(types, instruction.src);
        break;
      case 'BIN':
        addOperandType(types, instruction.left);
        addOperandType(types, instruction.right);
        break;
      case 'UN':
        addOperandType(types, instruction.operand);
        break;
      case 'BR_TRUE':
      case 'BR_FALSE':
        addOperandType(types, instruction.cond);
        break;
      case 'CALL':
      case 'HOST':
        for (const arg of instruction.args) addOperandType(types, arg);
        break;
      case 'RET':
        addOperandType(types, instruction.value);
        break;
      case 'THROW':
        addOperandType(types, instruction.value);
        break;
      default:
        break;
    }
  };
  for (const instruction of fn.instructions) scan(instruction);
  return types;
}

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

/**
 * Conservative interference graph: every def interferes with every temp live
 * after it, and operands read together interfere. This is intentionally
 * may-interference; later correct execution may have fewer simultaneous values.
 */
export function buildInterference(
  functions: IRFunction[],
  liveness: FunctionLiveness[],
): FunctionInterference[] {
  const results: FunctionInterference[] = [];
  for (const live of liveness) {
    const fn = functions.find((candidate) => candidate.id === live.functionId);
    if (!fn) continue;
    const types = collectTempTypes(fn);
    const edges = new Map<string, InterferenceEdge>();
    const addEdge = (a: string, b: string, reason: InterferenceEdge['reason']) => {
      if (a === b) return;
      const key = edgeKey(a, b);
      const existing = edges.get(key);
      if (existing) {
        if (reason === 'read-together') existing.reason = 'read-together';
        return;
      }
      edges.set(key, { a, b, reason });
    };
    for (const row of live.instructions) {
      for (const definition of row.defs) {
        for (const other of row.liveAfter) addEdge(definition, other, 'simultaneously-live');
      }
      for (let i = 0; i < row.uses.length; i += 1) {
        for (let j = i + 1; j < row.uses.length; j += 1) {
          addEdge(row.uses[i] as string, row.uses[j] as string, 'read-together');
        }
      }
    }
    const nodeIds = new Set<string>(types.keys());
    for (const edge of edges.values()) {
      nodeIds.add(edge.a);
      nodeIds.add(edge.b);
    }
    const degree = new Map<string, number>();
    for (const id of nodeIds) degree.set(id, 0);
    for (const edge of edges.values()) {
      degree.set(edge.a, (degree.get(edge.a) ?? 0) + 1);
      degree.set(edge.b, (degree.get(edge.b) ?? 0) + 1);
    }
    const nodes: InterferenceNode[] = [...nodeIds]
      .sort()
      .map((tempId) => ({
        tempId,
        type: types.get(tempId) ?? 'int',
        degree: degree.get(tempId) ?? 0,
      }));
    const sortedEdges = [...edges.values()].sort((a, b) =>
      a.a === b.a ? a.b.localeCompare(b.b) : a.a.localeCompare(b.a),
    );
    const verified =
      sortedEdges.every((edge) => edge.a !== edge.b && nodeIds.has(edge.a) && nodeIds.has(edge.b));
    results.push({
      functionId: live.functionId,
      functionName: live.functionName,
      nodes,
      edges: sortedEdges,
      verified,
    });
  }
  return results;
}
