# PixelCraft — Architecture Decision Record (ADR) log

**Version:** 1.0 · **Date:** 4 December 2026
**Scope:** closes gaps B4–B8 and B10 from `PixelCraft_Phases_and_Readiness.md`.
**Rule:** an ADR is *Accepted* when it is ours to decide, *Provisional* when the
teacher must confirm it. Nothing marked Provisional may be described as
"teacher-approved" in the report.

Status legend: **A** = accepted for implementation · **P** = provisional,
teacher confirmation pending · **Open** = not decided.

---

## ADR-001 — Greenfield repository and toolchain — **A**

**Context.** `https://github.com/UbaidUrRehmaanDar/PixelCraft` exists but the
default branch is empty. No source, tests, package manifest or history exists.

**Decision.**
- Treat the project as **greenfield**. P0 is a *baseline bootstrap*, not an
  audit of existing code.
- Single npm package (no workspaces), Node 20+ LTS toolchain, TypeScript strict.
- Vite + React for the shell, CodeMirror 6 editor, Viz.js for diagrams,
  Vitest for unit/golden tests, Playwright for e2e, `tsx` for the CLI.
- `npm` only; `package-lock.json` committed. No second package manager.
- Commands: `dev`, `build`, `typecheck`, `lint`, `test`, `test:e2e`, `compile`.
- Repository layout follows §3.1 of the master plan (`core/ runtime/ cli/ ui/
  data/ examples/ tests/ docs/`).

**Consequences.** §1 of the master plan (audit of a started implementation)
reduces to: record the empty baseline, then build. The legacy AST→JS
"reference oracle" is not required; it becomes optional P2.

**Evidence to produce at P0:** `docs/implementation-audit.md` containing the
empty-repo check (API response), Node/npm/git versions, chosen scripts.

---

## ADR-002 — Language surface frozen at 37 reserved words — **A**

**Decision.** The registry in `data/keywords.json` is the single source of
truth: 37 words exactly, each with spelling, `KW_` token name, category,
meaning, syntax, minimal example, grammar rule and docs anchor. `else if` is
two keywords. Lexer, keyword DFA/trie, editor highlight/tooltip/autocomplete,
home cards and tests all read the same file. A count test locks 37.

**Consequence.** Spec v1.0's 31-word table is historical. The 6 added words
(`switch case default try catch throw`) are mandatory in grammar, semantics,
ICG, target, runtime and tests.

---

## ADR-003 — Source positions — **A**

**Decision.** `Span { start, end }` in **UTF-16 code-unit offsets**, `[start,end)`;
line/col **1-based**; CRLF folded to one newline for line counting while raw
offsets are preserved; a tab counts as one source character for columns.
Every token, CST node, AST node, TAC instruction, assembly instruction and JS
range carries stable IDs and spans (or an explicit "synthetic" marker).

**Consequence.** Editor↔artifact click-through is reliable, and the OriginMap
can join all stages without string matching.

---

## ADR-004 — Pipeline and target ISA — **A (approved by recorded ruling)**

**Decision.**
- Production path is strictly:
  `source → lexer → RD parser → semantic/type/SDD → TAC+CFG → optimization →
  liveness/regalloc/frame → PCASM text → assembler+verifier → assembly→JS →
  Canvas`.
- **Assembly is a release blocker.** No production Run/Export may call an
  AST→JS path.
- The target is **PCASM v1.0**, a documented virtual register ISA with a real
  textual assembler, verifier and reference VM (see `docs/isa.md`).
- PCASM must never be described as native x86/MIPS/RISC-V/WAT.
- If the teacher mandates another ISA, keep the front/middle end and replace
  only the target contract behind the existing interface (master plan §11.10).

**Status.** Approved by the recorded instructor ruling
(`doc/instructor-rulings.md`, **simulated** — the project owner answering as the
instructor, not the real lecturer). The ruling keeps every condition this ADR
already enforced (real assembler, verifier, reference VM, JS from assembly only)
and fixes the register convention, which the implementation must still align with
(`RC-1` in `doc/implementation-checklist.md`). Real-lecturer confirmation remains
outstanding and is tracked in `doc/report.md` §12.

---

## ADR-005 — Parser terminology: LALR(1); "LLR" is the course term — **A (recorded ruling)**

