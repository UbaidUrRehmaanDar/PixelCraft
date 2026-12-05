# PixelCraft Compiler Studio — Release Report

**Scope:** implementation through G13 (release hardening). This report describes
code that is present in this repository. It does not claim teacher approval of
the virtual ISA, terminology or course materials; those questions remain
pending and are listed in §12.

**Repository:** single npm package. Node 20+ (verified on Node v26.13.1, npm
11.20.0), React 19, Vite, TypeScript strict, Vitest and Playwright/Chrome.

---

## 1. Objectives

PixelCraft is an offline educational compiler studio for a small statically
typed C-like graphics language. The artefact chain is deliberately vertical:

```text
.pxl source
  → explicit lexical DFA
  → recursive-descent parser (CST + AST)
  → typed AST / symbol tables / SDD traces
  → typed TAC + CFG + backpatching
  → verified optimization
  → liveness / interference / register allocation / frames
  → PCASM assembly text
  → two-pass assembler + verifier
  → generated JavaScript
  → isolated worker + Canvas
```

The studio does not stop at diagrams. Each production stage consumes the
previous stage's real output and blocks downstream stages when it fails.

## 2. Language

- Exactly **37 reserved words**, frozen in `data/keywords.json`; the registry is
  the single source of truth for the scanner, UI and tests.
- Static types: `int`, `float`, `string`, `bool`, `color`; `void` only for
  function returns. `int` widens to `float`; there is no implicit narrowing.
- Statements: declarations, assignment/compound assignment, `if`/`else`,
  `while`, `for`, `switch` without fall-through, `break`/`continue`, `return`,
  `try`/`catch`/`throw`, `canvas(...)`, `on_render`, function declarations and
  built-in graphics calls.
- JavaScript numeric semantics are used for generated code: `/` produces float,
  `%` requires integers, negative zero is preserved, and a statically known zero
  divisor is a type error.

## 3. Lexical analysis

`core/lexer/dfa.ts` declares an explicit 20-state DFA with 64 transitions.
`core/lexer/lexer.ts` scans characters through that table with maximal munch and
the last accepting state. Tokens carry kind, raw lexeme, decoded value and a
UTF-16 span with 1-based line/column positions. CRLF and tab handling are
tested. A keyword trie is built from the 37-word registry rather than a second
hard-coded list. Recovery diagnostics are bounded.

The UI exposes the token table, token summary, line-by-line DFA events, the
complete DFA, the keyword trie and a regex → NFA → DFA lab. The lab is a real
Thompson construction and subset construction, not a static illustration.

## 4. Syntax analysis

`core/grammar/grammar.ts` is the production grammar registry (61 productions).
`core/parsers/recursiveDescent.ts` builds both a CST and an AST with bounded
panic recovery (SYN001–SYN006). The Grammar Lab separately parses arbitrary BNF,
then computes:

- nullable/FIRST/FOLLOW fixed points;
- LL(1) tables and a real predictive driver;
- LR(0), SLR(1), CLR(1) and LALR(1) item sets/tables, including merge evidence;
- operator-precedence relations and parsing;
- left-recursion elimination and left factoring;
- bounded ambiguity witnesses.

A parser conflict is not reported as an ambiguity proof. A bounded search that
finds no witness says “no witness found”, never “unambiguous”.

## 5. Semantics and SDD

`core/semantic/analyzer.ts` performs name resolution, scope checking, constant
checking, type checking, return/control-flow checks and canvas validation. The
AST is not mutated: annotations live in side tables keyed by node ID, with a
typed projection for views. Symbol IDs are stable within a compilation.

The studio displays synthesized/inherited attributes, an annotated tree, AST,
scope tree, type derivation, lookup traces, activation records and diagnostic
cards. The binary-to-decimal SDD lab is a separate conceptual demo, not a fake
production trace.

## 6. Intermediate code, CFG and backpatching

`core/icg/generate.ts` lowers typed AST to non-SSA typed TAC with resolved
slots/temps/labels, effects and origin IDs. Backpatching uses real
`makelist`/`merge`/`patch` operations; unresolved targets block later phases.
The CFG builder creates basic blocks and normal/exception edges. Handler depth
is path-sensitive, and normal control flow may not enter a catch.

Representations include TAC, quadruples, triples and indirect triples. An
independent TAC interpreter serves as an oracle for differential tests; it is
not the production Run path.

## 7. Optimization

`core/optimize/` applies guarded passes:

- constant folding with JavaScript semantics, unsafe-integer rejection,
  non-finite rejection and negative-zero preservation;
