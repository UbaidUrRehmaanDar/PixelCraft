import {
  EPSILON,
  grammarToText,
  type Grammar,
  type GrammarProduction,
  type GrammarSymbol,
} from './model.ts';

export class GrammarTransformError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GrammarTransformError';
  }
}

export interface TransformResult {
  text: string;
  grammar: Grammar;
  steps: string[];
}

function rebuild(
  start: string,
  nonterminals: string[],
  productions: Array<{ lhs: string; rhs: GrammarSymbol[]; origin: string }>,
): Grammar {
  const updated: GrammarProduction[] = productions.map((production, index) => ({
    id: index,
    lhs: production.lhs,
    rhs: production.rhs,
    origin: production.origin,
  }));
  const byLhs = new Map<string, GrammarProduction[]>();
  const terminals: string[] = [];
  for (const production of updated) {
    const list = byLhs.get(production.lhs) ?? [];
    list.push(production);
    byLhs.set(production.lhs, list);
    for (const symbol of production.rhs) {
      if (symbol.kind === 'terminal' && !terminals.includes(symbol.name)) {
        terminals.push(symbol.name);
      }
    }
  }
  return {
    start,
    nonterminals,
    productions: updated,
    terminals,
    byLhs,
  };
}

function freshName(base: string, used: Set<string>): string {
  let name = `${base}'`;
  while (used.has(name)) name += "'";
  used.add(name);
  return name;
}

function cloneProductions(grammar: Grammar): Array<{ lhs: string; rhs: GrammarSymbol[]; origin: string }> {
  return grammar.productions.map((production) => ({
    lhs: production.lhs,
    rhs: [...production.rhs],
    origin: production.origin,
  }));
}

/** Standard direct+indirect left-recursion elimination with a bounded size cap. */
export function eliminateLeftRecursion(grammar: Grammar): TransformResult {
  const nonterminals = [...grammar.nonterminals];
  const used = new Set(nonterminals);
  const productions = cloneProductions(grammar);
  const steps: string[] = [];

  const forLhs = (lhs: string) =>
    productions.filter((production) => production.lhs === lhs);

  for (let i = 0; i < nonterminals.length; i += 1) {
    const ai = nonterminals[i];
    for (let j = 0; j < i; j += 1) {
      const aj = nonterminals[j];
      const replacements: Array<{ lhs: string; rhs: GrammarSymbol[]; origin: string }> = [];
      for (const production of forLhs(ai)) {
        if (production.rhs[0]?.kind === 'nonterminal' && production.rhs[0].name === aj) {
          for (const ajProduction of forLhs(aj)) {
            replacements.push({
              lhs: ai,
              rhs: [...ajProduction.rhs, ...production.rhs.slice(1)],
              origin: `${production.origin} + ${ajProduction.origin}`,
            });
          }
        } else {
          replacements.push(production);
        }
      }
      // Replace Ai productions in place.
      const others = productions.filter((production) => production.lhs !== ai);
      productions.length = 0;
      productions.push(...others, ...replacements);
      if (replacements.length !== forLhs(ai).length) {
        steps.push(`Substituted ${aj} at the start of ${ai} productions`);
      }
      if (productions.length > 400) {
        throw new GrammarTransformError('Transformation produced more than 400 productions; aborting.');
      }
    }

    const aiProductions = forLhs(ai);
    const recursive = aiProductions.filter(
      (production) => production.rhs[0]?.kind === 'nonterminal' && production.rhs[0].name === ai,
    );
    if (recursive.length === 0) continue;
    const beta = aiProductions.filter((production) => !recursive.includes(production));
    if (beta.length === 0) {
      throw new GrammarTransformError(
        `${ai} is left-recursive with no non-recursive alternative; removing the recursion would lose the language.`,
      );
    }
    const alphas = recursive.map((production) => production.rhs.slice(1));
    if (alphas.some((alpha) => alpha.length === 0)) {
      throw new GrammarTransformError(`${ai} has a self-loop ${ai} → ${ai}; no equivalence can be produced.`);
    }
    const prime = freshName(ai, used);
    const next: Array<{ lhs: string; rhs: GrammarSymbol[]; origin: string }> = [];
    for (const production of productions) {
      if (production.lhs === ai) continue;
      next.push(production);
    }
    for (const production of beta) {
      next.push({
        lhs: ai,
        rhs: [...production.rhs, { kind: 'nonterminal', name: prime }],
        origin: `left-recursion removal from ${production.origin}`,
      });
      next.push({
        lhs: ai,
        rhs: [...production.rhs],
        origin: `left-recursion removal from ${production.origin}`,
      });
    }
    for (const alpha of alphas) {
      next.push({
        lhs: prime,
        rhs: [...alpha, { kind: 'nonterminal', name: prime }],
        origin: `recursive tail of ${ai}`,
      });
    }
    next.push({ lhs: prime, rhs: [], origin: `ε for ${prime}` });
    productions.length = 0;
    productions.push(...next);
    nonterminals.push(prime);
    steps.push(`Eliminated direct left recursion in ${ai}; introduced ${prime}`);
    if (productions.length > 400) {
      throw new GrammarTransformError('Transformation produced more than 400 productions; aborting.');
    }
  }

  const result = rebuild(grammar.start, nonterminals, productions);
  return { text: grammarToText(result), grammar: result, steps };
}