**Context.** The requirement text says "LLR"; the course plan says LALR(1).
There is no parsing algorithm named LLR in standard literature.

**Decision.**
- Implement **LALR(1)** (merge CLR(1) states with identical LR(0) cores, union
  lookaheads, rebuild the table) as the seventh parser engine.
- UI label: `LALR(1)` throughout, with the subtitle `course term: LLR`.
- The recorded instructor ruling (ADR-019) reads LLR as LALR(1) **for this
  project**. That is an instructional decision, not a claim of literary
  equivalence, so the documentation never says "LLR = LALR(1)" without it.
- The viva bank and report include an explicit note: "the requirement says
  LLR; the standard algorithm implemented is LALR(1); no standard LLR parser
  exists."
- No engine is ever silently relabelled.

**Consequence.** If the real lecturer means something else (e.g. a hand-written
LL variant), it is added as a separate named engine, not by renaming LALR. The
mandated merge witness grammar
`S → aAd | bAe | aBe | bBd; A → c; B → c` is already the
`CLR(1) but not LALR(1)` preset.

---

## ADR-006 — Register allocator default — **A**

**Context.** Master plan §11.1 names linear scan first and then says the
interference graph is the default. This ADR fixes one answer.

**Decision.** **Interference-graph allocation with greedy coloring is the
single default.**
- Allocatable registers: `R1–R3` (approved convention; `R0` is reserved for
  return values, never a temp). Implementation aligned in `RC-1`.
- Scratch/reserved: `R4, R5, R6` (never assigned to temps), `R7` reserved as the
  frame pointer and forbidden as a data register (`RC-2`).
- Only **temps** are allocated; user locals/params are canonical frame slots;
  globals are global slots.
- Build the graph conservatively on the non-SSA CFG: edge for temps
  simultaneously live; a def interferes with live-out except itself; operands
  read together interfere.
- Coloring order: degree descending, then temp ID ascending (deterministic).
  First free register wins; otherwise the temp gets a **real spill slot** and
  emitting `LDS/STS` around uses.
- Liveness is fixed-point `IN/OUT` over the CFG **including loop backedges and
  conservative exception successors**.
- Linear scan is retained as an *optional lab comparison* (P2), never default.

**Consequence.** One architecture in the report, one set of golden fixtures,
and a forced-spill fixture (`>4` simultaneously live temps) is mandatory.

---

## ADR-007 — Diagnostic code namespace — **A**

**Context.** Legacy `C01–C05` are call errors, while the v2 catalogue used
`C001` for allocation conflicts. Codes were not globally unique.

**Decision.** Use **two/three-letter stage prefixes + three digits**, globally
unique, stable forever:

| Prefix | Stage | Prefix | Stage |
|---|---|---|---|
| `LEX` | lexical | `TGT` | target analysis |
| `SYN` | syntax | `ASM` | assembler/verifier |
| `SEM` | names/scope/control | `JSG` | assembly→JS |
| `TYP` | types | `RUN` | runtime/VM |
| `GRM` | Grammar Lab | `IOF` | file I/O |
| `ICG` | intermediate code | `OPT` | optimization |

Legacy IDs are kept as **aliases only** (`C01 → SEM020`, `T01 → TYP001`, …)
in `docs/diagnostic-registry.md`; they never appear as primary codes.

**Consequence.** Every emitted diagnostic has exactly one registry row and at
least one fixture. Tests assert code + phase + message substring, not brittle
punctuation.

---

## ADR-008 — Numeric and runtime policy — **A**

**Decision.**
- Typed numeric semantics match JavaScript `Number` (IEEE-754 double); no
  32-bit overflow emulation.
- `/` always yields `float`; `%` is `int × int → int`; remainder sign follows
  the dividend; `-0` is preserved and compared with `Object.is`.
- A **statically known** zero divisor is a semantic error (`TYP010`) whether
  or not optimization is enabled, including `x / (5 - 5)` and unreachable code.
- A **dynamic** zero divisor keeps legacy IEEE behaviour (`Infinity`/`NaN`);
  this is documented, not silently changed.
- Folding never produces non-finite or unsafe-integer constants; `x + 0` and
  float algebra are not rewritten.