- local value-numbering CSE with store/call invalidation;
- backward-liveness DCE that preserves calls, stores and throws;
- conservative loop analysis, preheader proof and invariant motion; unrolling
  is canonical and jamming is rejected without an independence proof;
- peephole rewrites and target-idiom classification.

Every pass returns new IR, records changes, rebuilds the CFG and is checked
against the TAC oracle for observable equivalence. A failed transformation is
reported and rolled back; `--no-opt` disables optional rewrites but never
validation, TAC, assembly or JavaScript translation.

## 8. Target analysis and PCASM assembly

Liveness is a fixed-point may-analysis over normal and exception edges.
Interference is conservative (simultaneously live and read-together values).
Greedy colouring assigns R1–R3; R0 carries return values, R4–R6 are scratch and
R7 is the reserved frame pointer. A value returned from `R1–R3` or a spill slot
is moved into `R0` before `RET`, so every return path names `R0`. Forced
spills receive distinct frame slots.

PCASM is a **custom virtual educational ISA** — a register machine with its own
`text` form, assembler and verifier, **not native machine assembly** and not
x86/MIPS/RISC-V/ARM/WAT. The emitter
produces versioned `.pcasm` text with typed constants, globals, slots, labels,
real `LDS`/`STS` spill accesses and origin comments. The two-pass assembler
parses text into decoded instructions, resolves labels to PCs and computes a
SHA-256 text hash.

The 12-rule verifier checks header/order, canvas/globals, entry/render
signatures, parameter/slot metadata, label/register/global/slot/constant
references, definite register definition and type dataflow, handler balance,
return/terminator correctness, call/type checks, reachability and resource
limits. Invalid assembly produces no program and never executes. A reference VM
provides independent execution evidence.

## 9. Assembly → JavaScript and runtime

`core/target/jsgen.ts` accepts only a verified `AssembledProgram`. It emits one
dispatcher case per decoded instruction with explicit registers, slots,
globals, PC transitions, a trampoline frame stack, handler stacks and host
calls. Constants are serialized safely, including `-0`, escaped strings,
`<`, U+2028 and U+2029. The generated module exposes `init`, `tick`, `reset`,
`state`, trace instrumentation and a standalone `run` convenience method.
Assembly and generated-JS hashes tie the versions together.

`core/runtime/workerSource.ts` builds a fixed execution worker around that
generated module. The main thread validates versioned batches and draws bounded
canvas commands. Run, Pause, Resume, Step, Stop and Restart are wired to the
worker. Stop terminates it immediately. An uncaught throw stops animation with
`RUN001`; budgets, depth and host faults use RUN002–RUN007. Execution traces are
sampled and visibly bounded.

Standalone HTML embeds only the generated module and fixed runtime. It has no
network asset and was tested from `file://` in Chrome. It reports `RUN006` when a
worker cannot start; there is no silent AST/source fallback.

## 10. Testing and results

Commands:

```text
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test
```

The recorded release manifest is `doc/test-manifest.json`; the live in-app
status is in **Evaluate → Release evidence** and **Evaluate → Requirement
checklist**. Test categories include:

- lexer/DFA conformance, maximal munch, numbers, strings, spans;
- parser/CST/AST and recovery;
- Grammar Lab FIRST/FOLLOW, LL(1), LR variants, ambiguity and transforms;
- semantics/types/scopes/SDD/activation;
- TAC/backpatching/CFG/interpreter;
- optimization passes and differential equivalence;
- liveness, interference, allocation, spills and frames;
- assembler/verifier/VM and assembly mutation bypass;
- generated-JS parity with VM/TAC and forced spills;
- worker runtime, Canvas pixels, pause/step/stop, `RUN001`, infinite-loop
  budget, offline `file://` export;
- evaluation pages, diagnostics with caret excerpts, origin links and every
  sidebar destination;
- release evidence: the shipped manifest is asserted equal to the counts the
  Release page renders, so a stale number fails `npm test` instead of shipping;
- checked-in D1/D5 `.pxl`/`.pasm`/`.js`/`.html` samples exist and are non-empty.

The browser suite dismisses the splash through one shared helper
(`tests/e2e/studio.ts`) that tolerates the splash auto-closing, so a test cannot
fail merely because it lost a click race with the 1.6 s timer.

`npm run release:check` chains typecheck → lint → unit → build → e2e;
`npm run release:manifest` rewrites the manifest from a real run and refuses to
run without explicit counts; `npm run release:bundle` packs the build, samples,
report and evidence with a SHA-256 manifest.

### 10.1 Performance

