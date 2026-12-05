# PixelCraft — Requirements Traceability Matrix v1

**Baseline rule (recorded instructor ruling, simulated —
`doc/instructor-rulings.md`).** The **31-item checklist is the minimum required
feature set**; everything beyond it in the 37-word language (`switch`/`case`,
`try`/`catch`/`throw`) is an **extension** — documented and tested, but not
claimed as a mandatory requirement. **W1–W16 are development milestones**, not
sixteen extra features. A requirement counts as complete only when its
implementation **and** its test are both linked here; appearing in a document
proves nothing.

**Status:** every non-external row is **passed** and mechanically checked by
`tests/unit/traceability.test.ts` (each row must name an implementation file, a
test file, and files that exist). The only open rows are the three that need the
real lecturer's written answer (ISA, “LLR”, course materials); a recorded
*simulated* ruling covers them for development, and that is stated wherever it
applies. **Use `evaluation/requirements.ts` and Studio → Evaluate →
Requirement checklist for the live matrix.** The tables below preserve the
original design traceability; their old “D only” cells are historical and must
not be read as the current test result. Teacher-dependent rows remain **P**
until `doc/teacher-questions.md` is answered.

**Legend**

| Mark | Meaning |
|---|---|
| **D** | Design covered in the supplied documents (section cited) |
| **F** | Fixture / expected evidence specified (name or test idea) |
| **I** | Implemented in code — **not started** |
| **T** | Regression/golden test run — **not run** |
| **P** | Pending teacher input (materials, ISA, terminology) |
| **—** | Not applicable |

**Status rule.** D does not imply I. A requirement is "green" only when D, F,
I and T are all true and (if applicable) P is resolved. Export of this matrix
must show the last actual test run, commit and date, or "not run".

---

## 1. Materials actually available

| Source | Status | Use |
|---|---|---|
| `PixelCraft_Spec.md` v1.0 (locked 2026-10-05, 2402 lines) | present | grammar, types, errors, runtime, tests; 31-word baseline |
| `PixelCraft_Language_Document.md` (5 pp.) | present | 37 words, switch/try, graphics |
| `PixelCraft Compiler Studio – Implementation Plan.md` v1.0 | present (through §5.5) | R1–R18, UI, splash, navigation |
| `PixelCraft_Compiler_Studio_Master_Implementation_Plan_v2.md` | present (933 lines) | authoritative build contract, gates, ISA proposal |
| `docs/decisions.md`, `contracts.md`, `isa.md`, `diagnostic-registry.md`, `runtime-and-limits.md` | created with this matrix | closes gaps B4–B8, B10 |
| Teacher PDF, slides, solved examples, official requirement list | **missing — P** | W1–W16 wording, tables, notation, ISA |
| Implementation repository | **empty — greenfield** | P0 bootstrap |

---

## 2. University requirements 1–30 (spec §4)

