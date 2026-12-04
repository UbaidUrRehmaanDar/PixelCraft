import {
  END,
  EPSILON,
  type Grammar,
  type GrammarProduction,
  type GrammarSymbol,
} from './model.ts';

export interface NullableResult {
  nullable: Set<string>;
  iterations: Array<{ iteration: number; added: string[] }>;
  steps: string[];
}

export interface FirstFollowResult {
  nullable: Set<string>;
  first: Map<string, Set<string>>;
  follow: Map<string, Set<string>>;
  firstIterations: Array<{ iteration: number; changes: string[] }>;
  followIterations: Array<{ iteration: number; changes: string[] }>;
  firstSteps: string[];
  followSteps: string[];
}

const MAX_ITERATIONS = 100;

export function computeNullable(grammar: Grammar): NullableResult {
  const nullable = new Set<string>();
  const iterations: Array<{ iteration: number; added: string[] }> = [];
  const steps: string[] = [];

  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const added: string[] = [];
    for (const production of grammar.productions) {
      if (nullable.has(production.lhs)) continue;
      const allNullable = production.rhs.every(
        (symbol) => symbol.kind === 'nonterminal' && nullable.has(symbol.name),
      );
      if (allNullable) {
        nullable.add(production.lhs);
        added.push(production.lhs);
        steps.push(`A${iteration}: ${production.lhs} is nullable (${production.origin})`);
      }
    }
    iterations.push({ iteration, added });
    if (added.length === 0) break;
  }
  return { nullable, iterations, steps };
}

export function firstOfSequence(
  sequence: readonly GrammarSymbol[],
  nullable: ReadonlySet<string>,
  first: ReadonlyMap<string, ReadonlySet<string>>,
): { set: Set<string>; nullable: boolean } {
  const set = new Set<string>();
  for (const symbol of sequence) {
    if (symbol.kind === 'terminal') {
      set.add(symbol.name);
      return { set, nullable: false };
    }
    const symbolFirst = first.get(symbol.name) ?? new Set<string>();
    for (const terminal of symbolFirst) {
      if (terminal !== EPSILON) set.add(terminal);
    }
    if (!nullable.has(symbol.name)) return { set, nullable: false };
  }
  return { set, nullable: true };
}

export function computeFirstFollow(grammar: Grammar): FirstFollowResult {
  const nullableResult = computeNullable(grammar);
  const nullable = nullableResult.nullable;
  const first = new Map<string, Set<string>>();
  const follow = new Map<string, Set<string>>();
  for (const nonterminal of grammar.nonterminals) {
    first.set(nonterminal, new Set());
    follow.set(nonterminal, new Set());
  }

  const firstIterations: Array<{ iteration: number; changes: string[] }> = [];
  const firstSteps: string[] = [];
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const changes: string[] = [];
    for (const production of grammar.productions) {
      const target = first.get(production.lhs) as Set<string>;
      const result = firstOfSequence(production.rhs, nullable, first);
      for (const terminal of result.set) {
        if (!target.has(terminal)) {
          target.add(terminal);
          changes.push(`FIRST(${production.lhs}) += ${terminal}`);
          firstSteps.push(
            `I${iteration}: FIRST(${production.lhs}) += ${terminal}  [${production.origin}]`,
          );
        }
      }
      if (result.nullable && !target.has(EPSILON)) {
        target.add(EPSILON);
        changes.push(`FIRST(${production.lhs}) += ${EPSILON}`);
        firstSteps.push(`I${iteration}: FIRST(${production.lhs}) += ε  [${production.origin}]`);
      }
    }
    firstIterations.push({ iteration, changes });
    if (changes.length === 0) break;
  }

  (follow.get(grammar.start) as Set<string>).add(END);
  follow.set(grammar.start, follow.get(grammar.start) as Set<string>);

  const followIterations: Array<{ iteration: number; changes: string[] }> = [];
  const followSteps: string[] = [];
  for (let iteration = 1; iteration <= MAX_ITERATIONS; iteration += 1) {
    const changes: string[] = [];
    for (const production of grammar.productions) {
      const lhsFollow = follow.get(production.lhs) ?? new Set<string>();
      for (let index = 0; index < production.rhs.length; index += 1) {
        const symbol = production.rhs[index];
        if (symbol.kind !== 'nonterminal') continue;
        const beta = production.rhs.slice(index + 1);
        const betaFirst = firstOfSequence(beta, nullable, first);
        const target = follow.get(symbol.name) as Set<string>;
        for (const terminal of betaFirst.set) {
          if (!target.has(terminal)) {
            target.add(terminal);
            changes.push(`FOLLOW(${symbol.name}) += ${terminal}`);
            followSteps.push(
              `I${iteration}: FOLLOW(${symbol.name}) += ${terminal} from ${production.lhs} → …${symbol.name}β [${production.origin}]`,
            );
          }
        }
        if (betaFirst.nullable) {
          for (const terminal of lhsFollow) {
            if (!target.has(terminal)) {
              target.add(terminal);
              changes.push(`FOLLOW(${symbol.name}) += ${terminal}`);
              followSteps.push(
                `I${iteration}: FOLLOW(${symbol.name}) += ${terminal} because β is nullable and ${terminal} ∈ FOLLOW(${production.lhs})`,
              );
            }
          }
        }
      }
    }
    followIterations.push({ iteration, changes });
    if (changes.length === 0) break;
  }

  return {
    nullable,
    first,
    follow,
    firstIterations,
    followIterations,
    firstSteps,
    followSteps,
  };
}

export function setToSortedArray(set: ReadonlySet<string> | undefined): string[] {
  return [...(set ?? [])].sort((a, b) => {
    if (a === EPSILON) return 1;
    if (b === EPSILON) return -1;
    if (a === END) return 1;
    if (b === END) return -1;
    return a.localeCompare(b);
  });
}

export function formatSet(set: ReadonlySet<string> | undefined): string {
  const values = setToSortedArray(set);
  return `{ ${values.join(', ')} }`;
}

export function firstOfProduction(
  production: GrammarProduction,
  result: FirstFollowResult,
): { set: Set<string>; nullable: boolean } {
  return firstOfSequence(production.rhs, result.nullable, result.first);
}
