import type { ViewId } from '../ui/navigation.ts';

export interface CheatRow {
  term: string;
  meaning: string;
}

export interface CheatSection {
  id: string;
  title: string;
  route: ViewId;
  rows: readonly CheatRow[];
}

export const CHEAT_SECTIONS: readonly CheatSection[] = [
  {
    id: 'lexer',
    title: 'Scanner and DFA',
    route: 'master-dfa',
    rows: [
      { term: 'Transition', meaning: 'δ(state, character) → next state or error.' },
      { term: 'Accepting state', meaning: 'A state whose token class can be emitted.' },
      { term: 'Maximal munch', meaning: 'Return the longest accepted lexeme.' },
      { term: 'Subset construction', meaning: 'One DFA state per set of NFA states.' },
      { term: 'Span', meaning: 'UTF-16 [start,end) plus 1-based line/column positions.' },
    ],
  },
  {
    id: 'grammar',
    title: 'Grammar and parsing',
    route: 'first-follow',
    rows: [
      { term: 'Nullable(X)', meaning: 'X can derive ε.' },
      { term: 'FIRST(α)', meaning: 'Terminals that can begin a string derived from α.' },
      { term: 'FOLLOW(A)', meaning: 'Terminals that may appear immediately after A.' },
      { term: 'LL(1)', meaning: 'One production chosen from one lookahead token.' },
      { term: 'LR item', meaning: 'A production plus a dot showing progress.' },
      { term: 'Conflict', meaning: 'A table cell has more than one action; not a proof of ambiguity.' },
    ],
  },
  {
    id: 'semantics',
    title: 'Semantics and types',
    route: 'sdd',
    rows: [
      { term: 'Synthesized attribute', meaning: 'Value computed from children (type, value, place).' },
      { term: 'Inherited attribute', meaning: 'Context passed down (scope, expected type).' },
      { term: 'Widening', meaning: 'int → float where a float is required.' },
      { term: 'Division', meaning: '`/` always yields float; `%` requires int operands.' },
      { term: 'Activation record', meaning: 'One dynamic call frame; many frames share one lexical scope.' },
    ],
  },
  {
    id: 'tac',
    title: 'TAC, CFG and backpatching',
    route: 'backpatching',
    rows: [
      { term: 'makelist', meaning: 'Collect instructions whose jump target is unknown.' },
      { term: 'merge', meaning: 'Concatenate unresolved target lists.' },
      { term: 'patch', meaning: 'Write a resolved label into every instruction in a list.' },
      { term: 'Live-in/out', meaning: 'Values needed before/after an instruction on some path.' },
      { term: 'Exception edge', meaning: 'Control transfer from a may-throw instruction to a handler/exit.' },
    ],
  },
  {
    id: 'optimize',
    title: 'Optimization guards',
    route: 'opt-stats',
    rows: [
      { term: 'Constant folding', meaning: 'Compute constant expressions only when exact guards allow it.' },
      { term: 'CSE', meaning: 'Reuse an equivalent value in the same block before invalidation.' },
      { term: 'DCE', meaning: 'Remove pure computations whose results are unused.' },
      { term: 'Preheader', meaning: 'A safe block inserted before a loop for invariant motion.' },
      { term: 'Equivalence', meaning: 'Compare observable output/draws through the TAC oracle.' },
    ],
  },
  {
    id: 'target',
    title: 'Target and PCASM',
    route: 'regalloc',
    rows: [
      { term: 'Interference', meaning: 'Two simultaneously live values cannot share a register.' },
      { term: 'Allocatable', meaning: 'R1–R3 (callee-saved); R0 carries returns, R4–R6 are scratch, R7 is the frame pointer.' },
      { term: 'Spill', meaning: 'Value stored in a distinct frame slot; loaded/stored with LDS/STS.' },
      { term: 'PCASM', meaning: 'PixelCraft virtual register assembly, not a native ISA.' },
      { term: 'Verifier', meaning: '12 structural/type/handler/return rules before execution.' },
    ],
  },
  {
    id: 'runtime',
    title: 'Runtime and Canvas',
    route: 'canvas',
    rows: [
      { term: 'Fixed tick', meaning: 'dt = 1/60 s; frame increments after a successful tick.' },
      { term: 'time', meaning: 'frame / 60 simulation seconds.' },
      { term: 'Worker', meaning: 'Isolated execution of generated JS; Stop calls terminate().' },
      { term: 'Stale frame', meaning: 'Source/compile changed after the shown run; not current output.' },
      { term: 'RUN001', meaning: 'Uncaught user throw; animation stops and artifacts remain valid.' },
    ],
  },
] as const;