- Recursion depth, instruction budget and output budgets are hard runtime
  diagnostics (`RUN002`, `RUN003`, `RUN007`), not catchable user throws.

**Consequence.** Backends (TAC interpreter, PCASM VM, generated JS) must agree
on `-0`, `NaN`, `Infinity` and remainder sign in differential tests.

---

## ADR-009 — Runtime limits, CSP and offline strategy — **A**

**Decision.** Concrete, configurable limits and a single offline strategy are
fixed in `docs/runtime-and-limits.md`. Summary: source ≤ 256 KiB; 100 000
instructions per init/tick; call depth 256; canvas 1–4096 per side; 10 000 draw
commands/tick; 2 000 console lines / 1 MiB retained; string ≤ 1 MiB; grammar
≤ 200 productions / 10 000 states / 5 s. CSP allows self + Blob workers, never
remote origins. Studio offline = static build served by a bundled local
command; exported `.html` = one self-contained file with an inlined,
assembly-derived script.

**Consequence.** No backend, no network, no `eval` of user text. If Blob
workers are blocked in the target browser, the documented fallback is a
packaged worker bundle served locally — never an AST fallback.

---

## ADR-010 — Ambiguity and grammar-lab claims — **A**

**Decision.** General CFG ambiguity is undecidable. The Lab reports exactly
one of: **witness found**, **no witness within completed bounds**, **search
inconclusive (limit)**, **table proven conflict-free** (only for the exact
grammar/parser). An LL/LR table conflict is *not* proof of ambiguity. All
bounds and their provenance are displayed.

---

## ADR-011 — Grammar source of truth — **A**

**Decision.** One machine-readable production registry (from §2.7 EBNF) feeds
the RD parser, generated BNF, FIRST/FOLLOW, LL(1), LR family, item sets,
automaton and tables. No hand-copied tables. Changes to the language require a
spec change-log entry first.

---

## ADR-012 — Optimization scope — **A**

**Decision.** Constant folding is mandatory and runs on **TAC**. DAG, CSE,
DCE, loop labs, peephole and machine idioms are computed, testable labs; they
are enabled in production only after differential equivalence tests pass.
`--no-opt` disables rewrites, never validation, TAC, assembly or JS lowering.

---

## ADR-013 — Optimization safety gate — **A**

**Decision.** Every pass returns a new IR plus change records; the previous
valid IR is retained if CFG verification fails (`OPT001`). Default production
passes are constant folding, local CSE, liveness-based DCE and TAC peephole.
Before/after observable behaviour is checked with the independent TAC oracle;
a mismatch is `OPT003` and blocks later phases. Unsafe integers, non-finite
values and unknown `-0` cases are not folded. Loop jamming is reported only
when its independence proof fails; target machine idioms are classified but
not applied before PCASM exists in G9. No speedup is claimed from instruction
counts alone.

---

## ADR-014 — Target analysis and spill policy — **A**

**Decision.** Temps alone are register-allocated; parameters, locals and
globals stay canonical slots. Liveness is may-liveness over every CFG edge,
including exception edges. Interference is conservative (def vs live-out plus
read-together operands). Allocation is deterministic greedy colouring by degree
then temp ID into `R1–R3`; `R0` is the return register, `R4–R6` are scratch and
`R7` is the reserved frame pointer. A forced
spill receives its own zero-based frame slot. Frame layouts show slot indices;
no native byte addresses are claimed. G8 does not emit assembly: spill
`LDS`/`STS` and instruction selection are G9 work. A one-to-four register lab
recomputes the same semantics and never changes the VM calling convention.

---

## ADR-015 — Assembly is the only JS input, but the G9 VM is an oracle — **A**

**Decision.** G9 emits PCASM text from **allocated TAC**, then re-parses it with
a real two-pass assembler and verifier before any execution. The reference VM
executes the decoded instructions for verification and debugging only; it is
not the production Run path. G10 must consume the decoded assembly (or the
canonical `.pasm` text) and may not bypass it with AST or TAC-to-JS. Invalid
assembly produces no program and never executes. Emitted text carries source
and TAC origins as comments in a separate debug map, not as execution
semantics.

---

## ADR-016 — Assembly-only JavaScript backend — **A**

