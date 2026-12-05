import type { ViewId } from '../ui/navigation.ts';

export interface SelfTestQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correct: number;
  rationale: string;
  route: ViewId;
}

export const SELF_TEST_QUESTIONS: readonly SelfTestQuestion[] = [
  {
    id: 'ST01',
    topic: 'Lexical analysis',
    question: 'Which statement about maximal munch is correct?',
    options: [
      'It chooses the shortest accepted lexeme.',
      'It chooses the longest accepted lexeme before falling back.',
      'It always chooses the first declared regular expression.',
      'It only applies to keywords.',
    ],
    correct: 1,
    rationale:
      'The scanner keeps the last accepting position and returns the longest accepted lexeme. This makes `>=` one operator and prevents `12abc` from becoming two tokens.',
    route: 'line-dfa',
  },
  {
    id: 'ST02',
    topic: 'Regex',
    question: 'Which construction converts a regular expression into an NFA?',
    options: ['Subset construction', 'Thompson construction', 'CYK', 'Earley parsing'],
    correct: 1,
    rationale:
      'Thompson construction builds an NFA compositionally. Subset construction converts that NFA into a DFA.',
    route: 'regex-lab',
  },
  {
    id: 'ST03',
    topic: 'Parsing',
    question: 'What does a shift/reduce conflict in an LR table mean?',
    options: [
      'The grammar is definitely ambiguous.',
      'The table construction cannot decide between shifting and reducing for one lookahead.',
      'The lexer produced an invalid token.',
      'The parser has an unresolved label.',
    ],
    correct: 1,
    rationale:
      'A conflict is a property of the table construction. It is not automatically an ambiguity proof; PixelCraft reports a witness separately.',
    route: 'ambiguity',
  },
  {
    id: 'ST04',
    topic: 'FIRST/FOLLOW',
    question: 'For a production A → αBβ, what enters FOLLOW(B)?',
    options: [
      'FIRST(A) only',
      'FIRST(β) minus ε; if β is nullable, also FOLLOW(A)',
      'FOLLOW(β) only',
      'Every terminal in the grammar',
    ],
    correct: 1,
    rationale:
      'B is followed by whatever can begin β. If β can derive the empty string, B can also be followed by whatever follows A.',
    route: 'first-follow',
  },
  {
    id: 'ST05',
    topic: 'Semantics',
    question: 'Why is `let x:int = true;` rejected?',
    options: [
      'The grammar cannot parse it',
      'The type checker rejects an initializer whose type is not assignable to int',
      'The assembler rejects the opcode',
      'The runtime throws RUN001',
    ],
    correct: 1,
    rationale:
      'The statement is syntactically valid, but semantic/type analysis finds TYP001: the initializer type is bool and the declared type is int.',
    route: 'type-trace',
  },
  {
    id: 'ST06',
    topic: 'Activation records',
    question: 'What is the difference between a scope and an activation record?',
    options: [
      'They are the same thing',
      'A scope is a static visibility region; an activation record is one dynamic call frame',
      'An activation record is only used by the lexer',
      'A scope is created only for global variables',
    ],
    correct: 1,
    rationale:
      'Recursion has one lexical scope but several activation records, one per active call.',
    route: 'activation',
  },
  {
    id: 'ST07',
    topic: 'Backpatching',
    question: 'What is the role of `patch` in backpatching?',
    options: [
      'It removes unreachable code',
      'It writes a resolved label into every instruction in an unresolved target list',
      'It allocates a register',
      'It converts TAC into assembly',
    ],
    correct: 1,
    rationale:
      'makelist creates placeholder lists, merge joins them, and patch fills each instruction target once the label is known.',
    route: 'backpatching',
  },
  {
    id: 'ST08',
    topic: 'CFG',
    question: 'Why does a CFG need exceptional edges?',
    options: [
      'To make diagrams prettier',
      'To model a throw/call jumping to a handler or exceptional exit',
      'To replace return instructions',
      'To compute FIRST sets',
    ],
    correct: 1,
    rationale:
      'A throwing instruction may not fall through normally; control can transfer to the nearest active handler. Liveness and register safety must see that path.',
    route: 'cfg',
  },
  {
    id: 'ST09',
    topic: 'Optimization',
    question: 'Which statement about folding `x = 2 * 3` is correct?',
    options: [
      'Folding it to 6',
      'Folding it if the operands/results are safe integers within the documented guard',
      'Removing it if x is never used',
      'Keeping it unchanged',
    ],
    correct: 1,
    rationale:
      'PixelCraft folds only when exact JavaScript semantics and the safe-integer guard allow it. Unsafe integers, non-finite results and special negative zero require care.',
    route: 'constant-folding',
  },
  {
    id: 'ST10',
    topic: 'Target',
    question: 'What does a spill slot hold?',
    options: [
      'An unused label',
      'A value that could not be assigned an allocatable register',
      'A syntax error',
      'A compiled HTML file',
    ],
    correct: 1,
    rationale:
      'Forced spills use distinct frame slots and are accessed with real LDS/STS instructions in assembly.',
    route: 'frame-layout',
  },
  {
    id: 'ST11',
    topic: 'Assembly-to-JS',
    question: 'Which input is valid for the production JavaScript backend?',
    options: [
      'The source AST only',
      'Verified PCASM text decoded into an AssembledProgram',
      'The token stream only',
      'The optimized TAC without assembly',
    ],
    correct: 1,
    rationale:
      'The backend consumes only an assembled, verified program. Assembly text is a genuine dependency, proved by constant mutation tests.',
    route: 'asm-js-map',
  },
  {
    id: 'ST12',
    topic: 'Runtime',
    question: 'What happens when an uncaught user throw reaches the worker?',
    options: [
      'The worker keeps ticking',
      'Execution stops with RUN001 and the last completed frame is preserved',
      'The compiler reports a syntax error',
      'The assembly verifier fails',
    ],
    correct: 1,
    rationale:
      'An uncaught throw is a runtime failure, not a compile error. Animation stops, the error is shown with PC/value, and compile artifacts remain valid.',
    route: 'execution-errors',
  },
] as const;
