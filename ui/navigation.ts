export type ViewId =
  | 'home'
  | 'source'
  | 'project'
  | 'splash'
  | 'keywords'
  | 'operators'
  | 'language'
  | 'tokens'
  | 'token-summary'
  | 'line-dfa'
  | 'master-dfa'
  | 'keyword-dfa'
  | 'regex-lab'
  | 'lexical-errors'
  | 'grammar'
  | 'syntax'
  | 'ambiguity'
  | 'recursion'
  | 'first-follow'
  | 'll1'
  | 'rd-trace'
  | 'operator-precedence'
  | 'lr0'
  | 'slr'
  | 'clr'
  | 'lalr'
  | 'parser-comparison'
  | 'parse-tree'
  | 'syntax-errors'
  | 'sdd'
  | 'annotated-tree'
  | 'ast'
  | 'symbol-table'
  | 'type-trace'
  | 'activation'
  | 'semantic-errors'
  | 'tac'
  | 'quadruples'
  | 'triples'
  | 'indirect-triples'
  | 'backpatching'
  | 'basic-blocks'
  | 'cfg'
  | 'tac-interpreter'
  | 'constant-folding'
  | 'dag'
  | 'cse'
  | 'dead-code'
  | 'loop-labs'
  | 'peephole'
  | 'machine-idioms'
  | 'opt-stats'
  | 'liveness'
  | 'interference'
  | 'regalloc'
  | 'frame-layout'
  | 'assembly'
  | 'assembler'
  | 'asm-js-map'
  | 'generated-js'
  | 'target-errors'
  | 'vm-trace'
  | 'canvas'
  | 'execution-errors'
  | 'html-export'
  | 'grammar-lab'
  | 'viva'
  | 'demo'
  | 'checklist'
  | 'self-test'
  | 'cheat-sheets'
  | 'origin-inspector'
  | 'diagnostics'
  | 'release';

export interface NavItem {
  id: ViewId;
  label: string;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: 'home',
    label: 'Home',
    items: [
      { id: 'home', label: 'Workspace' },
      { id: 'source', label: 'Source & run' },
      { id: 'project', label: 'Project overview' },
    ],
  },
  {
    id: 'reference',
    label: 'Reference',
    items: [
      { id: 'keywords', label: 'Reserved words' },
      { id: 'operators', label: 'Operators & delimiters' },
      { id: 'language', label: 'Language at a glance' },
      { id: 'cheat-sheets', label: 'Cheat sheets' },
    ],
  },
  {
    id: 'lexical',
    label: 'Lexical',
    items: [
      { id: 'tokens', label: 'Token table' },
      { id: 'token-summary', label: 'Token summary' },
      { id: 'line-dfa', label: 'Line-by-line DFA' },
      { id: 'master-dfa', label: 'Complete DFA' },
      { id: 'keyword-dfa', label: 'Keyword DFA' },
      { id: 'regex-lab', label: 'Regex → DFA lab' },
      { id: 'lexical-errors', label: 'Lexical errors' },
    ],
  },
  {
    id: 'syntax',
    label: 'Syntax',
    items: [
      { id: 'syntax', label: 'Syntax overview' },
      { id: 'grammar', label: 'Grammar & BNF' },
      { id: 'ambiguity', label: 'Ambiguity' },
      { id: 'recursion', label: 'Left recursion / factoring' },
      { id: 'first-follow', label: 'FIRST & FOLLOW' },
      { id: 'll1', label: 'LL(1) table & trace' },
      { id: 'rd-trace', label: 'Recursive descent' },
      { id: 'operator-precedence', label: 'Operator precedence' },
      { id: 'lr0', label: 'LR(0)' },
      { id: 'slr', label: 'SLR(1)' },
      { id: 'clr', label: 'CLR(1)' },
      { id: 'lalr', label: 'LALR(1)' },
      { id: 'parser-comparison', label: 'Parser comparison' },
      { id: 'parse-tree', label: 'CST / AST' },
      { id: 'syntax-errors', label: 'Syntax errors' },
    ],
  },
  {
    id: 'semantic',
    label: 'Semantic',
    items: [
      { id: 'sdd', label: 'SDD / SDT' },
      { id: 'annotated-tree', label: 'Annotated tree' },
      { id: 'ast', label: 'AST' },
      { id: 'symbol-table', label: 'Symbol table' },
      { id: 'type-trace', label: 'Type checking' },
      { id: 'activation', label: 'Activation records' },
      { id: 'semantic-errors', label: 'Semantic errors' },
    ],
  },
  {
    id: 'icg',
    label: 'ICG',
    items: [
      { id: 'tac', label: 'Three-address code' },
      { id: 'quadruples', label: 'Quadruples' },
      { id: 'triples', label: 'Triples' },
      { id: 'indirect-triples', label: 'Indirect triples' },
      { id: 'backpatching', label: 'Backpatching' },
      { id: 'basic-blocks', label: 'Basic blocks' },
      { id: 'cfg', label: 'CFG' },
      { id: 'tac-interpreter', label: 'TAC interpreter' },
    ],
  },
  {
    id: 'optimize',
    label: 'Optimize',
    items: [
      { id: 'constant-folding', label: 'Constant folding' },
      { id: 'dag', label: 'DAG' },
      { id: 'cse', label: 'Common subexpressions' },
      { id: 'dead-code', label: 'Dead code' },
      { id: 'loop-labs', label: 'Loop labs' },
      { id: 'peephole', label: 'Peephole' },
      { id: 'machine-idioms', label: 'Machine idioms' },
      { id: 'opt-stats', label: 'Before / after' },
    ],
  },
  {
    id: 'target',
    label: 'Target',
    items: [
      { id: 'liveness', label: 'Liveness' },
      { id: 'interference', label: 'Interference graph' },
      { id: 'regalloc', label: 'Register allocation' },
      { id: 'frame-layout', label: 'Frame layout' },
      { id: 'assembly', label: 'PCASM assembly' },
      { id: 'assembler', label: 'Assembler & labels' },
      { id: 'asm-js-map', label: 'Assembly → JS map' },
      { id: 'generated-js', label: 'Generated JavaScript' },
      { id: 'target-errors', label: 'Target errors' },
    ],
  },
  {
    id: 'execution',
    label: 'Execution',
    items: [
      { id: 'vm-trace', label: 'VM trace' },
      { id: 'canvas', label: 'Canvas' },
      { id: 'execution-errors', label: 'Runtime errors' },
      { id: 'html-export', label: 'Export HTML' },
    ],
  },
  {
    id: 'grammar-lab',
    label: 'Grammar Lab',
    items: [{ id: 'grammar-lab', label: 'Paste any grammar' }],
  },
  {
    id: 'evaluate',
    label: 'Evaluate',
    items: [
      { id: 'viva', label: 'Viva bank' },
      { id: 'demo', label: 'Demo script' },
      { id: 'checklist', label: 'Requirement checklist' },
      { id: 'self-test', label: 'Self-test' },
      { id: 'origin-inspector', label: 'Origin inspector' },
      { id: 'diagnostics', label: 'Diagnostic catalogue' },
      { id: 'release', label: 'Release evidence' },
    ],
  },
];

