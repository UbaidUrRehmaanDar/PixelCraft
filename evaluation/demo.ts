import type { ViewId } from '../ui/navigation.ts';

export interface DemoStep {
  id: string;
  title: string;
  route: ViewId;
  action: string;
  expected: string;
  cue: string;
}

export const DEMO_STEPS: readonly DemoStep[] = [
  {
    id: 'D01',
    title: 'Start with the pipeline',
    route: 'home',
    action: 'Show the Home pipeline and the frozen 37-word language summary.',
    expected: 'Every stage is labelled with the gate that implemented it; no future phase is marked done.',
    cue: '“The project is a compiler studio, not a drawing app: every stage is inspectable.”',
  },
  {
    id: 'D02',
    title: 'Compile the D5 animation',
    route: 'tokens',
    action: 'Press Compile with the default D5 source, then open the token table.',
    expected: '57 tokens with kinds, lexemes and spans; the DFA trace reaches accepting states.',
    cue: '“The scanner is an explicit DFA, so the token table and state trace come from the same transitions.”',
  },
  {
    id: 'D03',
    title: 'Inspect the CST and AST',
    route: 'parse-tree',
    action: 'Compare the concrete parse tree with the simplified AST.',
    expected: 'The CST keeps punctuation; the AST keeps semantic structure.',
    cue: '“Syntax proves the program is structurally valid; the AST is what semantics consumes.”',
  },
  {
    id: 'D04',
    title: 'Show typed semantics',
    route: 'annotated-tree',
    action: 'Select an expression and inspect its type derivation and resolved symbol.',
    expected: 'Every AST node has an annotation; identifier uses carry resolved symbol IDs.',
    cue: '“Typing is a side table, not a mutated AST.”',
  },
  {
    id: 'D05',
    title: 'Demonstrate FIRST/FOLLOW live',
    route: 'first-follow',
    action: 'Open Grammar Lab for the current preset and press Analyze grammar.',
    expected: 'Nullable, FIRST and FOLLOW sets are computed by fixed-point iteration.',
    cue: '“These are not static tables; change the grammar and the sets recompute.”',
  },
  {
    id: 'D06',
    title: 'Show LALR conflict evidence',
    route: 'lalr',
    action: 'Analyze the CLR-but-not-LALR preset and compare the conflict with CLR.',
    expected: 'Merging changes the table conflict evidence; the app does not call this ambiguity.',
    cue: '“Conflict is a parser-construction fact; ambiguity needs a witness.”',
  },
  {
    id: 'D07',
    title: 'Trace a typed expression into TAC',
    route: 'tac',
    action: 'Follow the selected expression from source to TAC and backpatching.',
    expected: 'Instruction IDs, temps, labels and origins are visible.',
    cue: '“Backpatching is real mutation of unresolved target lists.”',
  },
  {
    id: 'D08',
    title: 'Prove optimization is guarded',
    route: 'constant-folding',
    action: 'Inspect a fold, then open before/after and equivalence.',
    expected: 'The fold is followed by CFG validation and TAC-oracle equivalence; unsafe folds are refused.',
    cue: '“No speedup is claimed from instruction count alone.”',
  },
  {
    id: 'D09',
    title: 'Show a spill and its assembly',
    route: 'regalloc',
    action: 'Reduce the register budget and show a forced spill, then open PCASM assembly.',
    expected: 'The spill has a distinct slot and real LDS/STS instructions.',
    cue: '“PCASM is a virtual ISA, not a native architecture claim.”',
  },
  {
    id: 'D10',
    title: 'Prove assembly drives JavaScript',
    route: 'asm-js-map',
    action: 'Show the synchronized assembly → JS line mapping and hashes.',
    expected: 'Every assembly instruction has a generated JS case and a debug range.',
    cue: '“Change a legal assembly constant and the generated program changes; source did not.”',
  },
  {
    id: 'D11',
    title: 'Run the animation in the worker',
    route: 'canvas',
    action: 'Press Run, pause, step one tick, then stop.',
    expected: 'Canvas pixels advance with frame/time; pause stops the animation after at most one more frame; one Step advances exactly one tick; Stop preserves the last frame.',
    cue: '“Execution is generated JS in an isolated worker; Stop terminates it immediately.”',
  },
  {
    id: 'D12',
    title: 'Close with evidence and honest limits',
    route: 'checklist',
    action: 'Show passed/partial/pending statuses and the three pending teacher questions.',
    expected: 'No all-green badge; teacher approval remains separate from implementation evidence.',
    cue: '“What is implemented is tested; what is pending is labelled pending.”',
  },
] as const;
