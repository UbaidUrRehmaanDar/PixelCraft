# Evidence — G2 through G13 (… runtime, evaluation dashboard and release)

Captured in local Chrome against the built Studio (`npm run dev`, 1440-wide viewport; G5–G12 pages at 1440×1300).
These are actual screenshots, not mockups.

| File | What it shows |
|---|---|
| `g2-home-after-compile.png` | Compact workspace after Compile: real token count and the results tray |
| `g2-project-overview.png` | Project overview: the twelve-stage pipeline map, the assembly gate and the honest status rule |
| `g2-master-dfa.png` | 20-state / 64-transition master DFA graph and the full transition table |
| `g2-keyword-trie.png` | Keyword trie built from the 37-word registry, with terminal table |
| `g2-regex-lab.png` | `(a|b)*abb` built by Thompson construction + subset construction, simulation and tables |
| `g3-grammar.png` | 61-rule registry, selected rule, EBNF and generated BNF (134 lines) |
| `g3-rd-trace.png` | Real recursive-descent enter/consume/return/error/recover events |
| `g3-parse-tree.png` | Distinct CST and AST views, switchable, with spans |
| `g4-grammar-lab-ll1.png` | Grammar Lab: nullable/FIRST/FOLLOW and conflict-free LL(1) table + driver |
| `g4-grammar-lab-lalr.png` | Canonical LR(1) vs LALR(1): merged states and merge-induced conflicts |
| `g4-grammar-lab-operator.png` | FIRSTVT/LASTVT relations and accepted operator-precedence parse |
| `g5-symbol-table.png` | Scope tree, stable symbol IDs, uses and symbol entries |
| `g5-sdd.png` | Real SDD attribute records and the `1011 → 11` binary-to-decimal lab |
| `g5-activation.png` | Conceptual activation frames with globals and no invented offsets |
| `g6-tac.png` | Typed TAC listing with spans, effects and origins |
| `g6-backpatching.png` | Real makelist/merge/patch mutation log |
| `g6-basic-blocks.png` | Leaders, terminators, predecessors/successors and unreachable blocks |
| `g6-cfg.png` | CFG graph and normal/exception edge table |
| `g6-tac-interpreter.png` | Independent TAC oracle output, host log and instruction trace |
| `g7-constant-folding.png` | Real fold records and optimized instruction count |
| `g7-dag.png` | Per-block value DAG with shared nodes and current labels |
| `g7-loop-lab.png` | Natural-loop eligibility, executed unrolling and lab equivalence |
| `g7-before-after.png` | Pass order, counts, change records and TAC-oracle equivalence |
| `g8-liveness.png` | Loop CFG liveness with USE/DEF/IN/OUT and fixed-point status |
| `g8-interference.png` | Interference graph with degree and spill markers |
| `g8-regalloc.png` | Greedy colouring order, blocked registers and forced spill |
| `g8-register-budget.png` | Recompute with a one-register budget and more spills |
| `g8-frame-layout.png` | Slot-index activation frame and logical header |
| `g9-assembly.png` | Complete emitted PCASM text with origin comments |
| `g9-reference-vm.png` | Reference VM output, globals and instruction trace |
| `g9-verifier.png` | Twelve verifier rules and decoded program evidence |
| `g9-mutation.png` | Legal constant mutation reassembled into different output |
| `g9-invalid-opcode.png` | Invalid opcode rejected with no program and no execution |
| `g10-asm-js-map.png` | Synchronized assembly instruction → generated JS line mapping |
| `g10-generated-js.png` | Real generated JavaScript dispatcher module |
| `g11-canvas.png` | Generated-JS worker running D5: real canvas pixels plus frame/time/draw count |
| `g11-vm-trace.png` | Instrumented dispatcher samples with registers, slots and asm/source mapping |
| `g11-runtime-error.png` | Uncaught `RUN001` throw with PC, message, thrown value and event row |
| `g11-offline-standalone.png` | Exported standalone HTML running from `file://` with no network |
| `g12-checklist.png` | Requirement matrix with passed/partial/not-tested/pending-teacher counts |
| `g12-viva.png` | Viva question bank with search, answer and in-app evidence link |
| `g12-self-test.png` | Self-test with unanswered count and revealed rationales |
| `g12-diagnostics.png` | Diagnostic catalogue phase statuses and honest empty current-diagnostics state |
| `g12-diagnostic-codes.png` | Locked primary-code registry grouped by phase |
| `g12-origin.png` | TAC row linked to assembly PC, JS line and sampled runtime registers |
| `g13-release.png` | Release evidence page: manifest counts, 15 acceptance checks and visible limitations |
| `g13-demo-rehearsal.json` | Automated walkthrough of all twelve demo steps: destination heading and open time per step |
| `d14-failure-log.md` | D14 failure corpus: captured CLI output and exit code per case |
| `g13-report-pdf-preview.png` | First page of the rendered report PDF (same HTML that is printed) |
| `rehearsal/D01–D12.png` | Packaged app at 1366×768, one screenshot per demo step |
| `g13-presentation-rehearsal.json/.md` | Twelve-step rehearsal log: per-step checks, timings and scope |

