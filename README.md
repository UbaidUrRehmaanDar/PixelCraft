# PixelCraft Compiler Studio

An offline-capable educational compiler IDE for **PixelCraft**, a small,
statically typed, C-like DSL for 2D graphics and animation.

> **Current status: complete and submitted.** Every implementation, evidence and
> release check is closed; the three external questions (ISA, “LLR”, course
> materials) are closed by a recorded owner decision (ADR-021), which is a
> project decision and never claimed as lecturer approval.
> Every pipeline stage is real and consumes the previous stage's actual output:
> hand-written DFA scanner → recursive-descent parser (CST + AST) → typed AST,
> symbols and SDD traces → typed TAC/CFG with backpatching → verified
> optimizations → liveness, interference, register allocation and frames →
> PCASM assembly text → two-pass assembler + verifier → generated JavaScript →
> isolated worker + Canvas. A failed stage blocks the ones after it, and any
> panel without real data says **not run** instead of showing invented output.
> **PCASM, the LALR(1) terminology and the behaviour defaults are approved in a
> recorded instructor ruling** (`doc/instructor-rulings.md`) — a *simulated*
> ruling by the project owner acting as instructor, not the real lecturer's
> approval. It also fixes the register convention, so one real code change is
> outstanding (`RC-1`: `R1–R3` allocatable, `R0` reserved for returns); see
> `doc/implementation-checklist.md`. Real-lecturer confirmation, the real
> deadline and the real submission portal remain open.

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

PCASM is a **custom virtual educational ISA** — a documented register machine
with its own text form, assembler and verifier — **provisional pending teacher
acceptance**. It is not native machine assembly and not x86/MIPS/RISC-V/ARM/WAT.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production static build in `dist/` |
| `npm run preview` / `npm run serve` | Serve the built app locally |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/golden tests |
| `npm run test:e2e` | Playwright against the local dev server (uses system Chrome) |
| `npm run release:check` | typecheck → lint → unit → build → e2e in one command |
| `npm run release:manifest` | rewrite `doc/test-manifest.json` from a real run |
| `npm run release:bench` | stage timings for the demo corpus → `doc/performance.md` |
| `npm run release:bundle` | pack build + samples + docs + `SHA256SUMS.txt` under `release/` (`-- --minimal` for a smaller variant) |
| `npm run release:failures` | run the D14 failure corpus → `doc/evidence/d14-failure-log.md` |
| `npm run release:report-pdf` | render `doc/report.md` → `doc/report.pdf` with Chrome |
| `npm run serve:dist` | zero-dependency static server for `dist/` (no `npx` download) |
| `npm run release:verify-bundle` | drive the packaged bundle in Chrome (studio + standalone samples) |
| `npm run release:rehearse` | perform the twelve demo steps against the bundle → evidence + screenshots |
| `npm run compile -- <file.pxl> [flags]` | CLI; flags are documented in `--help` |

`release:manifest` never invents a count. Either pass the numbers taken from the
run you just did:

```bash
UNIT_TESTS=329 UNIT_FILES=38 E2E_TESTS=23 npm run release:manifest
```

or let it read the runners' own JSON reports, which is what CI does — it then
refuses to write anything if a test failed, was skipped or was flaky:

```bash
npx vitest run --reporter=default --reporter=json --outputFile.json=vitest.json
PLAYWRIGHT_JSON_OUTPUT_NAME=playwright.json npx playwright test --reporter=list,json
node scripts/release-manifest.mjs --vitest vitest.json --playwright playwright.json
```

Node 20+ (developed on Node 26), npm only. Install with `npm ci` when a lockfile
is present, otherwise `npm install`.

## Offline

The production build is a static bundle. Serve it locally with
`npm run serve`; this works without internet. A double-clickable
`dist/index.html` is **not** promised; use the local server, or
`npm run serve:dist` on a machine with Node but no network. Without Node, serve
the bundle with `python -m http.server 8080 --directory <bundle>/studio`, or open
one of the standalone `public/release/*.html` files directly in Chrome. Exported standalone
`.html` files are self-contained and were tested directly from `file://` in
Chrome with no network (see `doc/evidence/g11-offline-standalone.png`). Safari
and Firefox `file://` worker behavior is not claimed.

## Repository map

```
core/common/     Span, Diagnostic, Step/PhaseResult, limits, ids, keyword registry
core/lexer/      Tokens + hand-written explicit-state DFA scanner
core/testing/    Versioned fixture runner (no regenerated goldens)
ui/              React shell: splash, phase sidebar, editor, results tray, command palette
ui/theme.css     Captain design tokens: colour, shape, type, motion (base layer)
ui/shell.css     The shell layer on top: rail, top bar, evidence pages, status bar
cli/             Full-pipeline CLI (same core APIs, deterministic --run-ticks)
evaluation/      Requirement matrix, viva bank, demo script, self-test, release checks
data/            keywords.json — the single 37-word registry
doc/             Locked spec + master plan + ADRs + contracts + ISA + registry
tests/           Unit, differential and Playwright end-to-end tests
public/release/  Checked-in D1/D5 .pxl/.pasm/.js/.html release samples
```

