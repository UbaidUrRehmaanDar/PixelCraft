# PixelCraft — Phase Plan and Readiness Review

**Produced:** from the four documents in `D:\PixelCraft\doc` only.
**Purpose:** turn the master plan into a build order, and state honestly what is missing before coding starts.

---

## 1. What the documents say (compressed)

| Document | Role | Key facts |
|---|---|---|
| `PixelCraft_Spec.md` (v1.0, locked 2026-10-05, 2402 lines) | Language + compiler spec | 31 keywords, Python 3.10 stdlib, AST is the IR, constant folding only, AST→JS directly. Full EBNF/BNF, FIRST/FOLLOW, AST, symbol table, type rules, error catalogue (S01–S10, T01–T09, C01–C05, F01–F10, L01), test catalogue, demos. |
| `PixelCraft_Language_Document.md` (5 pp.) | Language definition v2 | 37 reserved words, adds `switch/case/default`, `try/catch/throw`. Graphics + `on_render` model. |
| `PixelCraft Compiler Studio – Implementation Plan.md` (v1.0, 185 lines) | Product + UI plan | R1–R18, dashboard layout, splash, 37 keyword cards, sidebar phases, Grammar Lab, Evaluation Mode. Stops at §5.5. |
| `PixelCraft_Compiler_Studio_Master_Implementation_Plan_v2.md` (933 lines) | **Authoritative build contract** | TypeScript/React/Vite browser app, assembly-first pipeline: AST → TAC → optimization → liveness/regalloc → **PCASM assembly text** → **assembler/verifier** → **assembly→JS** → Canvas. 13 gates (G0–G13), complete EBNF, ISA sketch, error catalogue, demo corpus D1–D15, per-phase acceptance tests. |

**Precedence declared by the v2 plan (§0.1):** the 37-word language, TypeScript/browser stack and the mandatory assembly stage supersede spec v1.0 where they conflict; everything else in v1.0 (grammar details, type rules, scoping, folding semantics, demos, documentation duties) is retained. The v1.0 spec stays as historical evidence, not a second target.

Target pipeline that everything must satisfy:

```
.pxl → lexer (real DFA) → RD parser (CST + AST) → semantic/type/SDD
     → typed TAC + CFG + backpatching → optimizations
     → liveness + register allocation + frame layout
     → PCASM .pasm text → assembler + verifier → assembly→JS → Canvas
```

---

## 2. Phase plan (build order)

`{S,M,L,XL}` = relative size. "Gate" = the acceptance evidence the v2 plan requires; a phase is not done until its gate has real artifacts and tests. No calendar estimates (§15 explicitly forbids them).

