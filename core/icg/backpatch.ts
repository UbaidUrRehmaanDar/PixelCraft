import type { BackpatchEvent, TacInstruction } from './tac.ts';

export interface PatchReference {
  instructionId: string;
  field: 'target';
}

export interface BackpatchList {
  id: number;
  refs: readonly PatchReference[];
}

export class BackpatchError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'BackpatchError';
  }
}

/**
 * Real list-based backpatching. `backpatch` mutates the instruction target in
 * place and records every patch; a second patch or an unresolved list is an
 * ICG001 error, never silently ignored.
 */
export class Backpatcher {
  readonly #instructions: Map<string, TacInstruction>;
  readonly #lists = new Map<number, BackpatchList>();
  readonly #events: BackpatchEvent[] = [];
  #nextList = 1;

  constructor(instructions: Map<string, TacInstruction>) {
    this.#instructions = instructions;
  }

  get events(): readonly BackpatchEvent[] {
    return this.#events;
  }

  makelist(instructionId: string, field: PatchReference['field'] = 'target'): BackpatchList {
    const list: BackpatchList = {
      id: this.#nextList,
      refs: [{ instructionId, field }],
    };
    this.#nextList += 1;
    this.#lists.set(list.id, list);
    this.#events.push({
      kind: 'makelist',
      listId: list.id,
      detail: `made list L${list.id} from ${instructionId}`,
    });
    return list;
  }

  merge(left: BackpatchList, right: BackpatchList): BackpatchList {
    const ids = new Set<number>();
    const refs: PatchReference[] = [];
    for (const list of [left, right]) {
      if (ids.has(list.id)) continue;
      ids.add(list.id);
      for (const ref of list.refs) refs.push(ref);
    }
    const merged: BackpatchList = { id: this.#nextList, refs };
    this.#nextList += 1;
    this.#lists.set(merged.id, merged);
    this.#events.push({
      kind: 'merge',
      listId: merged.id,
      otherList: left.id,
      detail: `merged L${left.id} and L${right.id} into L${merged.id}`,
    });
    return merged;
  }

  backpatch(list: BackpatchList, label: string): number {
    let patched = 0;
    for (const ref of list.refs) {
      const instruction = this.#instructions.get(ref.instructionId);
      if (!instruction) {
        throw new BackpatchError('ICG001', `Missing instruction ${ref.instructionId} while patching L${list.id}`);
      }
      if (!('target' in instruction)) {
        throw new BackpatchError(
          'ICG001',
          `Instruction ${ref.instructionId} has no patchable target (L${list.id})`,
        );
      }
      if (instruction.target !== '?') {
        throw new BackpatchError(
          'ICG001',
          `Instruction ${ref.instructionId} was already patched to ${instruction.target}`,
        );
      }
      instruction.target = label;
      patched += 1;
    }
    this.#events.push({
      kind: 'patch',
      listId: list.id,
      label,
      patched,
      detail: `patched L${list.id} -> ${label} (${patched} instruction${patched === 1 ? '' : 's'})`,
    });
    return patched;
  }

  /** Called after generation; any '?' target is a real unresolved patch. */
  assertResolved(instructions: readonly TacInstruction[]): void {
    const unresolved = instructions.filter(
      (instruction) => 'target' in instruction && instruction.target === '?',
    );
    if (unresolved.length > 0) {
      throw new BackpatchError(
        'ICG001',
        `Unresolved backpatch target(s): ${unresolved.map((instruction) => instruction.id).join(', ')}`,
      );
    }
  }
}