**Decision.** `emitJavaScript` accepts only a verified `AssembledProgram` whose
text was parsed by the G9 assembler. It emits explicit dispatcher cases for
decoded instructions, never AST or TAC. The generated module exposes
`createProgram(host)`, contains a trampoline frame stack, and carries
`assemblyTextHash`, `sourceHash` and per-instruction JS line ranges. Generated
constants use safe JS literals including `-0`; no source text is interpolated
as code. Invalid assembly produces no program and therefore no JavaScript.
The reference VM remains a debugging oracle; production execution uses the
generated JS once G11 connects it to Canvas/worker.

---

## ADR-017 — Generated-JS worker runtime and fixed host — **A**

**Decision.** Browser Run executes only the G10 generated JavaScript inside a
dedicated Blob worker built from a fixed host prelude plus the generated module.
The worker exposes a versioned `start`/`tick`/`stop` protocol; the main thread
validates batches before drawing. Simulation uses fixed 1/60 s ticks, at most
five ticks per animation callback, and one in-flight tick. Pause stops
scheduling, Step sends exactly one tick, Stop calls `Worker.terminate()`, and
Restart creates a fresh worker and frame bank. Canvas drawing is main-thread and
bounded; console output keeps a bounded tail plus a dropped-line count. The
Execution trace comes from optional instrumentation in the generated dispatcher
and is explicitly distinguished from the reference VM. Standalone HTML embeds
the same generated module and fixed worker runtime with no network asset; it was
tested from `file://`. Worker failure is reported as `RUN006`; there is no silent
AST/source fallback.

---

## ADR-018 — Evaluation dashboard is evidence, not approval — **A**

**Decision.** The requirement matrix in `evaluation/requirements.ts` is the live
status record; its `passed` value means implementation plus a repository test or
fixture exists. `partial`, `not-tested` and `pending-teacher` are first-class
states and are never folded into green. Teacher decisions Q1–Q3 stay pending
until written answers exist. The dashboard also provides a viva bank, a
deterministic self-test with rationales, a demo walkthrough and printable cheat
sheets. The global diagnostics view shows actual current diagnostics, source
carets and a separate phase-stop panel; the origin inspector joins only IDs
that were actually recorded (token IDs → CST node → AST origin IDs → TAC →
assembly PC → JS line → runtime sample), and prints "no CST span recorded"
instead of inventing a link when a span has no node.

---

## Open questions (not ours to close)

| ID | Question | Blocking | Owner |
|---|---|---|---|
| Q1 | Exact ISA/syntax/register convention/sample tables | G9/G10 | teacher |
| Q2 | Does "LLR" mean LALR(1)? | G4/viva | teacher |
| Q3 | Teacher PDF, syllabus, solved examples, 30-item mapping | G12/G13 | teacher |
| Q4 | Are 30 requirements + W1–W16 the official list? | G12 | teacher |

Q1–Q3 are closed for this submission by ADR-021 (owner decision, explicitly not
lecturer approval); Q4 is answered inside the repository by the traceable
33-row matrix. A real lecturer answer to any of them replaces the row.

## ADR-021 — close the external questions by recorded owner decision — **A**

**Context.** Q1 (ISA), Q2 (“LLR”) and Q3 (course materials) cannot be answered
inside this repository. Leaving them open made the project read as unfinished
while nothing in the code could close them.

**Decision.**

1. PCASM ships as a **custom virtual educational ISA** with the recorded register
   convention (`R0` returns, `R1–R3` callee-saved, `R4–R6` scratch, `R7` frame
   pointer).
2. “LLR” is read as **LALR(1)**, and every surface says LALR(1); no synonym is
   invented.
3. Acceptance is measured against the repository's **33-row requirement matrix**,
   where every implemented row is traceable to code and test by
   `tests/unit/traceability.test.ts`.

Those rows carry the status `owner-decided` (label “owner decision”), which is
distinct from `passed` in the data, the label and the colour. **No lecturer
approval is claimed or implied.**

**Consequences.** Release page and checklist show zero open rows; the questions
stay in `doc/teacher-questions.md` for the viva, and a real answer replaces a row
in one commit.

## ADR-024 — the submission is final on owner decisions; no external approval is claimed and none is a gate — **A**