| # | Gate | Phase | Size | Depends on | Deliverable | Gate evidence |
|---|---|---|---|---|---|---|
| P0 | G0 | Audit & contract freeze | S | — | `docs/implementation-audit.md`, `docs/decisions.md`, `docs/requirements-traceability.md`; frozen schemas (`.pasm` grammar, worker protocol, OriginMap, `AssembledProgram` v1) | Confirmed starting point, ADRs, reproducible baseline commands |
| P1 | G1 | Foundation | L | P0 | TS project (Vite + React + CodeMirror 6 + Vitest), `core/common/{span,diagnostic,trace,limits,ids}`, `PhaseResult` contract, `data/keywords.json` (37), shell/sidebar/splash/home, CLI skeleton, fixture runner, CI | 37-keyword test, `let` vs `letx` highlight test, navigation/splash tests, build+typecheck green |
| P2 | G2 | Lexical | L | P1 | Hand-written scanner + explicit DFA engine, keyword trie, token summary, per-line/master DFA views, lexical errors L001–L008, regex→NFA→DFA lab (E) | Golden tokens/spans/traces, maximal munch, malformed number/string recovery, counts = tokens, every line traced |
| P3 | G3 | Syntax (production) | L | P2 | Grammar registry from EBNF, generated BNF, recursive-descent parser, CST, AST (discriminated union + spans), panic-mode recovery, parse-tree UI | Full fixture corpus parses, `10-5-2` ⇒ `(10-5)-2`, `1+2*3` ⇒ `1+(2*3)`, error recovery terminates, CST consumes each token once |
| P4 | G4 | Grammar Lab (all parsers) | XL | P3 | Nullable/FIRST/FOLLOW, ambiguity witness (bounded), left-recursion removal, left factoring, LL(1), operator precedence (FIRSTVT/LASTVT), LR(0), SLR(1), CLR(1), LALR(1) + item sets, automata, ACTION/GOTO, traces, conflicts, 9 presets | Hand-computed tables/conflict fixtures, CLR-not-LALR merge witness, SLR-not-LR0 fixture, no hardcoded traces |
| P5 | G5 | Semantic | L | P3 | Scope stack + symbol IDs, built-in registry, type checker + widening + color rules, const/read-only checks, completion analysis, SDD/SDT, activation descriptors, semantic error cards, symbol/scope UI | All S/T/C/F cases, no typed AST with unresolved binding, no-opt still reports static zero division |
| P6 | G6 | ICG | L | P5 | Typed TAC (real), quadruples/triples/indirect triples, makelist/merge/backpatch, CFG + leaders + block view, independent TAC interpreter | Every construct lowers; `false && sideEffect()` skips; switch once; handler depth verified; interpreter matches expectations |
| P7 | G7 | Optimization | M | P6 | Constant folding (production), DAG, CSE, DCE, loop labs (invariant/unroll/jam), peephole, machine idioms, before/after stats + change records | Fold fixtures (`20`, `3.5`, `-1`), `-0`/NaN/unsafe-int guards, CSE invalidation, DCE keeps effects, TAC↔TAC equivalence over all demos |
| P8 | G8 | Target analysis | M | P7 | Liveness (USE/DEF/IN/OUT with iteration replay), interference graph, greedy-coloring allocation over R1–R3, spill slots, frame layout with slot indices | Hand-verified liveness incl loops/handler edges; forced-spill fixture (>4 live); no interfering temps share a register |
| P9 | G9 | Assembly + assembler + VM | XL | P8 | `docs/isa.md`, `.pasm` emitter, 2-pass assembler with verifier (labels, types, registers, slots, handler depth, signatures), decoded `AssembledProgram`, reference VM with trace/step | Text round-trip, negative assembly tests, spill fixtures with real LD/ST, VM log equals TAC interpreter log |
| P10 | G10 | Assembly→JS | L | P9 | `emitJavaScript(AssembledProgram, opts)`, `switch(pc)` dispatcher with frames/trampoline, worker Run path, source↔TAC↔asm↔JS mapping, JS/HTML export | Mutation proof (edit constant in `.pasm` ⇒ different output), invalid assembly blocks execution, no AST→JS import in production path, offline HTML runs |
| P11 | G11 | Runtime + CLI | M | P10 | Canonical host, fixed 1/60 tick model, pause/step/stop, resource limits + diagnostics, CLI (`--tokens --ast --symbols --tac --asm --js --no-opt -o`), standalone HTML export | Deterministic tick logs, infinite-loop kill, injection strings print literally, CLI and UI share core |
| P12 | G12 | Errors, traceability, Evaluation Mode | L | P11 | Unified error registry + fixtures, always-visible Errors/Symbol drawers, OriginMap click-through, requirements checklist, 50-question viva bank, self-test, demo walkthrough, cheat sheets | Every link works; diag codes ↔ fixtures; checklist has no fake green; every W1–W16 reachable |
| P13 | G13 | Release | M | P12 | Full test suite (unit/golden/differential/e2e), report chapters, evidence manifest, demo rehearsal, packaged offline build | Clean build+typecheck+test, all mandatory topics demonstrated on real data, reintroduced-in-report not-in-code checks |

### Critical path and parallel tracks

```
P0 → P1 → P2 → P3 → P5 → P6 → P7 → P8 → P9 → P10 → P11 → P12 → P13
                       └→ P4 (independent, merges before P12)
```

- **P4 (Grammar Lab)** is the largest single chunk and is independent once the grammar engine interface exists — start it in parallel right after P3 and merge before release.
- **E-lab work** (regex automata, loop labs, peephole, machine idioms) can trail P6 once TAC contracts are frozen.
- The UI for a phase is built beside its core, never batched at the end.

### Recommended early spike: "Slice-1"

Before building dashboards, prove the architecture with the smallest end-to-end path:

```
print(2+3);  →  TAC  →  PCASM text  →  assembler  →  JS  →  prints 5
```

