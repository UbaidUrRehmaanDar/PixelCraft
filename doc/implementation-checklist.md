# Implementation checklist derived from the instructor rulings

Companion to `doc/instructor-rulings.md` (simulated rulings, 2026-12-05).
Every row was **checked against the code today**; nothing is marked done from
memory or from documentation.

**Legend:** `DONE` = implemented and covered by a test; `VERIFIED` = behaviour
confirmed by running the CLI/UI today; `GAP` = ruling and code disagree;
`TODO` = not started; `DOC` = documentation only.

---

## A. Already true under the rulings (verified, no work needed)

| ID | Ruling | Evidence | Status |
|---|---|---|---|
| A1 | PCASM generated from IR, assembled, verified, executed on a reference VM, JS from assembly only | `core/target/{asm,assembler,verifier,vm,jsgen}.ts`; `tests/unit/assembly.test.ts`, `tests/unit/jsgen.test.ts`; JS forced through `AssembledProgram` | DONE |
| A2 | JS never produced from the AST | `jsgen.test.ts` mutation tests; assembly changed → programme output changes | DONE |
| A3 | Merge-induced reduce/reduce witness on the mandated grammar | `core/grammar/presets.ts` preset `CLR(1) but not LALR(1)` is exactly `S→aAd\|bAe\|aBe\|bBd; A→c; B→c` | DONE |
| A4 | LALR(1) six-step construction, not SLR/LL | `core/grammar/lr.ts`; `tests/unit/grammarLab.test.ts` | DONE |
| A5 | Item/table notation `A → α · β`, `s5`, `r2`, `acc`, states from `I0` | `ui/views/GrammarLabView.tsx` `actionText()`; state ids start at 0 | DONE |
| A6 | Statically known zero divisor is a compile error for `/` **and** `%` | `TYP010` on `5 % 0` (CLI run today) | VERIFIED |
| A7 | `switch` comparisons case-sensitive; `0` and `-0` are one case value | `"a"` vs case `"A"` → `default`; `case 0` + `case -0` → `CTL011` duplicate | VERIFIED |
| A8 | `catch (err)` binding is mutable in its block | `catch(err){ err = "changed"; print(err); }` prints `changed` | VERIFIED |
| A9 | Colors: hex only, 3/6/8 digits, lowercase normalize, `#RRGGBBAA` order | `normalizeColorLiteral` in `core/semantic/types.ts` | DONE |
| A10 | `time = frame / 60`, `frame` starts at 0 | `core/target/jsgen.ts:347`, `core/target/vm.ts:148` | DONE |
| A11 | No forward calls or mutual recursion; direct recursion allowed | `SEM…` message in `core/semantic/analyzer.ts:1156`; recursion tests | DONE |
| A12 | Arguments in the initial frame slots, locals then spills, per-call frame | `core/target/frame.ts`; frame layout tests | DONE |
| A13 | Assembly is a release blocker for Run/Export | `ui/App.tsx` gates Run/Export on verified assembly | DONE |

## B. The one real conflict: register convention — **GAP**

| | Approved ruling | Implemented today |
|---|---|---|
| Allocatable | `R1–R3` (callee-saved) | `R0–R3` (`core/target/model.ts:5`) — **R0 is being allocated to temps** |
| Return value | `R0` only | `CALL Rd` writes the temp's register directly |
| Frame pointer | `R7` reserved | `R7` reserved but only as an error fallback (`asm.ts:84`); never enforced |
| Budget option | 3 allocatable registers | `--registers 1–4` and a UI selector offering 4 |

| ID | Work item | Verification |
|---|---|---|
| RC-1 | `ALLOCATABLE_REGISTERS = ['R1','R2','R3']`; `R0` never a temp location; `CALL Rd` documents "return in R0, copied into Rd" | New test: no assignment maps a temp to `R0` across the corpus; single-register run allocates only `R1` |
| RC-2 | Verifier rule: `R7` may not be read or written; `R0` may be written only by `CALL`/`HOST` results and read only as a call result/return | Verifier test with hand-written assembly using `R7`/`R0` illegally → `ASM008`-class rejection |
| RC-3 | `--registers` and the UI selector become `1–3`; spill threshold tests updated (a 4-register budget no longer exists) | CLI and UI tests; `doc/performance.md` numbers re-measured |
| RC-4 | Callee-saved proof: registers live across a call keep their values (the per-frame register bank makes this structural, the ruling wants it stated and tested) | New test: a temp in `R1` live across a call returns the same value; documented in `doc/isa.md` §4 |
| RC-5 | `doc/isa.md`: authoritative register table, calling convention, and removal of `PROVISIONAL` once RC-1…RC-4 land | Docs review + the tests above |

