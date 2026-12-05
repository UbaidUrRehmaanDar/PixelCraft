import type { ViewId } from '../ui/navigation.ts';

export type VivaDifficulty = 'basic' | 'intermediate' | 'advanced';

export interface VivaQuestion {
  id: string;
  phase: string;
  difficulty: VivaDifficulty;
  question: string;
  answer: string;
  route: ViewId;
  followUp: string;
}

export const VIVA_QUESTIONS: readonly VivaQuestion[] = [
  {
    id: 'V01',
    phase: 'Foundations',
    difficulty: 'basic',
    question: 'What are the phases of a compiler, and how does PixelCraft follow them?',
    answer:
      'Lexical analysis, syntax analysis, semantic analysis, intermediate code generation, optimization, target/code generation and runtime. PixelCraft exposes each as a real artifact: DFA tokens, CST/AST, typed AST/symbols, TAC/CFG, optimized IR, allocated PCASM, verified assembly and generated JavaScript execution.',
    route: 'home',
    followUp: 'Where exactly can you prove that the assembly text, not the AST, feeds JavaScript?',
  },
  {
    id: 'V02',
    phase: 'Foundations',
    difficulty: 'basic',
    question: 'Why is a compiler usually split into front end and back end?',
    answer:
      'The front end checks source structure and meaning; the back end targets an execution model. The split lets several sources share a target, or several targets share a front end. PixelCraft keeps the boundary at typed IR/assembly and proves it with text round-tripping.',
    route: 'home',
    followUp: 'What is the risk of calling generated JavaScript the “back end” without an assembly stage?',
  },
  {
    id: 'V03',
    phase: 'Lexical',
    difficulty: 'basic',
    question: 'What is the difference between a regular expression, an NFA and a DFA?',
    answer:
      'A regex describes a regular language; an NFA accepts it with nondeterministic transitions; a DFA has exactly one transition per state and input symbol. Thompson construction builds an NFA, and subset construction determinizes it.',
    route: 'regex-lab',
    followUp: 'Why can regex lookaround not be represented by a plain finite automaton?',
  },
  {
    id: 'V04',
    phase: 'Lexical',
    difficulty: 'basic',
    question: 'What is maximal munch, and why does PixelCraft need it?',
    answer:
      'Maximal munch consumes the longest lexeme that reaches an accepting state. Without it, `>=` could split into `>` and `=`, and `12abc` could become an int plus an identifier instead of a lexical error.',
    route: 'line-dfa',
    followUp: 'What does the scanner do when no accepting state remains?',
  },
  {
    id: 'V05',
    phase: 'Lexical',
    difficulty: 'intermediate',
    question: 'How are keyword and identifier token classes separated?',
    answer:
      'An identifier DFA accepts the general word shape first; then a trie built from the frozen 37-word registry classifies exact matches as keyword kinds. The registry is the single source of truth, so keyword count and scanning cannot drift apart.',
    route: 'keyword-dfa',
    followUp: 'Why is it wrong to hard-code keyword text in two independent places?',
  },
  {
    id: 'V06',
    phase: 'Lexical',
    difficulty: 'intermediate',
    question: 'How does PixelCraft handle string escapes and source spans?',
    answer:
      'The scanner decodes escapes into token values while preserving the raw lexeme, and stores UTF-16 offsets plus 1-based line/column positions. CRLF is normalized consistently; tabs count as one source character.',
    route: 'tokens',
    followUp: 'Which diagnostic appears for an invalid escape, and which for an unterminated string?',
  },
  {
    id: 'V07',
    phase: 'Syntax',
    difficulty: 'basic',
    question: 'What is the difference between a CST and an AST?',
    answer:
      'A CST preserves concrete grammar/production structure and terminals; an AST keeps semantic structure and drops punctuation. PixelCraft exposes both: the CST proves the parse, while the AST is the input to semantic analysis.',
    route: 'parse-tree',
    followUp: 'Why is an AST usually preferable for type checking?',
  },
  {
    id: 'V08',
    phase: 'Syntax',
    difficulty: 'basic',
    question: 'How does recursive descent parse an expression with precedence?',
    answer:
      'It uses one function per precedence level, e.g. expression → term → factor. Each level consumes operators of its own precedence and recurses to a tighter level, so `*` binds tighter than `+` without a table.',
    route: 'rd-trace',
    followUp: 'What changes for right-associative operators?',
  },
  {
    id: 'V09',
    phase: 'Syntax',
    difficulty: 'intermediate',
    question: 'What are nullable, FIRST and FOLLOW used for?',
    answer:
      'Nullable marks nonterminals that derive ε. FIRST(X) is the set of terminals that can begin a string derived from X. FOLLOW(X) is the set of terminals that can appear immediately after X. LL(1) uses them to choose a production from the next token.',
    route: 'first-follow',
    followUp: 'What goes into FOLLOW(A) when B → αAβ and β is nullable?',
  },
  {
    id: 'V10',
    phase: 'Syntax',
    difficulty: 'intermediate',
    question: 'When is a grammar LL(1)?',
    answer:
      'When at most one production for each nonterminal can be selected from the next token: FIRST sets of alternatives are disjoint and nullable alternatives do not overlap the FOLLOW set. A conflict in the LL(1) table proves it is not LL(1).',
    route: 'll1',
    followUp: 'Can a grammar be non-LL(1) yet still unambiguous?',
  },
  {
    id: 'V11',
    phase: 'Syntax',
    difficulty: 'advanced',
    question: 'Why does left recursion break a naive recursive-descent parser?',
    answer:
      'A production A → Aα recurses to A without consuming input, so the parser loops. Left-recursion elimination rewrites it to A → βA′ and A′ → αA′ | ε, preserving the language for direct recursion.',
    route: 'recursion',
    followUp: 'Why can indirect recursion require more than the simple direct rewrite?',
  },
  {
    id: 'V12',
    phase: 'Syntax',
    difficulty: 'advanced',
    question: 'What is left factoring, and which parsing problem does it solve?',
    answer:
      'Left factoring pulls a shared prefix out of alternatives: A → αβ | αγ becomes A → αA′, A′ → β | γ. This delays the choice until enough input has been seen, removing a FIRST-set conflict.',
    route: 'recursion',
    followUp: 'Does left factoring change the generated language?',
  },
  {
    id: 'V13',
    phase: 'Syntax',
    difficulty: 'advanced',
    question: 'What distinguishes LR(0), SLR(1), CLR(1) and LALR(1)?',
    answer:
      'LR(0) reduces without lookahead. SLR(1) uses FOLLOW for reductions. CLR(1) uses item-specific lookaheads. LALR(1) merges CLR states with the same LR(0) core, which can create a reduce/reduce conflict CLR does not have.',
    route: 'parser-comparison',
    followUp: 'What is a shift/reduce conflict in the ACTION table?',
  },
  {
    id: 'V14',
    phase: 'Syntax',
    difficulty: 'advanced',
    question: 'Does a parser conflict automatically mean the grammar is ambiguous?',
    answer:
      'No. A conflict means the chosen table construction cannot decide one action for every lookahead. Ambiguity means two distinct parse trees exist. PixelCraft separates the two: GRM003 reports a conflict, while an ambiguity witness is a real pair of derivations.',
    route: 'ambiguity',
    followUp: 'Can an ambiguous grammar be parsed by a parser with precedence declarations?',
  },
  {
    id: 'V15',
    phase: 'Syntax',
    difficulty: 'advanced',
    question: 'What is operator-precedence parsing, and when is it applicable?',
    answer:
      'It parses expression grammars by comparing precedence between adjacent terminals instead of using LR item states. It is applicable to operator grammars with no ε or adjacent nonterminals, and conflicts appear when precedence relations are not antisymmetric.',
    route: 'operator-precedence',
    followUp: 'Why is it not a general replacement for LR(1) parsing?',
  },
  {
    id: 'V16',
    phase: 'Semantics',
    difficulty: 'basic',
    question: 'What is the difference between syntax and semantics?',
    answer:
      'Syntax decides whether a token string matches the grammar. Semantics decides meaning: names must resolve, types must agree, control flow must be valid, and a return path must exist. `let x:int = true;` is syntactically valid but a type error.',
    route: 'semantic-errors',
    followUp: 'Which stage catches an undeclared identifier?',
  },
  {
    id: 'V17',
    phase: 'Semantics',
    difficulty: 'intermediate',
    question: 'What is an attribute grammar / SDD, and what is SDT?',
    answer:
      'An SDD attaches attributes and semantic rules to grammar productions. An SDT is an implementation that evaluates those rules at parse/visit points. PixelCraft shows synthesized type/value and inherited scope/expected-type attributes on real parse applications.',
    route: 'sdd',
    followUp: 'Which attributes in PixelCraft are synthesized and which are inherited?',
  },
  {
    id: 'V18',
    phase: 'Semantics',
    difficulty: 'intermediate',
    question: 'Why are types stored in side tables instead of mutating AST nodes?',
    answer:
      'The AST stays an immutable record of syntax. Node annotations such as type, symbol ID and constant value are keyed by node ID, so a second analysis can start fresh and no phase silently rewrites syntax.',
    route: 'annotated-tree',
    followUp: 'What is the projection that joins AST nodes with annotations?',
  },
  {
    id: 'V19',
    phase: 'Semantics',
    difficulty: 'intermediate',
    question: 'How does lexical scoping and shadowing work in PixelCraft?',
    answer:
      'Each block opens a scope; lookup walks outward until the name is found. A new declaration is visible after its initializer, so an initializer sees an outer binding while later uses see the new one. Leaving the block closes its bindings.',
    route: 'symbol-table',
    followUp: 'Which semantic error fires for a duplicate in the same scope?',
  },
  {
    id: 'V20',
    phase: 'Semantics',
    difficulty: 'intermediate',
    question: 'What is an activation record, and how is it different from a scope?',
    answer:
      'A scope is a static visibility region; an activation record is a runtime frame for one call, with parameters, locals, return location and saved state. A recursive function has one lexical scope but many dynamic frames.',
    route: 'activation',
    followUp: 'Why does PixelCraft not need a static link?',
  },
  {
    id: 'V21',
    phase: 'Semantics',
    difficulty: 'advanced',
    question: 'How are width conversions and division handled?',
    answer:
      '`int` widens to `float` when an operation requires a common float type; there is no implicit float-to-int narrowing. `/` always produces float, `%` requires ints, static zero divisors are TYP010, and a dynamic zero follows IEEE behavior.',
    route: 'type-trace',
    followUp: 'How is negative zero preserved through optimization?',
  },
  {
    id: 'V22',
    phase: 'ICG',
    difficulty: 'basic',
    question: 'What is three-address code?',
    answer:
      'An IR where each ordinary instruction has one operator and at most a few operands, with results placed in temporaries or slots. It makes evaluation order and side effects explicit before target selection.',
    route: 'tac',
    followUp: 'Why is non-SSA TAC sufficient for this project?',
  },
  {
    id: 'V23',
    phase: 'ICG',
    difficulty: 'advanced',
    question: 'Explain makelist, merge and patch backpatching.',
    answer:
      'When a label is unknown, the generator emits a placeholder and records the instruction ID in a list: `makelist`. `merge` concatenates unresolved lists from both arms. Once the target label is known, `patch` writes the label into every listed instruction and the change is recorded.',
    route: 'backpatching',
    followUp: 'How do truelist and falselist implement short-circuit AND/OR?',
  },
  {
    id: 'V24',
    phase: 'ICG',
    difficulty: 'intermediate',
    question: 'What are quadruples, triples and indirect triples?',
    answer:
      'Quadruples use op, arg1, arg2 and result explicitly. Triples refer to intermediate results by producing row number. Indirect triples keep a table of triples plus a pointer order, so a statement order change does not rewrite referenced row IDs.',
    route: 'indirect-triples',
    followUp: 'Why can non-SSA temporaries with multiple definitions not be represented by one global producer row?',
  },
  {
    id: 'V25',
    phase: 'ICG',
    difficulty: 'advanced',
    question: 'How does the CFG model exceptions?',
    answer:
      'A potentially throwing instruction has an exceptional successor to the nearest active handler, or to an exceptional exit. Handler depth is tracked on CFG paths; normal edges, branches and returns must not bypass required handler pops.',
    route: 'cfg',
    followUp: 'Why is a linear handler-depth scan insufficient for branchy try/catch?',
  },
  {
    id: 'V26',
    phase: 'ICG',
    difficulty: 'intermediate',
    question: 'Why is the TAC interpreter called an oracle, not the Run path?',
    answer:
      'It is an independent implementation used to compare expected behavior and catch codegen bugs. Production Run executes only assembly-derived JavaScript. Keeping the oracle separate gives differential evidence instead of one implementation checking itself.',
    route: 'tac-interpreter',
    followUp: 'Which engines are compared on fixed ticks?',
  },
  {
    id: 'V27',
    phase: 'Optimization',
    difficulty: 'basic',
    question: 'What is constant folding, and when must it refuse to fold?',
    answer:
      'It replaces a constant expression with its computed value. PixelCraft refuses to fold unsafe integers, non-finite results and cases whose JavaScript semantics could differ; negative zero is preserved explicitly.',
    route: 'constant-folding',
    followUp: 'What does the optimizer do if a transformed CFG fails validation?',
  },
  {
    id: 'V28',
    phase: 'Optimization',
    difficulty: 'intermediate',
    question: 'How does local value numbering find common subexpressions?',
    answer:
      'Within a basic block it assigns a value number to each computed expression; a later expression with the same operator and operand value numbers reuses the earlier result. Stores, calls and control-flow exits invalidate facts that are no longer safe.',
    route: 'cse',
    followUp: 'Why is this not global CSE?',
  },
  {
    id: 'V29',
    phase: 'Optimization',
    difficulty: 'intermediate',
    question: 'What is dead-code elimination based on?',
    answer:
      'A backward liveness analysis marks instructions whose results are never used. The pass removes only pure computations; calls, host effects, stores and throws must remain because removing them changes observable behavior.',
    route: 'dead-code',
    followUp: 'What is the difference between a dead assignment and an unreachable block?',
  },
  {
    id: 'V30',
    phase: 'Optimization',
    difficulty: 'advanced',
    question: 'What is loop-invariant code motion, and what must be proved first?',
    answer:
      'An expression is hoisted out of a loop if its operands do not change in the loop, it executes on every iteration, and hoisting preserves order/effects. The loop must have a safe preheader and a proper natural-loop structure.',
    route: 'loop-labs',
    followUp: 'Why is loop jamming rejected without an independence proof?',
  },
  {
    id: 'V31',
    phase: 'Optimization',
    difficulty: 'advanced',
    question: 'What is a DAG for basic blocks?',
    answer:
      'It is a directed acyclic graph where nodes represent values and edges show operand dependencies. Common subexpressions share nodes, exposing redundancy and use/definition relationships inside the block.',
    route: 'dag',
    followUp: 'What is the difference between a block DAG and a control-flow graph?',
  },
  {
    id: 'V32',
    phase: 'Optimization',
    difficulty: 'intermediate',
    question: 'What does `--no-opt` disable?',
    answer:
      'It disables optional rewrites only. Lexical/syntax/semantic validation, TAC generation, CFG checks, target analysis, assembly verification and JavaScript translation still run. Validity must not depend on optimization.',
    route: 'opt-stats',
    followUp: 'Why does the CLI still verify equivalence when all passes are off?',
  },
  {
    id: 'V33',
    phase: 'Target',
    difficulty: 'intermediate',
    question: 'What is liveness analysis?',
    answer:
      'A variable is live at a point if a path to a use exists before any redefinition. PixelCraft computes may-liveness to a fixed point over normal and exceptional CFG edges, then records per-instruction live-in/live-out sets.',
    route: 'liveness',
    followUp: 'Why is liveness a backward analysis?',
  },
  {
    id: 'V34',
    phase: 'Target',
    difficulty: 'intermediate',
    question: 'How is an interference graph built?',
    answer:
      'Two simultaneously live values interfere and cannot share a register; values read together also interfere conservatively. The graph is built from liveness on the allocated TAC, and each temp is a node.',
    route: 'interference',
    followUp: 'What does a graph-colouring spill mean?',
  },
  {
    id: 'V35',
    phase: 'Target',
    difficulty: 'advanced',
    question: 'How does greedy colouring allocate R1–R3, and why is R0 excluded?',
    answer:
      'Temps are ordered deterministically, then assigned the lowest available colour not used by a neighbour. If no allocatable register is available, the temp is forced to a distinct frame spill slot; conflicts are verified after allocation.',
    route: 'regalloc',
    followUp: 'Which registers are scratch and which are reserved?',
  },
  {
    id: 'V36',
    phase: 'Target',
    difficulty: 'intermediate',
    question: 'What is a spill, and how is it represented?',
    answer:
      'A spill keeps a value in a frame slot instead of a register. Assembly uses real `STS` stores and `LDS` loads around uses; each spilled temp gets a distinct zero-based logical slot. No native byte address is claimed.',
    route: 'frame-layout',
    followUp: 'Why do parameters and locals stay in slots rather than registers here?',
  },
  {
    id: 'V37',
    phase: 'Assembly',
    difficulty: 'basic',
    question: 'What is PCASM, and what is it not?',
    answer:
      'PCASM is PixelCraft’s virtual register assembly ISA used to make target generation inspectable. It is not x86, MIPS, RISC-V, ARM or WebAssembly, and it is not a claim about any native machine format.',
    route: 'assembly',
    followUp: 'Which document records the provisional ISA decision?',
  },
  {
    id: 'V38',
    phase: 'Assembly',
    difficulty: 'intermediate',
    question: 'Why does the assembler use two passes?',
    answer:
      'Pass one tokenizes directives/instructions and records labels with instruction indices. Pass two resolves labels to local PCs, decodes operands, and validates types, signatures, registers, slots and handler targets using the complete symbol information.',
    route: 'assembler',
    followUp: 'What happens if the same label is declared twice?',
  },
  {
    id: 'V39',
    phase: 'Assembly',
    difficulty: 'advanced',
    question: 'What does the verifier prove, and what does it not prove?',
    answer:
      'It proves structural and local semantic consistency: header order, signatures, operand kinds, definite register definition on normal paths, handler balance, legal returns and reachable terminators. It does not prove that the source program terminates or that all possible dynamic values are valid.',
    route: 'assembler',
    followUp: 'Why is dynamic tag checking still needed at runtime?',
  },
  {
    id: 'V40',
    phase: 'Assembly',
    difficulty: 'intermediate',
    question: 'How can you show that the machine code really depends on assembly text?',
    answer:
      'Edit a legal emitted constant in the assembly text, reassemble it, regenerate JavaScript and compare output. The source is unchanged but the observable result changes. An invalid opcode yields an assembly diagnostic and no executable program.',
    route: 'asm-js-map',
    followUp: 'Which hashes tie the assembly and generated JS versions together?',
  },
  {
    id: 'V41',
    phase: 'JS backend',
    difficulty: 'advanced',
    question: 'How does the assembly-to-JS backend avoid being an AST backend in disguise?',
    answer:
      'Its input type is `AssembledProgram` decoded from `.pasm` text. It emits explicit PC dispatch cases with explicit registers, slots, globals, frames, handlers and host calls. The production pipeline never passes AST or TAC to it.',
    route: 'generated-js',
    followUp: 'Where is the debug map from assembly lines to JS lines produced?',
  },
  {
    id: 'V42',
    phase: 'JS backend',
    difficulty: 'advanced',
    question: 'How are recursion and exceptions implemented without JS recursion?',
    answer:
      'A trampoline loop keeps an explicit frame stack; CALL pushes a frame and RET pops it. THROW searches the current frame’s handler stack, otherwise pops frames until a handler is found, stores the pending value and jumps to the catch PC. GET_ERR consumes it exactly once.',
    route: 'generated-js',
    followUp: 'What happens to abandoned registers at a catch entry?',
  },
  {
    id: 'V43',
    phase: 'Runtime',
    difficulty: 'basic',
    question: 'What is the fixed tick model?',
    answer:
      'Simulation uses dt = 1/60 s. `frame` increments only after a successful tick, and `time = frame / 60`. Real animation scheduling accumulates elapsed wall time but the source timestep never changes; speed affects scheduling, not semantics.',
    route: 'canvas',
    followUp: 'What is the difference between frame at initialization and after the first tick?',
  },
  {
    id: 'V44',
    phase: 'Runtime',
    difficulty: 'intermediate',
    question: 'Why does execution run in a worker?',
    answer:
      'A long-running program or infinite loop must not block the Studio UI. A worker can be terminated immediately by Stop, while the main thread validates messages and draws bounded canvas batches.',
    route: 'canvas',
    followUp: 'Why is a worker not a general security sandbox?',
  },
  {
    id: 'V45',
    phase: 'Runtime',
    difficulty: 'intermediate',
    question: 'How are console output and canvas commands bounded?',
    answer:
      'The worker caps draw commands per tick, retained console lines/bytes and string sizes. The main thread also keeps a bounded tail and a dropped-line count. Bounding display does not silently change normal program semantics; exceeding a hard cap becomes a runtime diagnostic.',
    route: 'execution-errors',
    followUp: 'Which code is reported for exceeding the instruction budget?',
  },
  {
    id: 'V46',
    phase: 'Runtime',
    difficulty: 'advanced',
    question: 'How do you distinguish a caught throw from a runtime failure?',
    answer:
      'A caught user throw is an observed event with `caught: true`; execution continues and compilation is unaffected. An uncaught throw stops animation with `RUN001`, a source/PC mapping and a thrown value.',
    route: 'execution-errors',
    followUp: 'Which runtime page lists both kinds?',
  },
  {
    id: 'V47',
    phase: 'Runtime',
    difficulty: 'intermediate',
    question: 'What does the execution trace show, and what does it not show?',
    answer:
      'It samples before-states from the generated dispatcher: function, PC, opcode, registers, slots, handlers and assembly/source line. It is bounded and may be truncated. It is not a full single-step debugger and is explicitly not the reference VM oracle.',
    route: 'vm-trace',
    followUp: 'Why is a sampled trace still useful for debugging?',
  },
  {
    id: 'V48',
    phase: 'Export',
    difficulty: 'intermediate',
    question: 'What is inside the standalone HTML export?',
    answer:
      'A self-contained page with the generated assembly-derived JavaScript, the fixed worker host runtime, a canvas, controls, bounded console and provenance hashes. It references no network or remote asset and was tested from file:// in Chrome.',
    route: 'html-export',
    followUp: 'What is not claimed about Safari/Firefox file:// behavior?',
  },
  {
    id: 'V49',
    phase: 'Diagnostics',
    difficulty: 'basic',
    question: 'What information should a compiler diagnostic contain?',
    answer:
      'A stable primary code, phase, severity, human message, source span with line/column, optional expected/found hint and related declaration/production. PixelCraft also preserves an excerpt/caret and links diagnostics to the relevant phase view.',
    route: 'diagnostics',
    followUp: 'What does the pipeline do after a blocking phase fails?',
  },
  {
    id: 'V50',
    phase: 'Diagnostics',
    difficulty: 'advanced',
    question: 'What is the difference between a parser conflict and an ambiguity witness?',
    answer:
      'A parser-table conflict is a limit of one table construction; an ambiguity witness is two distinct derivations for the same terminal string. PixelCraft reports GRM003 for the conflict and GRM006 only when it finds an actual witness.',
    route: 'ambiguity',
    followUp: 'What does bounded ambiguity search mean when no witness is found?',
  },
  {
    id: 'V51',
    phase: 'Evidence',
    difficulty: 'intermediate',
    question: 'Which independent implementations are compared for correctness?',
    answer:
      'The DFA scanner is compared with the regex NFA simulator; TAC output is compared with an independent TAC interpreter; assembly is compared with a reference VM; generated JS is compared with both the VM and TAC oracle. Optimization equivalence also uses the TAC oracle.',
    route: 'checklist',
    followUp: 'Why is comparing one compiler engine to itself weak evidence?',
  },
  {
    id: 'V52',
    phase: 'Evidence',
    difficulty: 'advanced',
    question: 'What does “no false green” mean in the evaluation dashboard?',
    answer:
      'A requirement is green only when the actual implementation and fixture/test exist. Pending teacher approval, partial coverage and untested environments are shown as distinct statuses rather than being folded into “done”.',
    route: 'checklist',
    followUp: 'Which three items in this project are still pending teacher confirmation?',
  },
  {
    id: 'V53',
    phase: 'Foundations',
    difficulty: 'intermediate',
    question: 'Why does PixelCraft preserve source origin IDs through the pipeline?',
    answer:
      'Origin IDs connect lexical/AST origins to TAC, assembly and generated JS so a teacher can follow one construct through all phases. Optimized-away code is reported with its change history rather than assigned a fake surviving PC.',
    route: 'origin-inspector',
    followUp: 'What should be shown when an instruction is removed by DCE?',
  },
  {
    id: 'V54',
    phase: 'Foundations',
    difficulty: 'advanced',
    question: 'What is undecidable here, and how does the app stay honest?',
    answer:
      'General ambiguity of context-free grammars and termination of arbitrary programs are undecidable. Ambiguity search is bounded and reports “no witness found”, never “proved unambiguous”; runtime termination relies on explicit instruction and depth limits.',
    route: 'grammar-lab',
    followUp: 'What does the ambiguity result say after hitting its search cap?',
  },
  {
    id: 'V55',
    phase: 'Foundations',
    difficulty: 'basic',
    question: 'What is the difference between a compile error and a runtime error?',
    answer:
      'A compile error means a production phase rejected the source and later phases are skipped. A runtime error happens only after successful compilation and execution, e.g. an uncaught throw or budget/host failure. Runtime diagnostics never erase compiler artifacts.',
    route: 'diagnostics',
    followUp: 'Which phase is skipped after a semantic error?',
  },
  {
    id: 'V56',
    phase: 'Target analysis',
    difficulty: 'intermediate',
    question: 'Why is R0 excluded from allocation, and where does the return value live?',
    answer:
      'The approved ABI reserves R0 for return values, so the allocator only colours temps into R1–R3 (R4–R6 are scratch, R7 is the reserved frame pointer). A callee places its result in R0: the emitter moves a value living in R1–R3 or a spill slot into R0 first (MOV R0, src; RET R0), and the caller\'s CALL copies R0 into the destination. The verifier rejects any instruction that uses R7 as data, any RET that does not name R0 and any CALL/HOST that would write R0.',
    route: 'regalloc',
    followUp: 'What would break if the allocator used R0 for a temp that is live across a call?',
  },
  {
    id: 'V57',
    phase: 'Target analysis',
    difficulty: 'advanced',
    question: 'R1–R3 are callee-saved here. What makes that true, and how do you prove it?',
    answer:
      'Every activation gets its own register bank (makeFrame allocates a fresh r[8]), so a callee physically cannot overwrite the caller\'s R1–R3; the VM keeps one bank per frame on its explicit frame stack. The proof is tests/unit/abi.test.ts: a value computed before a call is still correct afterwards in both the reference VM and the generated JavaScript, and the generated module is asserted to create a per-frame bank.',
    route: 'regalloc',
    followUp: 'Which registers are caller-clobbered, and what does that mean for the emitter?',
  },
  {
    id: 'V58',
    phase: 'Code generation',
    difficulty: 'intermediate',
    question: 'How do you prove the JavaScript really comes from the assembly and not from the AST?',
    answer:
      'Three ways. Structurally, core/target/jsgen.ts imports only the assembled-program model, the hash helper and diagnostics - a unit test asserts it imports nothing from the AST, TAC or semantic layers. Behaviourally, changing a legal constant in the .pasm text and reassembling changes the generated program output while the source is untouched. And invalid assembly produces no JavaScript at all, because the verifier must pass first.',
    route: 'asm-js-map',
    followUp: 'What does the generated module contain instead of a tree walk?',
  },
] as const;