`doc/performance.md` records stage-by-stage timings from
`npm run release:bench`: the demo corpus compiles end to end in 5–6 ms, and
growth is roughly linear (a 4× larger synthetic source costs ~3.5× the time).
That pass found and fixed two genuine quadratic defects — the line-start table
was rebuilt per span, and symbol lookup scanned the whole scope — which cut a
149 kB source from ~2.6 s to ~1.33 s, with semantic analysis dropping from
1 609 ms to 96 ms. `tests/unit/performance.test.ts` guards both the corrected
scope resolution and the scaling behaviour.

### 10.2 Demo corpus

`public/release/` ships eight sources with their real `.pasm`, `.js` and
standalone `.html`: D1 (shapes), D2 (folding and typing, prints `20`, `3.5`,
`-1`), D3 (loop, 10 rectangles), D4 (checkerboard, 100 draws), D5 (animation),
D12 (six live parameters, forced spills, prints `21`), D13 (`</script>` and
quoted text as literal output) and D15 (showcase with helpers, switch colours and
a guarded catch). Expected outputs in `public/release/README.md` were checked by
running the generated JavaScript, not by reading the source.

The D14 invalid corpus lives in `public/release/failures/`; `npm run
release:failures` runs all fourteen cases through the real CLI and writes the
captured output and exit codes to `doc/evidence/d14-failure-log.md`. The script
fails if a case unexpectedly succeeds.

### 10.3 Packaged bundle verification

`npm run release:verify-bundle` serves the packaged `studio/` folder with the
zero-dependency server, compiles and runs the default program in Chrome and
requires painted canvas pixels; it then opens three bundled standalone samples
from `file://` and checks their log output (D2 must print `20` and `3.5`), and
finally asserts that the report PDF, manifest, performance notes and evidence are
inside the bundle. It fails on any of those, so a broken package cannot be
shipped while the source tests are green.

### 10.4 Presentation rehearsal

Two rehearsals run, because they prove different things.

`tests/e2e/rehearsal.spec.ts` (inside the suite) selects each of the twelve demo
steps, presses its “Open <route>” button and asserts the destination renders a
real heading and no placeholder — the script matches the shipped UI.

`npm run release:rehearse` performs the demo for real: it serves the **packaged
bundle** with the zero-dependency server, opens Chrome at **1366×768**, and drives
each step with the action the script asks for — compile, open the token table,
run the Grammar Lab analysis, reduce the register budget to one and read the
spill instructions out of the PCASM text, open the assembly→JS map, run the
animation until canvas pixels appear, then pause, step exactly one tick and stop.
Every step asserts on visible content (33 checks in total), is screenshotted to
`doc/evidence/rehearsal/D01–D12.png`, and is timed. The recorded run passes all
twelve steps in **2.8 s** with no console errors.

That is a rehearsal on the designated presentation environment. A different
physical machine, another browser or a real projector is still untested, and the
checklist note says so.

Evidence screenshots in `doc/evidence/` are captured by Playwright from the
actual app. They are not mockups.

## 11. Release and limitations

The release checklist in `evaluation/release.ts` separates passed, partial,
not-tested and pending-teacher items. Known limitations include:

- PCASM approval is pending (Q1);
- the execution trace is sampled, not a full debugger;
- the origin inspector does not yet join token/CST IDs;
- ambiguity search and execution are bounded;
- optimized speedups are not claimed from instruction counts;
- only Chrome `file://` offline export is verified;
- the full Studio static build is served locally, not double-clicked;
- accessibility has labels/focus/reduced-motion but no full screen-reader audit;
- the rehearsal ran in Chrome at 1366×768 on the development machine against the
  packaged bundle; a different physical machine, another browser or a real
  projector is untested;
- performance is measured on one developer machine (see `doc/performance.md`);
- layout was checked at 1366×768 and 1920×1080 in Chrome only; other browsers
  and real projectors are untested;
- the PDF is rendered locally with Chrome, so its pagination is not guaranteed to
  match another machine's printer;
- the packaged bundle is served locally, not double-clicked, and is git-ignored
  because it contains build output.

These limitations are shown in the app rather than hidden in a release note.

## 12. Teacher questions and recorded rulings

**Status:** Q1–Q5 are answered in a *simulated* ruling (see below); the real
lecturer's written reply is still outstanding, and these were the questions:

1. **Q1 ISA:** Is virtual PCASM acceptable, or is a native/conventional ISA
   required? If required, the target and assembly-to-JS backend must change.
2. **Q2 terminology:** What does “LLR” mean in the course? The implementation is
   **LALR(1)** and is named and documented as such; “LLR” is recorded as the
   course's term. Whether “LLR” denotes LALR(1) is **unconfirmed** and is not
   asserted here — no synonym is claimed without course evidence.