Then `false && sideEffect()`, one `while`, one `throw/catch`, and one `on_render` rectangle. This de-risks P8–P10 — the parts most likely to be redesigned — early instead of after the lab UI.

---

## 3. Readiness verdict

**Design readiness: yes.** The v2 plan pins down the language (37 words, EBNF, type/operator tables, scoping, completion analysis), the IR contract, the assembly contract, the error catalogue, the UI inventory, the demo corpus and per-gate tests. It is specific enough to implement without inventing language rules.

**Release readiness: not yet.** Four classes of gaps below. Three are external (teacher input), one is schema freeze work that belongs to P0.

**Implementation readiness: greenfield, confirmed.** The repository
`https://github.com/UbaidUrRehmaanDar/PixelCraft` exists but is **empty**
(GitHub API: "Git Repository is empty", checked 4 Dec 2026); the local folder
contains only `doc/`. P0 is therefore a baseline bootstrap, not an audit of a
started implementation. Environment is fine: Node v26.13.1, npm 11.20.0,
git 2.56.1, Python 3.15.2 available.

---

## 4. Blocking gaps (must resolve before the phase that needs them)

| # | Gap | Blocks | Owner / action |
|---|---|---|---|
| B1 | **No implementation exists.** Repository confirmed empty; greenfield. | P0 | **Closed:** P0 becomes a greenfield baseline bootstrap (ADR-001). |
| B2 | **Teacher's ISA is unconfirmed.** PCASM is the plan's proposal, and the plan itself forbids advertising it as native. | P9, P10, G13 | **Provisional:** `docs/isa.md` v1.0 marked PROVISIONAL; acceptance checklist §10; questions Q1. |
| B3 | **No teacher PDF, course notes or solved examples.** W1–W16 and the 30 requirements are unverified against actual materials. | P4 presets, P12 checklist | **Open:** `docs/requirements-traceability.md` marks every teacher row **P**; questions Q3. |
| B4 | **Parser naming: "LLR" was requested, the course plan says LALR(1).** | P4, viva bank | **Answered (simulated ruling):** LALR(1) implemented and labelled; LLR read as LALR(1) for this project (ADR-005/ADR-019); real lecturer outstanding. |
| B5 | **Register allocator default is self-contradictory** (§11.1). | P8 | **Closed:** interference-graph greedy coloring is the single default; `R1–R3` allocatable and callee-saved, `R0` return, `R4–R6` scratch, `R7` frame pointer (ADR-006, recorded ruling). |
| B6 | **Error-code namespaces collide.** | P1 (registry), P12 | **Closed:** `docs/diagnostic-registry.md`, 13 unique prefixes + legacy alias map (ADR-007). |
| B7 | **Schemas are described but not specified.** | P0 freeze → P9/P10/P11 | **Closed:** `docs/isa.md` (full `.pasm` grammar/ABI/verifier) and `docs/contracts.md` (worker protocol, OriginMap, AssembledProgram, JsArtifact). |
| B8 | **Numeric/runtime caps are left to the implementer.** | P11 | **Closed:** concrete numbers in `docs/runtime-and-limits.md` (ADR-009). |
| B9 | **Offline/browser constraints unverified.** | P10, P11 | **Open action:** test Blob-worker/CSP and `file://` on the presentation browser early; documented fallback in `runtime-and-limits.md` §2–§3. |
| B10 | **Repository/tooling decisions.** | P1 | **Closed:** single npm package, Vite+React+TS, Vitest/Playwright, Node 20+, scripts fixed (ADR-001/009). |

---

## 5. Inconsistencies to record in the spec change log (spec §28.3 is still empty)

