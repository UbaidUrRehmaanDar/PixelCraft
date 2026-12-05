# PixelCraft Compiler Studio

An offline-capable educational compiler IDE for **PixelCraft**, a small,
statically typed, C-like DSL for 2D graphics and animation.

> **Current status: P1 foundation + Phase 2 lexer + Phase 3 parser (honest, not a finished compiler).**
> The Studio shell, 37-word registry, contracts, diagnostic registry and
> fixture runner exist and are tested. A real hand-written DFA scanner produces
> tokens, spans, trivia, diagnostics and per-character transition events. The
> token table, summary, per-line DFA, lexical errors, master DFA, keyword trie
> and regex→NFA→DFA lab are live. A full recursive-descent parser now builds a
> CST and AST, records its call trace and recovers from syntax errors. Semantic
> analysis and later phases are **not** implemented, and every unbuilt panel
> says **not run** instead of showing invented data. The JavaScript backend will
> accept only a verified PCASM assembled program — never the AST directly.

## Language target

37 reserved words · `int float string bool color void` ·
`if / else if / else / switch` · `while / for` · functions with direct
recursion · `try / catch / throw` · Canvas drawing and a fixed 60 Hz
`on_render` block.

Pipeline:

```
.pxl → lexer (real DFA) → RD parser (CST + AST) → semantic/types/SDD
     → typed TAC + CFG + backpatching → optimization
     → liveness + register allocation + frame layout
     → PCASM assembly text → assembler + verifier
     → assembly→JS → Canvas
```

PCASM is a **documented virtual register machine, provisional pending teacher
acceptance**; it is not native x86/MIPS/RISC-V/WAT.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production static build in `dist/` |
| `npm run preview` / `npm run serve` | Serve the built app locally |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/golden tests |
| `npm run test:e2e` | Playwright (installs browsers separately) |
| `npm run compile -- <file.pxl> [flags]` | CLI; flags are documented in `--help` |

Node 20+ (developed on Node 26), npm only. Install with `npm ci` when a lockfile
is present, otherwise `npm install`.

## Offline

The production build is a static bundle. Serve it locally with
`npm run serve`; this works without internet. A double-clickable
`dist/index.html` is **not** promised; use the local server. Exported standalone
`.html` files are self-contained and were tested directly from `file://` in
Chrome with no network (see `doc/evidence/g11-offline-standalone.png`). Safari
and Firefox `file://` worker behavior is not claimed.

## Repository map

```
core/common/     Span, Diagnostic, Step/PhaseResult, limits, ids, keyword registry
core/lexer/      Tokens + hand-written explicit-state DFA scanner
core/testing/    Versioned fixture runner (no regenerated goldens)
ui/              React shell: splash, sidebar, home, editor, docks
cli/             Full-pipeline CLI (same core APIs, deterministic --run-ticks)
data/            keywords.json — the single 37-word registry
doc/             Locked spec + master plan + ADRs + contracts + ISA + registry
tests/           Unit, differential and Playwright end-to-end tests
```

Key documents: `doc/decisions.md` (ADRs, gap closure), `doc/isa.md` (PCASM,
provisional), `doc/contracts.md` (worker/OriginMap/AssembledProgram),
`doc/diagnostic-registry.md`, `doc/runtime-and-limits.md`,
`doc/requirements-traceability.md`, `doc/teacher-questions.md`.

## What works now

- Real scanner over explicit deterministic states, maximal munch, keyword
  lookup after the full identifier, CRLF-aware spans, comments/whitespace
  trivia, lexical recovery for `@`, `3.`, `12abc`, lone `&`/`|`, bad escapes,
  unterminated strings and integer overflow.
- Token table (EOF/trivia toggles), token summary by kind, per-line DFA
  projection from the actual transition events, lexical error cards.
- Master DFA generated from the same transition registry the scanner is tested
  against (20 states, 64 transitions), with table and copyable DOT.
- Keyword trie built from the 37-word registry, with terminal table and search.
- Restricted regex lab: Thompson NFA, subset-construction DFA, input simulation,
  tables and diagrams; malformed patterns report GRM001 with a position.
- Machine-readable grammar registry (61 productions), generated BNF, and a
  grammar page listing EBNF/BNF by rule.
- Recursive-descent parser for every language construct: functions, if/else-if,
  while, for, switch, try/catch, throw/return/break/continue, calls, colors and
  read-only assignment. It builds a distinct CST and AST with spans.
- Panic-mode recovery with SYN001–SYN006, bounded diagnostics, guaranteed
  progress, and proof that every token is consumed exactly once.