3. **Q3 materials:** Course slides, solved examples, official 30-requirement
   list and the exact W1–W16 mapping are missing. The current coverage map is
   inherited from the supplied plan and is not independently verified.
4. **Q5 grading:** The marking breakdown between code, demo/viva and report is
   unknown. This project therefore does **not** assume those three carry equal
   weight, and nothing here is prioritised on that guess; the rubric or
   assignment sheet would settle it.

### Recorded rulings (simulated)

Q1–Q5 were answered by the project owner writing in the instructor's role and
are recorded in `doc/instructor-rulings.md`: PCASM approved (conditional on the
real five-stage pipeline), LLR read as LALR(1) with the mandated merge witness,
the 31-item checklist as the minimum baseline with the 37-word additions treated
as extensions, W1–W16 as milestones, the six behaviour defaults approved with
clarifications, and grading at 50 % implementation / 30 % demo-viva / 20 %
report.

Those answers are **not** the real lecturer's approval and they establish no real
deadline, portal or rubric; they are labelled simulated wherever they appear. The
one implementation change they force is the register convention (`R0` reserved
for returns, `R1–R3` allocatable and callee-saved), tracked as `RC-1` in
`doc/implementation-checklist.md` together with the twelve-section report
restructure (`RPT-1`).

No teacher approval is inferred from passing tests, and no mark weighting is
inferred from the absence of a rubric.

## 13. Reproduction

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npx playwright test
npm run dev -- --port 5189
```

Optional release artifacts:

```bash
npm run release:bench      # stage timings → doc/performance.md table
npm run release:failures   # D14 failure corpus → doc/evidence/d14-failure-log.md
npm run release:report-pdf # doc/report.md → doc/report.pdf (Chrome print)
npm run release:bundle     # release/pixelcraft-studio-<version>/ + SHA256SUMS.txt
npm run release:verify-bundle  # drive the packaged bundle + samples in Chrome
npm run serve:dist         # zero-dependency static server for the build
```

CLI examples:

```bash
npx tsx cli/main.ts public/release/d5-animation.pxl --asm -o out.pasm
npx tsx cli/main.ts public/release/d5-animation.pxl --js -o out.js
npx tsx cli/main.ts public/release/d5-animation.pxl --html -o out.html
npx tsx cli/main.ts public/release/d5-animation.pxl --run-ticks 3
```

The checked-in samples under `public/release/` were generated by these paths.

## 14. Conclusion

Every stage the project set out to build exists and is exercised on real data:
a hand-written DFA scanner, a recursive-descent parser with CST and AST, typed
semantics with symbol tables and SDD records, typed TAC with real backpatching,
an optimizer whose output is checked against a TAC oracle, liveness and
interference analysis with greedy allocation and frame layout, PCASM text with a
two-pass assembler and a twelve-rule verifier, a JavaScript backend that accepts
only verified assembly, and an isolated worker that paints Canvas pixels. A
failed stage blocks the ones after it, and unbuilt or unmeasured pages say so.

The release work itself found real defects rather than confirming a story: two
quadratic hot paths that made large sources unusable, a verifier rule that
rejected correct programs, and unreachable code that produced an out-of-range
label. Each is now fixed and guarded by a regression test.

What remains is acceptance, not implementation: the teacher's ISA approval (Q1),
the meaning of “LLR” (Q2), the missing course materials (Q3), the marking
breakdown (Q4) and the rehearsal on the presentation machine. Those are recorded
as pending everywhere they appear, including in the app.

## 15. References

- `doc/PixelCraft_Spec.md` — language specification.
- `doc/PixelCraft_Compiler_Studio_Master_Implementation_Plan_v2.md` — build contract and gates.
- `doc/decisions.md` — ADRs and gap closures.
- `doc/contracts.md` — worker protocol, OriginMap and `AssembledProgram`.
- `doc/isa.md` — PCASM (provisional); `doc/diagnostic-registry.md` — error codes.
- `doc/requirements-traceability.md` — requirement map (unverified rows marked).
- `doc/teacher-questions.md` — Q1–Q4 as sent to the teacher.
- `doc/performance.md` — measured timings; `doc/accessibility.md` — accessibility notes.
- `doc/evidence/` — screenshots, demo-rehearsal log and the D14 failure log.
- Aho, Lam, Sethi, Ullman, *Compilers: Principles, Techniques and Tools* — standard
  algorithms (LL/LR construction, SDD, TAC, liveness, graph colouring) that this
  implementation follows and documents per page.