function longestCommonPrefix(alternatives: GrammarSymbol[][]): GrammarSymbol[] {
  if (alternatives.length < 2) return [];
  const first = alternatives[0];
  let length = 0;
  while (length < first.length) {
    const symbol = first[length];
    if (
      !alternatives.every(
        (alternative) =>
          alternative.length > length &&
          alternative[length].kind === symbol.kind &&
          alternative[length].name === symbol.name,
      )
    ) {
      break;
    }
    length += 1;
  }
  return first.slice(0, length);
}

function symbolsKey(symbols: readonly GrammarSymbol[]): string {
  return symbols.map((symbol) => `${symbol.kind}:${symbol.name}`).join(' ');
}

export function leftFactor(grammar: Grammar): TransformResult {
  const nonterminals = [...grammar.nonterminals];
  const used = new Set(nonterminals);
  const productions = cloneProductions(grammar);
  const steps: string[] = [];
  let changed = true;
  let guard = 0;

  while (changed) {
    changed = false;
    guard += 1;
    if (guard > 100) {
      throw new GrammarTransformError('Left factoring did not converge within 100 rounds.');
    }
    for (const lhs of [...nonterminals]) {
      const alternatives = productions.filter((production) => production.lhs === lhs);
      if (alternatives.length < 2) continue;
      let best: GrammarSymbol[] = [];
      for (let i = 0; i < alternatives.length; i += 1) {
        for (let j = i + 1; j < alternatives.length; j += 1) {
          const prefix = longestCommonPrefix([
            alternatives[i].rhs,
            alternatives[j].rhs,
          ]);
          if (prefix.length > best.length) best = prefix;
        }
      }
      if (best.length === 0) continue;
      const prime = freshName(lhs, used);
      const factored = alternatives.filter(
        (production) =>
          production.rhs.length >= best.length &&
          symbolsKey(production.rhs.slice(0, best.length)) === symbolsKey(best),
      );
      const rest = alternatives.filter((production) => !factored.includes(production));
      const next: Array<{ lhs: string; rhs: GrammarSymbol[]; origin: string }> = [];
      for (const production of productions) {
        if (production.lhs === lhs) continue;
        next.push(production);
      }
      for (const production of rest) next.push(production);
      next.push({
        lhs,
        rhs: [...best, { kind: 'nonterminal', name: prime }],
        origin: `left-factored ${lhs}`,
      });
      for (const production of factored) {
        next.push({
          lhs: prime,
          rhs: production.rhs.slice(best.length),
          origin: `suffix after shared prefix for ${lhs}`,
        });
      }
      productions.length = 0;
      productions.push(...next);
      nonterminals.push(prime);
      steps.push(
        `Factored shared prefix (${best.map((symbol) => symbol.name).join(' ')}) from ${lhs}; introduced ${prime}`,
      );
      changed = true;
      break;
    }
  }

  if (steps.length === 0) {
    steps.push('No shared nonempty prefixes were found; grammar unchanged.');
  }
  const result = rebuild(grammar.start, nonterminals, productions);
  return { text: grammarToText(result), grammar: result, steps };
}

export function transformSummary(result: TransformResult): string {
  return `${result.grammar.nonterminals.length} nonterminals, ${result.grammar.productions.length} productions`;
}

export { EPSILON };