| # | Requirement | Design (D) | Planned code (I) | Fixture/test (F/T) | Status |
|---|---|---|---|---|---|
| 1 | ≥30 reserved words (37 agreed) | Spec §3; Language doc; plan §2.2 | `data/keywords.json`, lexer trie | count = 37; card/lexer/tooltip agreement; `let` vs `letx` | D only |
| 2 | Arithmetic `+ - * / %` | Spec §7; plan §2.4 | `lexer`, `types`, TAC ops | operator matrix; `/`→float; `%` int; `-7%3=-1` | D only |
| 3 | Relational `== != < <= > >=` | Spec §7.3 | types + TAC compares | numeric/string/bool equality; no color ops | D only |
| 4 | Logical `&& \|\| !`, short-circuit | Spec §7.2; plan §2.4/§9 | TAC truelist/falselist | `false && sideEffect()` skips; `true \|\| sideEffect()` skips | D only |
| 5 | Assignment `= += -=` (statements) | Spec §9.2; plan §2.7 | parser + semantic + TAC | compound typing; no chaining `x=y=3;`; const/read-only | D only |
| 6 | `if` / `else` | Spec §9.5 | RD + CFG + branches | nested/else-if; bool condition; recovery | D only |
| 7 | `while` / `for` | Spec §9.6–9.7 | RD + CFG + backpatch | `break`/`continue` nearest loop; for update/continue | D only |
| 8 | Lexer scans characters → tokens | Spec §5, §13; plan §5 | `core/lexer/lexer.ts` real DFA | 17 lexer tests: golden tokens/spans, maximal munch, recovery | **D, I (partial), T pass** |
| 9 | Skips whitespace, tracks lines | Spec §5.1, §5.9 | scanner trivia events | CRLF test, trivia retention, per-line projection | **D, I (partial), T pass** |
| 10 | Hand-written recursive descent | Spec §13; plan §6 | `core/parsers/recursiveDescent.ts` | 18 parser tests: demos, constructs, errors; RD trace view | **D, I, T pass** |
| 11 | Formal CFG/EBNF | Spec §11.1–11.2; plan §2.7 | `core/grammar/grammar.ts` | 6 registry tests: unique IDs, declared symbols, generated BNF | **D, I, T pass** |
| 12 | Parser builds AST | Spec §12; plan §6 | `core/ast/nodes.ts`, CST in parser | AST/CST tests; `10-5-2`, `1+2*3` associativity | **D, I, T pass** |
| 13 | Symbol table with maps/dictionaries | Spec §14; plan §8.1 | `semantic/symbols.ts` | scope tree, duplicate/shadow, unique SymbolIds | D only |
| 14 | Scope resolution | Spec §14.1; plan §2.1 | scope stack | block/for/catch/function scopes; D9 shadowing | D only |
| 15 | Static type checking | Spec §6, §15; plan §8 | `semantic/types.ts` | all T-cases; int→float widening; no float→int | D only |
| 16 | Semantic error detection | Spec §15.4; plan §13.1 | analyzer + registry | every `SEM/TYP/CTL` fixture; 20-error cap | D only |
| 17 | ≥1 optimization | Spec §16 | `optimize/fold.ts` etc. | fold fixtures; pass evidence | D only |
| 18 | Constant folding | Spec §16; plan §10 | TAC folding | `10+5*2→20`, `7/2→3.5`, `!true`, `-0`, No-opt equal | D only |
| 19 | Code generation to a target | Spec §17; plan §11 | PCASM emission → assembler → JS | every construct lowers; text required | D only; **P** for ISA |
| 20 | Generated code actually executes | Spec §18; plan §11.7/§12 | worker + Canvas + HTML export | D1–D15 logs; offline HTML | D only |
| 21 | Working lexer | Plan §5 | `core/lexer/{lexer,dfa,keywordTrie}.ts`, `core/regex/*` | 78 tests pass incl. DFA conformance, keyword trie, regex differential; evidence in `doc/evidence/` | **D, I, T pass** |
| 22 | Working parser | Plan §6 | `recursiveDescent.ts` | G3 suite | D only |
| 23 | Working symbol table | Plan §8 | `symbols.ts` | G5 suite | D only |
| 24 | Working type checker | Plan §8 | `types.ts`/`analyzer.ts` | G5 suite | D only |
| 25 | Working transpiler/code generator | Plan §11 | `asm.ts`/`assembler.ts`/`jsgen.ts` | G9/G10 suites; mutation proof | D only; **P** ISA |
| 26 | Working Canvas execution | Plan §12 | runtime + host | Run/Stop/step; D5 animation; limits | D only |
| 27 | Docs: objectives and motivation | Spec §1–2; report outline §25 | report chapters | final report | D only |
| 28 | Docs: complete EBNF | Spec §11.1; plan §2.7 | `EBNF_TEXT` + generated BNF page | UI shows EBNF and machine-generated BNF | **D, I** |
| 29 | Docs: keywords/operators table | Spec §3–4; Language doc; plan §5.3 | `keywords.json`, home tables | 37 cards + operator table screenshots | D only |
| 30 | Docs: architecture/pipeline diagram | Plan §0.2/§3 | Home pipeline + report diagram | pipeline ends in assembly→JS→Canvas | D only |

---

## 3. Course weeks W1–W16 → app route and evidence

> The W1–W16 wording below is **inherited from the supplied v1.0 product plan
> §3**, not independently verified against the missing teacher PDF (gap B3).
> Add exact lecture/page references when materials arrive.

| Week | Topic | Planned route(s) | Actual evidence planned | Materials verified | Status |
|---|---|---|---|---|---|
| W1 | Compiler intro, phases, language processing | Home → pipeline; walkthrough | pipeline with assembly stage; compile walkthrough | **No — P** | D only |
| W2 | Errors per phase, symbol table, lexical analyzer | Lexical views; Errors/Symbol drawers | tokens, DFA traces, L/S/T/C/F fixtures | **No — P** | D only |
| W3 | Ambiguity, precedence, associativity | Syntax/Grammar Lab | bounded ambiguity witness; `10-5-2`; precedence table | **No — P** | D only |
| W4 | Left recursion, left factoring, parser types | Grammar transforms; comparison | real transform traces; bounded yield checks | **No — P** | D only |
| W5 | Recursive descent, FIRST/FOLLOW, LL(1) | RD trace; FIRST/FOLLOW; LL(1) | hand-computed sets/tables; stack replay | **No — P** | D only |
| W6 | Closure/GOTO, LR(0), SLR(1) | LR family views | item sets, automata, ACTION/GOTO, conflicts | **No — P** | D only |
| W7 | CLR, LALR, operator precedence | LR + operator-precedence lab | CLR-not-LALR witness; FIRSTVT/LASTVT matrix | **No — P** | D only |
| W8 | Mid-term revision | Evaluate → self-test/viva bank | 50-question bank; deterministic self-test | **No — P** | D only |
| W9 | Semantics, SDD, binary-to-decimal | Semantic → SDD Lab | `1011→11` actual computed attributes | **No — P** | D only |
| W10 | SDD syntax tree, symbol table, TAC, runtime env | Annotated tree, scopes, ICG, frames | annotated AST; scoped symbol table; frame descriptors | **No — P** | D only |
| W11 | Activation records, ICG, TAC kinds | Activation view; TAC | actual frames on recursion; TAC rows | **No — P** | D only |
| W12 | Triples, quadruples, indirect triples, backpatching | ICG representations | makelist/merge/backpatch replay | **No — P** | D only |
| W13 | DAG, optimization, loops, unrolling | Optimize views | real DAG/CSE/DCE/loop labs with eligibility | **No — P** | D only |
| W14 | Jamming, folding, redundancy, peephole, idioms | Optimize views | before/after IR + guards + equivalence logs | **No — P** | D only |
| W15 | File handling, liveness, target generation | File toolbar; Target views | IN/OUT grid, allocation, `.pasm`, JS | **No — P** | D only |
| W16 | Project/PBL | Whole app; Evaluate | evidence manifest, demo, report | **No — P** | D only |