export function findNavItem(view: ViewId): { group: NavGroup; item: NavItem } | null {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((candidate) => candidate.id === view);
    if (item) return { group, item };
  }
  return null;
}

/** Views that map to a real compiler phase and its gate. */
export interface PhasePlan {
  phase: number | null;
  gate: string;
  title: string;
  how: string[];
  notBefore: string;
}

const PHASE_PLANS: Partial<Record<ViewId, PhasePlan>> = {
  tokens: {
    phase: 2,
    gate: 'G2',
    title: 'Token table',
    how: [
      'Scan source characters through deterministic transitions.',
      'Use maximal munch and the last accepting state.',
      'Emit token kind, raw lexeme, decoded value and span.',
    ],
    notBefore: 'Phase 2 (G2)',
  },
  'line-dfa': {
    phase: 2,
    gate: 'G2',
    title: 'Line-by-line DFA',
    how: [
      'Project the real scanner trace per source line.',
      'Show state, character class, transition and reset.',
      'Mark accepting states and emitted tokens honestly.',
    ],
    notBefore: 'Phase 2 (G2)',
  },
  'master-dfa': {
    phase: 2,
    gate: 'G2',
    title: 'Complete DFA',
    how: [
      'Generate the master graph from the same transition registry as the scanner.',
      'Show error and comment paths, not a textbook redraw.',
      'Keep a text transition table as the accessible equivalent.',
    ],
    notBefore: 'Phase 2 (G2)',
  },
  'rd-trace': {
    phase: 3,
    gate: 'G3',
    title: 'Recursive descent trace',
    how: [
      'One function per production with peek/advance/match/expect.',
      'Record enter, production choice, consume, return and recovery.',
      'Build a CST, then a separate AST.',
    ],
    notBefore: 'Phase 3 (G3)',
  },
  'parse-tree': {
    phase: 3,
    gate: 'G3',
    title: 'CST and AST',
    how: [
      'CST retains punctuation, keywords and epsilon markers.',
      'AST keeps only semantic structure with stable IDs and spans.',
      'Click any node to jump back to source and grammar rule.',
    ],
    notBefore: 'Phase 3 (G3)',
  },
  'first-follow': {
    phase: 4,
    gate: 'G4',
    title: 'FIRST and FOLLOW',
    how: [
      'Compute nullable by fixed point, then FIRST of every sequence.',
      'Seed FOLLOW(start) with $ and propagate through production suffixes.',
      'Log every added member and iteration, never a copied table.',
    ],
    notBefore: 'Phase 4 (G4)',
  },
  lalr: {
    phase: 4,
    gate: 'G4',
    title: 'LALR(1)',
    how: [
      'Build canonical LR(1) states first.',
      'Merge states with identical LR(0) cores and union lookaheads.',
      'Rebuild ACTION/GOTO and show conflicts introduced by the merge.',
    ],
    notBefore: 'Phase 4 (G4) — terminology pending teacher Q2',
  },
  'symbol-table': {
    phase: 5,
    gate: 'G5',
    title: 'Scoped symbol table',
    how: [
      'Push a scope for every block, for initializer and catch binding.',
      'Resolve each reference to one stable SymbolId.',
      'Keep closed scopes inspectable; never reuse a shadowed name.',
    ],
    notBefore: 'Phase 5 (G5)',
  },
  tac: {
    phase: 6,
    gate: 'G6',
    title: 'Three-address code',
    how: [
      'Lower the typed AST left-to-right with explicit temporaries.',
      'Use real makelist/merge/backpatch for control flow.',
      'Carry source origins on every instruction.',
    ],
    notBefore: 'Phase 6 (G6)',
  },
  'constant-folding': {
    phase: 7,
    gate: 'G7',
    title: 'Constant folding',
    how: [
      'Evaluate literal-only TAC operations with JavaScript number semantics.',
      'Guard -0, NaN, Infinity and unsafe integers.',
      'Record every change with before/after IDs and reasons.',
    ],
    notBefore: 'Phase 7 (G7)',
  },
  liveness: {
    phase: 8,
    gate: 'G8',
    title: 'Liveness analysis',
    how: [
      'Compute USE and DEF per basic block.',
      'Iterate IN = USE ∪ (OUT − DEF) and OUT = ∪ IN(successors).',
      'Include loop backedges and conservative exception edges.',
    ],
    notBefore: 'Phase 8 (G8)',
  },
  interference: {
    phase: 8,
    gate: 'G8',
    title: 'Interference graph',
    how: [
      'Add an edge when two temps are simultaneously live.',
      'Add read-together edges for operands consumed by one instruction.',
      'Mark forced spill nodes when more than four values interfere.',
    ],
    notBefore: 'Phase 8 (G8)',
  },
  regalloc: {
    phase: 8,
    gate: 'G8',
    title: 'Register allocation',
    how: [
      'Color the interference graph greedily by degree then temp ID into R1–R3.',
      'R0 carries return values; R4–R6 are scratch and R7 is the reserved frame pointer.',
      'Assign every forced spill its own frame slot; LDS/STS are emitted in G9.',
    ],
    notBefore: 'Phase 8 (G8)',
  },
  assembly: {
    phase: 9,
    gate: 'G9',
    title: 'PCASM assembly',
    how: [
      'Select instructions from allocated TAC with explicit loads and stores.',
      'Emit canonical .pasm text, then parse and verify it from scratch.',
      'Never advertise virtual assembly as native machine code.',
    ],
    notBefore: 'Phase 9 (G9) — ISA provisional pending teacher Q1',
  },
  'generated-js': {
    phase: 10,
    gate: 'G10',
    title: 'Generated JavaScript',
    how: [
      'Accept only a verified AssembledProgram as input.',
      'Emit one switch(pc) case per assembled instruction.',
      'Keep source ↔ TAC ↔ assembly ↔ JS provenance.',
    ],
    notBefore: 'Phase 10 (G10) — ISA provisional pending teacher Q1',
  },
  canvas: {
    phase: 11,
    gate: 'G11',
    title: 'Canvas execution',
    how: [
      'Run assembly-derived JS in an isolated execution worker.',
      'Use a fixed 1/60 tick accumulator and bounded catch-up.',
      'Keep the last successful frame, labelled stale after edits.',
    ],
    notBefore: 'Phase 11 (G11)',
  },
};

export function getPhasePlan(view: ViewId): PhasePlan | null {
  return PHASE_PLANS[view] ?? null;
}