**Automated evidence**

- `npm test` — 315 tests pass across 36 files, including lexer/DFA conformance,
  parser/CST/AST, Grammar Lab, semantics, ICG, optimization, target analysis,
  assembly/assembler/VM tests, runtime, execution and evaluation-data/view tests.
- `npx playwright test` — 20 end-to-end tests pass, including canvas pixels,
  pause/frame stability, single-tick step, Stop, `RUN001`, bounded infinite loop,
  standalone download, offline `file://` execution, evaluation views, real
  diagnostic excerpts and every sidebar destination.
- Conformance test: every scanner transition in the corpus must exist in
  `core/lexer/dfa.ts`; every declared state must be reached.
- Differential test: DFA acceptance equals independent NFA simulation for all
  strings over `{a,b}` up to length 5.

**Honest limits**

- DFA minimisation is not implemented (optional P2 topic); the Lab says so.
- The regex subset rejects lookaround, anchors and backreferences by design.
- The master graph is a layered SVG projection. Copy-DOT is available; Graphviz
  rendering is not a dependency yet.
- Layout is verified by DOM geometry (document `scrollWidth === clientWidth`);
  graph SVGs scroll inside their own container.
- G3 evidence: parser consumes 58/58 tokens for D5, produces 31 AST nodes, and
  reports SYN001–SYN006 on the negative corpus.
- G4 evidence: bounded ambiguity search reports a witness but never claims
  unambiguity; LALR merging is shown with a real merge-induced conflict; the
  operator parser rejects unsupported grammars and broken input.
- G5 evidence: every AST node has a type annotation; every Identifier has a
  resolved `sym:` ID; all SEM001–016, TYP001–010 and CTL001–014 diagnostics are
  fixture-tested. G5 activation frames are explicitly conceptual; G8 now provides
  real slot indices and spill slots.
- G6 evidence: no unresolved patch remains; short-circuit calls are skipped;
  recursive throw/catch and return/continue handler unwinding are executed;
  switch matches once with no fall-through; CFG verifies handler depth and
  must-defined temps. The interpreter is labelled an oracle, not the Run path.
- G7 evidence: every default pass is followed by CFG validation; unsafe integer
  products and non-finite results are not folded; negative zero is preserved;
  CSE facts are invalidated by stores; DCE keeps effects and throws; loop
  transformations are checked with the TAC oracle; jamming and machine idioms
  are rejected or deferred rather than faked.
- G8 evidence: liveness reaches a verified fixed point including loops and
  exception edges; forced-spill fixtures assign distinct frame slots; no
  interfering temps share a register; frame slots are zero-based indices and
  no native byte layout is claimed.
- G9 evidence: emitted PCASM assembles and passes all twelve verifier rules;
  the reference VM matches TAC oracle output/draws across demos, recursion,
  switch, exceptions and forced spills; mutating a legal constant changes
  observable output; an invalid opcode yields ASM002 and no program. PCASM is
  explicitly virtual, not native machine code.
- G10 evidence: generated JS comes only from verified assembly, executes
  through `new Function` in tests to matching output/draws, and carries hashes
  plus real JS line ranges. Mutating assembly then translating changes output;
  invalid assembly never produces JS. The module is downloadable as a real
  `.js` file.
- G11 evidence: Run executes the generated dispatcher in a Blob worker; the D5
  canvas has real painted pixels, pause freezes the frame counter, Step advances
  exactly one tick, and Stop preserves the last frame. Infinite loops hit the
  instruction budget without freezing the studio. `RUN001` carries the thrown
  value and PC. Export HTML was downloaded and run from `file://` with no
  network, producing real canvas pixels.
- G11 honest limits: the trace is sampled (up to 400 events per tick, 1 500
  retained) and labels truncation; it is not a full single-step debugger and is
  not the reference VM. Worker availability depends on Blob-worker support;
  failure is reported as `RUN006`, never replaced by a silent AST backend.
- G12 evidence: the checklist reports 27 passed, 2 partial, 1 not tested and 3
  pending teacher; those states are computed from the matrix, not a manual
  badge. The diagnostic catalogue shows actual `LEX001` with a caret excerpt and
  a skipped syntax phase. The origin inspector joins live TAC → assembly PC →
  JS line → sampled runtime registers. All 70 sidebar destinations were clicked
  in Playwright without a placeholder page.
- G12 honest limits: the origin inspector is partial because token/CST IDs are
  not yet joined into the graph. The W1–W16 map is inherited from the supplied
  plan, not verified against the unavailable syllabus. Teacher approval remains
  pending.