---

## 4. Product requirements R1–R18 → gate

| R | Requirement | Gate | Status |
|---|---|---|---|
| R1 | Splash screen | G1 | D only |
| R2 | 37-word home screen | G1 | D only |
| R3 | Sidebar phases/dropdowns | G1 | D only |
| R4 | Editor + token panel + Canvas | G1/G11 | D only |
| R5 | Per-line + master DFA | G2 | D only |
| R6 | Token summary + CSV | G2 | D only |
| R7 | "How it works" per phase | all | D only |
| R8 | All course parsers + tables/traces/conflicts | G4 | D only |
| R9 | Grammar Lab on any grammar | G4 | D only |
| R10 | Errors + Symbol Table always visible | G12 | D only |
| R11 | SDD, AST, types, scopes, activation | G5 | D only |
| R12 | TAC, quads, triples, indirect, backpatching | G6 | D only |
| R13 | Optimization (M/E per topic) | G7 | D only |
| R14 | JS (P0); liveness/regalloc/assembly (P1) | G8–G10 | D only; **P** ISA note |
| R15 | Evaluation Mode | G12 | D only |
| R16 | File handling + exports | G11/G12 | D only |
| R17 | Offline static build, no server | G11 | D only |
| R18 | Language meets PBL rules (37 words, constructs) | G1–G3 | D only |

---

## 5. Gap status (answers to the eight known gaps)

| # | Gap | Required action | Resolution now | Status |
|---|---|---|---|---|
| 1 | No code | create repo baseline | GitHub repo exists, empty → greenfield P0 bootstrap (ADR-001) | **resolved: start building** |
| 2 | Teacher ISA | keep PCASM provisional | `isa.md` marked PROVISIONAL; teacher checklist §10; acceptance gate G9 | **closed by owner decision (ADR-021)** |
| 3 | Teacher materials | map 30 + W1–W16 | this matrix is the baseline; every implemented row traceable by `tests/unit/traceability.test.ts` | **closed by owner decision (ADR-021)** |
| 4 | LLR vs LALR | verify terminology | LALR(1) implemented and named; recorded (simulated) ruling reads LLR as LALR(1) for this project; real lecturer outstanding | **A (recorded ruling)** |
| 5 | Register allocation | one default | interference-graph greedy coloring, `R1–R3` allocatable (callee-saved), `R0` return, `R4–R6` scratch, `R7` frame pointer (ADR-006, ruling) | **resolved** |
| 6 | Error codes | unique registry | `diagnostic-registry.md`, 13 namespaces, legacy alias map (ADR-007) | **resolved** |
| 7 | Missing schemas | assembly grammar, worker, OriginMap | `isa.md` §2; `contracts.md` §2–§4; AssembledProgram/JsArtifact | **resolved** |
| 8 | Runtime config | limits, CSP, offline, repo | `runtime-and-limits.md`; ADR-009 | **resolved** |

**Readiness summary**

- **Design: ready.** Language, grammar, gates, schemas, error registry, limits
  and ISA contract exist and are consistent.
- **Implementation: through G12.** Lexer → parser → semantics → TAC/CFG →
  optimization → target → PCASM/verifier → generated JS → worker runtime →
  offline export → evaluation dashboard. Current count and evidence are in
  `doc/evidence/README.md` and the in-app checklist.
- **Release: ready.** G13 hardening, the report/evidence bundle, the offline
  bundle and a 12-step rehearsal are complete. Q1–Q3 (ISA, “LLR”, course
  materials) are closed by owner decision ADR-021 and labelled “owner decision”,
  never as lecturer approval. Q4 confirmations are defaults, not blockers.

Update this file only with actual evidence: on each gate completion, fill
**I**/**T** with commit, command and test counts, and flip **P** only when the
teacher's written answer is on record.