**Context.** ADR-021 recorded the five lecturer-owned answers as owner decisions,
but ADR-022 then kept three rows `OPEN` and made the project read as unfinished,
waiting on an email that may never arrive. A submission that waits for someone
else's reply can miss its own window.

**Decision.**

1. **The project owner answers the five questions and owns the consequence.**
   PCASM, `LALR(1)`, the 31-item baseline with the 37 words as extensions, the six
   behaviour defaults and the 50/30/20 grading split stand as recorded in
   `doc/instructor-rulings.md`, labelled `owner-decided` on every surface.
2. **The submission is complete as it stands.** No row is `OPEN` any more: the
   tracker in `doc/open-items.md` marks EXT-1–EXT-3 `DECIDED (owner)`, and
   `SUBMISSION.md`, the checklist and the report say so in the same words.
3. **What is not claimed is approval.** No person, date, signature, deadline or
   portal URL is invented anywhere; the wording is "the owner decided this and
   defends it in the viva", never "the lecturer approved it". ADR-022's evidence
   rule still governs what `MET` would require.
4. **Nothing is a gate.** The deadline is not in the archive, so it cannot go
   stale; the portal is assumed and the archive fits the stated 25 MB limit in
   both variants; the confirmation request stays available as an optional
   follow-up.
5. **A real answer still wins, for one commit.** If a written lecturer answer
   arrives and differs, the six edits in `doc/open-items.md` → EXT-1 apply, and
   the affected rows return to `pending` before the code changes — the owner
   decision is a decision, not a lock.

**Consequences.** The project closes with zero pending work and zero invented
authority. The viva posture is fixed and honest: "these are my decisions, here is
the evidence for each, here is what I would change if you rule otherwise."

## ADR-023 — the published archive is built by CI from a tag, and contains only tracked files — **A**

**Context.** `v0.1.0` was assembled by hand on one machine. Two consequences
showed up: the ZIP lagged the repository by a docs commit, and — worse — the
`.gitignore` rule `release/` also matched `public/release/`, so 38 of the 49
demo artefacts existed only on that machine while `SUBMISSION.md` described
them as part of the submission. A fresh clone could not rebuild the archive it
had just downloaded, and `release:verify-bundle` would have failed on it.

**Decision.**

1. **One path to a published archive.** `.github/workflows/release.yml` builds
   it from a tag (`push: v*`) or on demand (`workflow_dispatch` with the tag as
   an input). Nobody uploads a hand-built ZIP; `gh release upload --clobber`
   happens inside that job, after the gates and after bundle verification.
2. **The manifest is measured, never typed.** The job writes
   `doc/test-manifest.json` from the vitest and Playwright JSON reports.
   `scripts/release-manifest.mjs` refuses to write a manifest when a report
   contains a failure, a skip or a flake, and prints nothing invented.
3. **The archive equals the commit.** `release:bundle` copies samples from
   `git ls-files public/release`, so untracked scratch files cannot slip into a
   release and a clone reproduces the ZIP. Untracked files found in the folder
   are named in the log and left out.
4. **Ignore rules are anchored.** The bundle lives in `/release/`; the demo
   corpus lives in `public/release/` and is tracked. Over-broad patterns that
   silently drop shipped artefacts are treated as defects.
5. **Both variants stay verifiable.** `verify-bundle` checks the files each
   variant promises: the full bundle must carry `report.pdf`, the minimal one is
   not failed for a PDF it never claimed.
6. **The notes carry the hash.** The job rewrites the release notes with the
   exact byte size and SHA256 of the archive it just uploaded, because the
   asset URL is stable while the bytes are not.

**Consequences.** The published ZIP can be rebuilt from the tagged commit with
`npm ci && npm run release:bundle && npm run release:zip`, and the release page
is the authority on its bytes: a rebuild is *content*-identical, not
bit-identical, because the browser suite re-renders the evidence screenshots on
whatever machine runs it (Chromium on Linux produced ~100 kB larger PNGs than
Chrome on Windows for the same screens) and Vite hashes assets per build. The
recorded environment in `doc/test-manifest.json` therefore always names the
machine that actually ran the suite, and the release notes name the CI run. As part of this change the `v0.1.0` tag was
moved, from `85e0ef3` to the commit CI packages: the tag and the archive
described different commits (the asset had been cut by hand two commits later),
and leaving them apart would have kept the very drift this ADR exists to stop.
The move is recorded here rather than done quietly; the first run on the moved
tag also found a Linux-only defect in `release-zip.mjs` (the `zip` output path
resolved against `cwd`), which that run refused to publish, and the tag was
re-cut onto the fix. From now on a tag is only ever cut for a commit that CI
then packages. The workflow was replayed locally step by step
(unit 329/38, e2e 23, full bundle 9.48 MiB, minimal 1.59 MiB, both verified)
before it was committed, so its failure paths are exercised rather than assumed.