1. **Implementation language** Python 3.10 stdlib → TypeScript (browser + Node CLI from the same core). *Spec §3, §21, §29 item 51.*
2. **Keyword count** 31 → 37 (adds `switch`, `case`, `default`, `try`, `catch`, `throw`). *Spec §3, §5.2.*
3. **IR and target**: AST *was* the final IR and JS came straight from the AST; now AST → typed TAC → PCASM assembly text → assembler → JS. Assembly is a release blocker, not a listing. *Spec §3, §17.*
4. **Optimization scope**: constant folding was the only pass and it ran on the AST; folding now runs on TAC (the AST view is retained as an explanatory/oracle view), plus DAG/CSE/DCE/loop labs/peephole. *Spec §16.*
5. **Non-goals must be amended**: spec §2.3 forbids dead-code elimination, constant propagation, JSON output and a browser playground; v2 requires DCE, JSON/CSV exports and the browser app.
6. **Error catalogue extended** (see B6) with new phases: grammar, ICG, optimization, target, assembly, JS generation, runtime, I/O.
7. **Parser suite**: RD stays the only production parser; LL(1), operator-precedence, LR(0), SLR(1), CLR(1), LALR(1) are Lab engines working on any suitable grammar, not on the production grammar necessarily.
8. **`pc_` name mangling** (spec §17.2) is not restated for the assembly/JS ABI — decide whether assembly/JS function IDs keep it.
9. **Illustrative `.pasm` example in §11.2 omits the mandatory `.global 0 int` line** that §11.2 itself says is required; fix the example when writing `docs/isa.md`.
10. **Operator-precedence Lab handle reduction** is left open ("unit-chain support *or* restrict to a verified subset") — decide scope now, because it changes the UI claims.

---

## 6. Things that are missing from the documents entirely

- **A concrete university-requirement matrix.** Spec §4 lists 30 items with "where satisfied" pointing at spec sections; v2 has R1–R18 and a week map, but no R↔university↔W table. P12 needs this to avoid a fake "all green" checklist.
- **`docs/isa.md`, `docs/limitations.md`, `docs/demo-script.md`, `docs/viva-bank.md`** are named as deliverables but do not exist yet.
- **The 50-question viva bank content** (§13.2 lists example topics only).
- **Precedence/associativity table for the assignment forms** (`=`/`+=`/`-=` as statements) and the exact `for` update grammar already exist, but the *statement-level* restrictions (no chained assignment `x=y=3`) need an explicit error fixture in the syntax suite (v2 mentions it only as a test idea).
- **Color literal normalization examples** (`#F00` → `#ff0000`, 8-digit alpha preservation) exist in prose but no fixture list.
- **Performance/limit disclosure page** for the report ("instruction count ≠ speedup") — policy is stated, page is not.
- **Accessibility/theme acceptance checks** (contrast ratios, keyboard map) — described, not enumerated.

None of these block P1–P6; all of them block P12/P13.

---

## 7. What can start immediately (no external input needed)

1. `git init`, create the P1 skeleton (Vite + React + TS + CodeMirror 6 + Vitest), `npm run dev|build|test|typecheck|compile`.
2. `core/common/` contracts: `Span` (UTF-16 offsets, 1-based line/col, CRLF folded), `Diagnostic`, `Step`, `PhaseResult`, `Limits`, ids.
3. `data/keywords.json` with all 37 words + token kinds + meaning + syntax + example + grammar rule + docs anchor, and the tests that lock the count at 37.
4. Lexer (P2) — it depends only on the language document, which is complete.
5. RD parser + AST (P3) — the EBNF in §2.7 is complete enough to implement.
6. Slice-1 spike through TAC → PCASM → JS on `print(2+3);` once P5/P6 land, to prove P8–P10 before investing in the Lab UI.

**Do not start** P9's user-facing "assembly approved" status, the P12 checklist, or the report claims of native/teacher-matched assembly until B2/B3/B4 are answered.

---

## 8. Suggested immediate next action

Write the two missing one-page artifacts that unblock everything else:

- `docs/decisions.md` — ADRs 1–10 (stack, 37 words, spans, PCASM conditional on teacher approval, error-code namespaces, allocator default, caps).
- `docs/isa.md` — the frozen `.pasm` grammar and ABI, marked **provisional pending teacher acceptance**.

