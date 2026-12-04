import type { IRProgram } from '../icg/tac.ts';
import {
  ALLOCATABLE_REGISTERS,
  RESERVED_REGISTER,
  SCRATCH_REGISTERS,
  type FunctionAllocation,
  type FunctionInterference,
  type FunctionLiveness,
  type RegisterDescriptor,
  type RegisterName,
  type TempLocation,
} from './model.ts';

export function allocateRegisters(
  program: IRProgram,
  interference: FunctionInterference[],
  liveness: FunctionLiveness[],
  allocatableCount: number,
): FunctionAllocation[] {
  const available = ALLOCATABLE_REGISTERS.slice(0, allocatableCount);
  const results: FunctionAllocation[] = [];
  for (const graph of interference) {
    const fn = program.functions.find((candidate) => candidate.id === graph.functionId);
    const live = liveness.find((candidate) => candidate.functionId === graph.functionId);
    if (!fn || !live) continue;
    const neighbourMap = new Map<string, Set<string>>();
    for (const node of graph.nodes) neighbourMap.set(node.tempId, new Set());
    for (const edge of graph.edges) {
      neighbourMap.get(edge.a)?.add(edge.b);
      neighbourMap.get(edge.b)?.add(edge.a);
    }
    const order = [...graph.nodes].sort((a, b) =>
      a.degree === b.degree ? a.tempId.localeCompare(b.tempId) : b.degree - a.degree,
    );
    const assignments: Record<string, TempLocation> = {};
    const steps: FunctionAllocation['order'] = [];
    let spillOrdinal = 0;
    for (const node of order) {
      const neighbours = [...(neighbourMap.get(node.tempId) ?? new Set())].sort();
      const blocked = new Set<RegisterName>();
      for (const neighbour of neighbours) {
        const location = assignments[neighbour];
        if (location?.kind === 'register') blocked.add(location.register);
      }
      const chosenRegister = available.find((register) => !blocked.has(register));
      const chosen: TempLocation = chosenRegister
        ? { kind: 'register', register: chosenRegister }
        : {
            kind: 'spill',
            slotIndex: fn.params.length + fn.locals.length + spillOrdinal++,
          };
      assignments[node.tempId] = chosen;
      steps.push({
        tempId: node.tempId,
        degree: node.degree,
        neighbours,
        blockedRegisters: [...blocked].sort(),
        candidateRegisters: [...available],
        chosen,
        reason: chosenRegister
          ? `First free allocatable register after ${blocked.size} blocked neighbour register(s).`
          : 'All allocatable registers are blocked by interfering neighbours; assigned the next spill slot.',
      });
    }

    const spilledTempIds = Object.keys(assignments)
      .filter((tempId) => assignments[tempId]?.kind === 'spill')
      .sort();
    const registerTemps = new Map<RegisterName, string[]>();
    for (const register of [...ALLOCATABLE_REGISTERS, ...SCRATCH_REGISTERS, RESERVED_REGISTER]) {
      registerTemps.set(register, []);
    }
    for (const [tempId, location] of Object.entries(assignments)) {
      if (location.kind === 'register') registerTemps.get(location.register)?.push(tempId);
    }
    const registers: RegisterDescriptor[] = [
      ...ALLOCATABLE_REGISTERS.map((register) => ({
        register,
        tempIds: (registerTemps.get(register) ?? []).sort(),
        role: 'allocatable' as const,
      })),
      ...SCRATCH_REGISTERS.map((register) => ({
        register,
        tempIds: [],
        role: 'scratch' as const,
      })),
      {
        register: RESERVED_REGISTER,
        tempIds: [],
        role: 'reserved' as const,
      },
    ];

    const conflicts: string[] = [];
    for (const edge of graph.edges) {
      const left = assignments[edge.a];
      const right = assignments[edge.b];
      if (!left || !right) continue;
      if (left.kind === 'register' && right.kind === 'register' && left.register === right.register) {
        conflicts.push(`${edge.a} and ${edge.b} both use ${left.register}`);
      }
      if (left.kind === 'spill' && right.kind === 'spill' && left.slotIndex === right.slotIndex) {
        conflicts.push(`${edge.a} and ${edge.b} share spill S${left.slotIndex}`);
      }
    }
    const allAssigned = graph.nodes.every((node) => Boolean(assignments[node.tempId]));
    results.push({
      functionId: graph.functionId,
      functionName: graph.functionName,
      allocatableRegisters: [...available],
      assignments,
      order: steps,
      registers,
      spilledTempIds,
      conflicts,
      verified: conflicts.length === 0 && allAssigned && graph.verified,
    });
    void live;
  }
  return results;
}