- RD trace, CST/AST tree and syntax-error views.
- Registry/diagnostic/limit contracts and a versioned fixture runner.
- CLI loads and validates a source file then refuses to emit fake artifacts.
- **G4 Grammar Lab:** nullable/FIRST/FOLLOW fixed points, LL(1) table and
  driver, LR(0)/SLR(1)/CLR(1)/LALR(1) item sets and ACTION/GOTO tables,
  operator precedence (FIRSTVT/LASTVT) with unit-closure matching, bounded
  ambiguity witnesses, and left-recursion/left-factoring transformations.
- **G5 Semantic Lab:** scope graph with stable symbol IDs, immutable typed-AST
  side table, widening and color normalization, const/read-only checks,
  built-in signatures and argument ranges, switch/throw/catch rules, launch
  (`canvas`/`on_render`) checks, literal-only zero-divisor validation,
  completion facts, SDD attribute records, binary-to-decimal SDD lab and
  conceptual activation frames. CLI runs lexer → parser → semantic analysis
  with `--tokens`, `--ast`, `--symbols`, `--trace` and `--json`.
- **G6 ICG:** typed non-SSA TAC with resolved slots, temps, labels, effects and
  source origins; quadruples/triples/indirect triples; real makelist/merge/
  patch backpatching with a mutation log; basic blocks and CFG with normal and
  exceptional edges, handler-depth and must-definition verification; and an
  independent TAC interpreter oracle with host/draw logs. CLI `--tac` prints
  the real IR and CFG summary.
- **G7 Optimization:** real constant folding (nested literals, float division,
  JS `%`, strings, booleans, negative zero, safe-integer guard), local value
  numbering CSE with store/call invalidation, CFG backward-liveness DCE,
  peephole rewrites, block DAGs, natural-loop discovery, invariant hoisting,
  canonical loop unrolling, rejected jamming, target-idiom classification,
  CFG verification after each pass, change records and differential TAC-oracle
  equivalence. CLI supports `--tac`, `--no-opt` and a real optimized TAC `-o`
  artifact.
- **G8 Target analysis:** fixed-point may-liveness over normal and exception
  CFG edges with iteration replay and per-instruction live sets; conservative
  interference graphs; deterministic greedy colouring into `R0–R3`; forced
  spills assigned real frame slots; slot-index activation layouts with logical
  VM headers. CLI `--target` and `--registers 1–4` expose the same analysis.
  Real `LDS`/`STS` spill accesses are emitted by G9.
- **G9 PCASM assembly:** instruction selection from allocated TAC into versioned
  `.pcasm` text with typed constants, frame/global slots, labels, real spill
  loads/stores and origin comments. A string-aware two-pass assembler resolves
  labels and produces decoded instructions. The 12-rule verifier checks
  signatures, operand/tag types, definite register definition, handler balance
  and return/terminator correctness. A reference VM executes the decoded
  program for differential evidence. CLI adds `--asm` and `assemble`. PCASM is
  a virtual ISA, **not** native machine code.
- **G10 Assembly → JS:** the JavaScript backend consumes only a verified
  `AssembledProgram`, emits a deterministic module with a dispatcher case for
  every assembly instruction, explicit PC/frame/register/slot code, a
  trampoline frame stack, safe constant serialization, provenance hashes and a
  synchronized assembly-line → JS-line map. Generated JS is executed in tests
  against the TAC oracle and reference VM; CLI adds `--js` and
  `translate <file.pasm>`. Nothing from AST or TAC is imported by this backend.
- **G11 Runtime and Canvas:** Run executes generated JavaScript in an isolated
  Blob worker with the fixed host bridge, explicit init/tick API, fixed 1/60 s
  simulation time, pause/resume/step/stop/restart and stale-frame labelling.
  Canvas commands are bounded and rendered on the main thread; console output
  keeps a bounded tail with a dropped-line count. The Execution pages show
  instrumented generated-JS samples (function/PC/opcode/registers/slots and
  assembly/source mapping), runtime errors and caught throw events. Self-
  contained offline HTML embeds only generated JS and the fixed runtime; it was
  tested from `file://` with no network. CLI adds `--run-ticks N` and
  `--html -o out.html`.
- **G12 Evaluation dashboard:** a global diagnostic catalogue with source caret
  excerpts and phase-stop status; a cross-phase origin inspector joining TAC →
  assembly PC → generated-JS line → sampled runtime; a 33-row requirement matrix
  with passed/partial/not-tested/pending-teacher states; 55 viva questions; a
  12-question self-test with rationales; a 12-step demo walkthrough; and
  printable cheat sheets. Every sidebar destination resolves to a real page.

## What is deliberately absent right now

No final release report, packaged evidence bundle or teacher approval. Q1–Q3
remain pending. The Execution trace is sampled from the generated dispatcher,
not the reference VM oracle; the reference VM remains separate G9 evidence.
The origin inspector does not yet join token/CST IDs into the same graph.

## Next gate

**G13:** release hardening — full test manifest, final report/demo bundle,
performance and accessibility pass, and an honest release checklist that keeps
teacher-pending items separate from implementation evidence.