Key documents: `doc/report.md` (release report and limitations),
`doc/decisions.md` (ADRs, gap closure), `doc/isa.md` (PCASM, provisional),
`doc/contracts.md` (worker/OriginMap/AssembledProgram),
`doc/diagnostic-registry.md`, `doc/runtime-and-limits.md`,
`doc/requirements-traceability.md`, `doc/accessibility.md`,
`doc/teacher-questions.md`.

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
  with passed/partial/not-tested/pending-teacher states; 58 viva questions; a
  12-question self-test with rationales; a 12-step demo walkthrough; and
  printable cheat sheets. Every sidebar destination resolves to a real page.
- **G13 Release hardening:** `evaluation/release.ts` records 14 acceptance
  checks with passed/partial/not-tested/pending-teacher states and nine visible
  limitations, rendered by a Release evidence page with a downloadable manifest.
  `npm run release:check` runs typecheck, lint, unit, build and browser suites;
  `npm run release:manifest` writes the counts from a real run into
  `doc/test-manifest.json` (no hand-edited numbers, and a unit test fails if the
  page and the shipped manifest drift apart). Checked-in D1/D5 `.pxl`, `.pasm`,
  `.js` and standalone `.html` samples under `public/release/` are produced by
  the current CLI. `doc/report.md` and `doc/accessibility.md` state what is
  verified and what is not.
- **G13 performance pass:** `doc/performance.md` records measured stage timings
  (demo corpus 5–6 ms end to end). The pass found and fixed two real quadratic
  defects — the line-start table was rebuilt for every span and symbol lookup
  scanned the whole scope — cutting a 149 kB source from ~2.6 s to ~1.33 s.
  `tests/unit/performance.test.ts` guards the corrected scope resolution and
  the scaling behaviour.
- **G13 demo rehearsal and packaging:** `tests/e2e/rehearsal.spec.ts` walks all
  twelve demo steps through the real UI and writes
  `doc/evidence/g13-demo-rehearsal.json`; `npm run release:bundle` produces a
  hash-verified offline bundle (Studio build, samples, report, timings,
  evidence) that is served locally, not double-clicked, with a `--minimal`
  variant for size-limited submissions. `npm run release:verify-bundle` then drives
  the packaged build and three bundled standalone samples in Chrome and fails if
  any of them does not compile, run and paint.
- **G13 demo corpus and failure corpus:** beyond D1/D5, the checked-in samples
  now include **D2** (folding/typing), **D3** (loop), **D4** (checkerboard),
  **D12** (forced spills), **D13** (`</script>` string safety) and **D15**
  (showcase), each with real `.pasm`, `.js` and standalone `.html` and an
  expected output verified by running the generated JavaScript. `npm run
  release:failures` runs the **D14** invalid corpus (14 cases across LEX, SYN,
  TYP, SEM, CTL and ASM) and records the actual CLI output in
  `doc/evidence/d14-failure-log.md`.
- **G13 presentation rehearsal:** `npm run release:rehearse` performs the twelve
  demo steps for real against the packaged bundle in Chrome at 1366×768 — compile,
  grammar analysis, register budget reduced to one with spill instructions read
  from the PCASM text, assembly→JS map, and a run that pauses, steps exactly one
  tick and stops. 33 checks, screenshots `doc/evidence/rehearsal/D01–D12.png`,
  passing in 2.8 s with no console errors.
- **G13 layout and report:** `tests/e2e/responsive.spec.ts` checks every sidebar
  destination at **1366×768** and **1920×1080** with no horizontal overflow, and
  `npm run release:report-pdf` renders the report to `doc/report.pdf` (the
  Markdown stays the source).

## What is deliberately absent right now

No teacher approval of the virtual ISA, terminology or course materials is
claimed: those three rows are closed by owner decision ADR-021, labelled
“owner decision” in the app. The execution trace is sampled from the generated dispatcher
rather than the reference VM oracle, accessibility is audited automatically
(axe-core, zero WCAG A/AA violations on all 73 screens) but not with a
screen-reader user, and no speedup is claimed from instruction counts. All of
this is listed in the app and in `doc/report.md` §11 instead of being hidden.

## Cutting a release

The published archive is produced by `.github/workflows/release.yml` (ADR-023),
never hand-uploaded, so the ZIP can no longer drift from the commit it claims:

```bash
git tag v0.1.1 && git push origin v0.1.1     # or: Actions → release → Run workflow
```

The workflow runs typecheck, lint, build, the unit suite and the browser suite,
writes `doc/test-manifest.json` from those two JSON reports, packs and verifies
the bundle, zips it, uploads it with `--clobber` and rewrites the release notes
with the exact byte size and SHA256. It fails — rather than publishing — if any
test failed, was skipped or was flaky, if the bundle fails verification, or if
the archive breaks the size limits.

The same steps run locally if you want the archive without CI:

```bash
npm run release:check
UNIT_TESTS=329 UNIT_FILES=38 E2E_TESTS=23 npm run release:manifest
npm run release:bundle && npm run release:verify-bundle && npm run release:zip
```

## Next gate

**None.** The implementation is complete and `release/pixelcraft-studio-0.1.0.zip`
is published and hashed by CI. The five questions that belong to the lecturer are
answered by the project owner and labelled `owner-decided` everywhere (ADR-021,
ADR-024) — the submission is final on those decisions, no external approval is
claimed, and none of it blocks sending the archive. If a written answer ever
arrives, `doc/open-items.md` lists the six edits that apply it in one commit.
