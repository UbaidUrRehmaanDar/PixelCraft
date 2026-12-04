import { EPSILON, type Grammar, type GrammarProduction, type GrammarSymbol } from './model.ts';

export interface DerivationWitness {
  terminalString: string;
  derivations: string[][];
}

export interface AmbiguityResult {
  status: 'witness' | 'no-witness' | 'inconclusive';
  witness: DerivationWitness | null;
  explored: number;
  maxLength: number;
  maxDepth: number;
  note: string;
}

interface Frontier {
  form: GrammarSymbol[];
  sequence: number[];
  terminalCount: number;
}

function formatProduction(production: GrammarProduction): string {
  return `P${production.id} ${production.lhs} → ${
    production.rhs.map((symbol) => symbol.name).join(' ') || EPSILON
  }`;
}

/**
 * Bounded leftmost-derivation search for two distinct production sequences
 * yielding the same terminal string. This is evidence of ambiguity for the
 * reported string; absence of a witness is not proof of unambiguity.
 */
export function findAmbiguityWitness(
  grammar: Grammar,
  maxLength = 6,
  maxDepth = 9,
  maxStates = 30_000,
): AmbiguityResult {
  const byLhs = new Map<string, GrammarProduction[]>();
  for (const production of grammar.productions) {
    const list = byLhs.get(production.lhs) ?? [];
    list.push(production);
    byLhs.set(production.lhs, list);
  }
  const seen = new Map<string, { sequence: number[]; rendered: string[] }>();
  const queue: Frontier[] = [{ form: [{ kind: 'nonterminal', name: grammar.start }], sequence: [], terminalCount: 0 }];
  let explored = 0;
  let head = 0;

  while (head < queue.length) {
    if (explored >= maxStates) {
      return {
        status: 'inconclusive',
        witness: null,
        explored,
        maxLength,
        maxDepth,
        note: 'Search limit reached; no conclusion about ambiguity.',
      };
    }
    const current = queue[head];
    head += 1;
    explored += 1;

    const nonterminalIndex = current.form.findIndex(
      (symbol) => symbol.kind === 'nonterminal',
    );
    if (nonterminalIndex === -1) {
      const terminalString = current.form.map((symbol) => symbol.name).join(' ');
      if (terminalString.length > 0 || current.form.length > 0) {
        const existing = seen.get(terminalString);
        if (existing && existing.sequence.join(',') !== current.sequence.join(',')) {
          return {
            status: 'witness',
            witness: {
              terminalString,
              derivations: [
                existing.sequence.map((id) => formatProduction(grammar.productions[id])),
                current.sequence.map((id) => formatProduction(grammar.productions[id])),
              ],
            },
            explored,
            maxLength,
            maxDepth,
            note: 'Two distinct leftmost derivations produce the same terminal string.',
          };
        }
        if (!existing) {
          seen.set(terminalString, {
            sequence: current.sequence,
            rendered: current.form.map((symbol) => symbol.name),
          });
        }
      }
      continue;
    }

    if (current.sequence.length >= maxDepth) continue;
    const nonterminal = current.form[nonterminalIndex];
    for (const production of byLhs.get(nonterminal.name) ?? []) {
      const nextForm = [
        ...current.form.slice(0, nonterminalIndex),
        ...production.rhs,
        ...current.form.slice(nonterminalIndex + 1),
      ];
      const terminalCount =
        current.form
          .slice(0, nonterminalIndex)
          .filter((symbol) => symbol.kind === 'terminal').length +
        production.rhs.filter((symbol) => symbol.kind === 'terminal').length;
      if (terminalCount > maxLength) continue;
      if (nextForm.length > maxLength * 3 + 2) continue;
      queue.push({
        form: nextForm,
        sequence: [...current.sequence, production.id],
        terminalCount,
      });
    }
  }

  return {
    status: 'no-witness',
    witness: null,
    explored,
    maxLength,
    maxDepth,
    note: `No witness within ${maxDepth} derivation steps and terminal strings up to length ${maxLength}. This is not proof of unambiguity.`,
  };
}