Then begin P1. That keeps the schedule honest: build the front and middle end (which needs nobody's approval), and hold only the release claims hostage to the teacher's ISA decision.

---

## 9. Gap closure — decisions recorded in this revision

The eight known gaps were answered as follows (full detail in the named file).

| # | Gap | Answer now | File / ADR | Still blocked? |
|---|---|---|---|---|
| 1 | No code | Repo confirmed **empty** → greenfield. P0 becomes baseline bootstrap, not migration. | ADR-001 | No — start P1 |
| 2 | Teacher ISA | **Keep PCASM provisional.** Text/ABI/verifier fully specified and labelled PROVISIONAL; no "native" claims; replaceable behind `TargetBackend`. | `isa.md` §10, ADR-004, Q1 | P9/G9 acceptance only |
| 3 | Teacher materials | 30 requirements and W1–W16 mapped with **D-only** status; every teacher-dependent row is **P**. | `requirements-traceability.md`, Q3 | P12/G13 |
| 4 | LLR vs LALR | Implement **LALR(1)**; record the ruling that LLR is read as LALR(1) for this project (no literary synonym claimed). | ADR-005, ADR-019 | G4 wording only |
| 5 | Register allocation | **One default:** interference graph + greedy coloring over `R1–R3`; `R0` return, `R4–R6` scratch, `R7` frame pointer; forced-spill fixture mandatory. Linear scan is an optional lab only. | ADR-006, `isa.md` §4 | No |
| 6 | Error codes | 13 unique prefixes (`LEX SYN SEM TYP CTL GRM ICG OPT TGT ASM JSG RUN IOF`), legacy `L01/S01/T01/C01/F01` become aliases. | `diagnostic-registry.md`, ADR-007 | No |
| 7 | Missing schemas | Complete `.pasm` grammar, ABI, verifier rules; worker envelope/messages/draw commands; OriginMap nodes/edges/export; AssembledProgram and JsArtifact. | `isa.md`, `contracts.md` | No |
| 8 | Runtime configuration | Concrete caps (source 256 KiB, 100k instructions/tick, depth 256, canvas 4096, 10k draws, 2k lines, grammar 200/10k/5 s), CSP, offline strategy, repo/scripts. | `runtime-and-limits.md`, ADR-009/010 | Browser test remains (B9) |

### Revised phase readiness

| Phase | Gate | Can start now? | Blocker |
|---|---|---|---|
| P0 baseline bootstrap | G0 | Yes | none (greenfield confirmed) |
| P1 foundation/shell | G1 | Yes | none |
| P2 lexer/DFA | G2 | Yes | none |
| P3 syntax/CST/AST | G3 | Yes | none |
| P4 Grammar Lab | G4 | Yes, core engines | final LALR label/notation: Q2 |
| P5 semantic/SDD | G5 | Yes | none |
| P6 ICG/TAC/CFG | G6 | Yes | none |
| P7 optimization | G7 | Yes | none |
| P8 liveness/regalloc | G8 | Yes | none (ADR-006) |
| P9 PCASM assembly | G9 | Yes, provisional | teacher ISA acceptance: Q1 |
| P10 assembly→JS | G10 | Yes, provisional | teacher ISA acceptance: Q1 |
| P11 runtime/CLI/offline | G11 | Yes | test target browser (B9) |
| P12 errors/traceability/viva | G12 | Partly | teacher materials/requirements: Q3 |
| P13 release/demo/report | G13 | No | all gates + Q1–Q3 |

**Bottom line:** implementation is **ready to start** (all engineering
decisions closed); **release acceptance is not ready** until Q1–Q3 are answered
and the code exists. The only honest status now is
**"implementation-ready, acceptance-pending, 0% built."**

---

## 10. P0/P1 bootstrap checklist (greenfield)

1. `git init` + first commit; create `package.json` (single npm package),
   `tsconfig` strict, Vite + React, CodeMirror 6, Vitest, Playwright, ESLint,
   `tsx`; commit `package-lock.json`.
2. Add scripts exactly as `runtime-and-limits.md` §4; verify
   `dev|build|typecheck|lint|test|test:e2e|compile` run.
3. `core/common/`: `Span` (UTF-16, 1-based, CRLF folded), `Diagnostic`,
   `Step`, `PhaseResult`, `Limits`, ids; `docs/implementation-audit.md`
   records the empty baseline + environment.
4. `data/keywords.json`: 37 records (spelling, `KW_` token, category, meaning,
   syntax, example, grammar rule, docs anchor); count test locks 37.
5. Shell/splash/home/sidebar stub with real navigation and visible
   not-yet-ready states (no fake green).
6. Slice-1 spike (`print(2+3);` → TAC → `.pasm` → assembler → JS → prints 5)
   as soon as P5/P6 contracts land; keep assembly text as the actual dependency.