## ADR-022 — how an external item is treated, when it may be called met, and how the release proceeds without one — **A**

**Context.** Three items are set by people and systems outside this repository:
the lecturer's written confirmation (EXT-1), the real deadline (EXT-2) and the
real portal with its limits (EXT-3). ADR-021 closed the *questions* for the
build, but never said what would be done about the *approval*, and no document
said how a row would ever be allowed to move from “waiting” to “met”. Leaving
both silent is how a repository drifts into quietly claiming an approval it
did not receive.

**Decision.**

1. **Evidence rule.** A row may be marked `MET` only with a written source — a
   message, letter or portal receipt — carrying a date and the name of the
   person who wrote it. No amount of internal work promotes a row; only a human
   outside the project can.
2. **One list.** Every external item lives in `doc/open-items.md`, is `OPEN`
   until that source exists, and is carried as `OPEN` in `SUBMISSION.md`. The
   repository may not show “zero open rows” anywhere while an `OPEN` external
   row exists; `owner-decided` already means “not approved” and stays distinct
   from both `OPEN` and `passed`.
3. **Nothing invented.** No name, date, deadline, portal URL, limit or rubric is
   ever written as if it were received. Blanks stay blanks until a written
   source fills them, which is why the request in
   `doc/lecturer-confirmation-request.md` asks rather than asserts.
4. **The work does not wait.** The release ships now, labelled honestly, because
   the ZIP is channel- and deadline-independent: it contains no committed date
   that could become false, and both the ~9.5 MiB full archive and the sub-6 MiB
   minimal variant already fit the stated limits. Waiting for EXT-1 never blocks
   a shippable artefact.
5. **One-commit replacement (extends ADR-021).** When a real answer arrives, it
   supersedes the simulated ruling in a single commit that rewrites
   `doc/instructor-rulings.md` provenance, `doc/teacher-questions.md` status and
   the affected checklist rows — or, if the answer differs from the code, sends
   those rows back to `pending` and changes the code under a new commit, never by
   relabelling existing evidence.
6. **Rehearse the failure case.** The demo and viva must survive the question
   “what if the lecturer rejects PCASM?” with the recorded answer: the pipeline
   is the marked artefact, the ISA is one documented module, and the five
   pipeline stages are what the viva defends. This is already the report's
   position in §2 and §12.

**Consequences.** `doc/open-items.md` becomes the only place that answers “are we
done?” for anything external; `SUBMISSION.md` links it and no longer implies that
completion equals approval. The remaining human step is one email and one paste
of the reply, after which the six edits in EXT-1 close it.

## ADR-019 — Instructor rulings recorded (ISA, terminology, defaults, grading) — **A**

**Context.** Five questions (Q1–Q5) blocked ISA sign-off, terminology, the
requirement baseline, behaviour defaults and prioritisation.

**Decision.** The answers were supplied by the project owner writing as the
instructor and are recorded in `doc/instructor-rulings.md`: PCASM approved
conditional on the real five-stage pipeline; `LLR` read as LALR(1) with the
mandated witness grammar; 31-item checklist as the minimum with the 37-word
additions treated as documented extensions; W1–W16 as milestones; the six
behaviour defaults approved with clarifications; grading 50 % implementation,
30 % demo/viva, 20 % report.

**Provenance and limits.** These are **simulated** rulings. They are not the
real lecturer's approval, they set no actual deadline or portal, and they are
superseded if the real lecturer answers differently. The repository labels them
as such everywhere they appear.

**Consequences.** `doc/isa.md` becomes authoritative with the approved register
table; `RC-1`–`RC-5` (register convention alignment) and `RPT-1`–`RPT-3` (report
restructure) are the follow-on work, tracked in
`doc/implementation-checklist.md`.