**Order:** RC-1 → RC-2 → RC-3 → RC-4 → RC-5. RC-1 changes spill counts, so
`doc/performance.md`, the manifest and the report §8 numbers are regenerated
afterwards.

## C. Proofs the ruling explicitly asks for

| ID | Requirement | Current evidence | Action |
|---|---|---|---|
| PR-1 | "Generated JavaScript really comes from assembled code" | mutation tests in `tests/unit/jsgen.test.ts`; `javascript` stage imports only `AssembledProgram` | Add a static import-boundary test asserting `jsgen.ts` imports nothing from `core/ast`, `core/icg` or `core/semantic` |
| PR-2 | Readable, not minified JS | 326-line module with named helpers, but **no header comment** and one line > 200 chars (the opcode array) | `JS-1`: emit a provenance header (`// generated from PCASM <hash>`) and wrap long arrays; test asserts a header, ≥ 100 lines and no line > 200 chars |
| PR-3 | VM executes the assembled program | `runAssembly` differential tests | DONE |
| PR-4 | Verifier covers instructions, operands, labels, function boundaries | 12 numbered rules, all reported per run | DONE; extend with RC-2 |
| PR-5 | LALR witness is demonstrated, not asserted | preset + merge-conflict evidence in the Grammar Lab | Add a test asserting the exact conflict pair on the mandated grammar |

## D. Behaviour audit from Q4

| ID | Check | Status |
|---|---|---|
| B1 | `switch` labels: int/string, negatives, `default` last, no fall-through, duplicates rejected | VERIFIED (A7) — ensure a negative-label test exists |
| B2 | `throw` strings only; uncaught terminates with `RUN001` | DONE (`CTL013`, runtime tests) |
| B3 | Runtime **faults** (`RUN002` budget, `RUN005` invariant) are terminal today and never enter `catch` | **Decision needed**: the ruling says errors *delivered to a handler* must be strings. Proposal: keep the budget fault terminal (it protects the studio) and state this in the report; no code change unless the instructor requires catchable faults |
| B4 | Dynamic division → IEEE `Infinity`/`NaN`; dynamic modulo → `NaN` | VERIFIED by runtime tests; add an explicit `%` case |
| B5 | Colour normalisation and alpha ordering | DONE; add a 8-digit `#RRGGBBAA` assertion |
| B6 | `canvas` literal 1–4096, top-level once; `on_render` optional | DONE (builtin range checks + launch rules) |
| B7 | `frame` starts at 0, `time = frame/60`, 60 Hz is logical | DONE/VERIFIED |
| B8 | Front end and back end agree on every default | Covered by the TAC-oracle and VM-vs-JS differential tests |

## E. Documentation, report and submission

| ID | Item | Status |
|---|---|---|
| D1 | Record the rulings with their simulated provenance | DONE (`doc/instructor-rulings.md`) |
| D2 | `doc/isa.md` authoritative; register table + calling convention; provisional removal tied to RC-5 | DONE (tables updated); provisional stays until RC-1…RC-4 |
| D3 | `doc/decisions.md`: ADR-004, ADR-005 updated; ADR-019 records the ruling | DONE |
| D4 | 31 = minimum, 37-word extras = extensions, W1–W16 = milestones, impl + test per row | DONE (`doc/requirements-traceability.md`) |
| D5 | README/report dropped any wording that treats the ruling as the real lecturer's approval | DONE |
| RPT-1 | Restructure `doc/report.md` into the mandated twelve sections | TODO — next documentation task, no code impact |
| RPT-2 | Report §8 rewritten after RC-1 (register table, spill examples) | Blocked by RC-1 |
| RPT-3 | Regenerate `doc/report.pdf` and the bundle after RPT-1/RPT-2 | TODO |
| SUB-1 | ZIP with source + instructions + docs + repository URL; full bundle (~14 MB) primary, minimal (~6 MB) fallback | Bundle scripts exist; a `release:zip` step is TODO |
| VIVA-1 | Three viva entries on the approved convention (R0 return, R1–R3 callee-saved, R7 reserved) and one on "why JS comes from assembly" | TODO (add to `evaluation/viva.ts`) |

## F. Explicitly out of scope until the above is green

- No new language features, no new graphics calls, no new optimization passes.
- No further demo programs beyond D1–D5, D12, D13, D15.
- No accessibility tooling beyond the current partial audit.
- No changes to the LALR/SLR/CLR lab surface.

## Definition of done for the next commit

1. RC-1 + RC-2 landed with their tests, `--registers 1–3`, UI selector updated.
2. RC-4 callee-saved test green; `doc/isa.md` §4 states the convention.
3. PR-1, PR-2, PR-5 tests green (import boundary, readable JS header, witness).
4. `release:check` green; manifest, performance table, report §8 and PDF regenerated.
