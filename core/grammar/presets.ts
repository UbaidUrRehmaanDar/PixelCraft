import { languageGrammarText } from './grammar.ts';

export const PIXELCRAFT_PRESET_ID = 'pixelcraft-language';

export interface GrammarPreset {
  id: string;
  label: string;
  grammar: string;
  note: string;
}

export const GRAMMAR_PRESETS: readonly GrammarPreset[] = [
  {
    id: PIXELCRAFT_PRESET_ID,
    label: 'PixelCraft language grammar',
    grammar: languageGrammarText(),
    note: 'Generated from the production registry used by the parser; pair it with tokens from the current source.',
  },
  {
    id: 'll-expression',
    label: 'LL(1) expression',
    grammar: `E -> T E'
E' -> '+' T E' | ε
T -> F T'
T' -> '*' F T' | ε
F -> '(' E ')' | id`,
    note: 'LL(1)-compatible; FIRST(E) = { (, id }; FOLLOW(E) = { ), $ }.',
  },
  {
    id: 'lr0',
    label: 'LR(0) basic',
    grammar: `S -> C C
C -> 'c' C | 'd'`,
    note: 'Conflict-free for LR(0), SLR, CLR and LALR; accepts c d d.',
  },
  {
    id: 'slr-not-lr0',
    label: 'SLR(1) but not LR(0)',
    grammar: `S -> A 'a' | 'b'
A -> 'b'`,
    note: 'LR(0) has a reduce/reduce conflict on b; SLR(1) resolves it with FOLLOW(A) = {a}.',
  },
  {
    id: 'clr-not-slr',
    label: 'CLR(1) but not SLR(1)',
    grammar: `S -> L '=' R | R
L -> '*' R | id
R -> L`,
    note: 'SLR has a shift/reduce conflict on "="; canonical LR(1) is conflict-free.',
  },
  {
    id: 'clr-not-lalr',
    label: 'CLR(1) but not LALR(1)',
    grammar: `S -> 'a' A 'd' | 'b' A 'e' | 'a' B 'e' | 'b' B 'd'
A -> 'c'
B -> 'c'`,
    note: 'Merging LR(1) states with the same core introduces a reduce/reduce conflict.',
  },
  {
    id: 'ambiguous-expression',
    label: 'Ambiguous expression',
    grammar: `E -> E '+' E | E '*' E | id`,
    note: 'Bounded witness: id + id * id has two distinct parse trees.',
  },
  {
    id: 'direct-recursion',
    label: 'Direct left recursion',
    grammar: `A -> A 'a' | 'b'`,
    note: 'Direct recursion removal introduces A\'.',
  },
  {
    id: 'indirect-recursion',
    label: 'Indirect left recursion',
    grammar: `S -> A 'a' | 'b'
A -> S 'c' | 'd'`,
    note: 'Indirect recursion requires substitution before direct elimination.',
  },
  {
    id: 'left-factoring',
    label: 'Left factoring',
    grammar: `S -> 'a' 'b' | 'a' 'c' | 'd'`,
    note: 'Factors the shared prefix a into S\'.',
  },
  {
    id: 'nullable-chain',
    label: 'Nullable chain',
    grammar: `S -> A B
A -> 'a' | ε
B -> 'b' | ε`,
    note: 'FIRST(S) = {a, b, ε}; FOLLOW(A) = {b, $}; FOLLOW(B) = {$}.',
  },
  {
    id: 'operator-grammar',
    label: 'Operator grammar',
    grammar: `E -> E '+' T | T
T -> T '*' F | F
F -> '(' E ')' | id`,
    note: 'FIRSTVT/LASTVT relations; supports id + id * id.',
  },
] as const;

export function getPreset(id: string): GrammarPreset | undefined {
  return GRAMMAR_PRESETS.find((preset) => preset.id === id);
}
