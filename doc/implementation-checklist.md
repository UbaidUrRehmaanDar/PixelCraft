# Implementation checklist derived from the instructor rulings

Companion to `doc/instructor-rulings.md` (simulated rulings, 2026-12-05).
Every row was **checked against the code**; nothing is marked done from memory or
from documentation.

**Legend:** `DONE` = implemented and covered by a test; `VERIFIED` = behaviour
confirmed by running the CLI/UI; `GAP` = ruling and code disagree; `TODO` = not
started; `DOC` = documentation only.

**Where this stands:** the register-convention work (`RC-1`–`RC-5`) and the
proofs (`PR-1`, `PR-2`/`JS-1`, `PR-5`) are **done and green**; what remains is
documentation (`RPT-1`–`RPT-3`), a ZIP step (`SUB-1`), three viva entries
(`VIVA-1`) and one decision (`B3`).

---

## A. True under the rulings (verified)

| ID | Ruling | Evidence | Status |
|---|---|---|---|
| A1 | PCASM generated from IR, assembled, verified, executed on a reference VM, JS from assembly only | `core/target/{asm,assembler,verifier,vm,jsgen}.ts`; `tests/unit/assembly.test.ts` | DONE |
| A2 | JS never produced from the AST | `tests/unit/abi.test.ts` import-boundary test; assembly mutation tests | DONE |
| A3 | Merge-induced reduce/reduce witness on the mandated grammar | `tests/unit/grammarEngine.test.ts` "instructor-mandated LALR witness" | DONE |
| A4 | LALR(1) six-step construction, not SLR/LL | `core/grammar/lr.ts`; `tests/unit/grammarEngine.test.ts` | DONE |
| A5 | Notation `A → α · β`, `s5`, `r2`, `acc`, states from `I0` | `ui/views/GrammarLabView.tsx` `actionText()` | DONE |
| A6 | Statically known zero divisor is a compile error for `/` **and** `%` | `TYP010` on `5 % 0` | VERIFIED |
| A7 | `switch` case-sensitive; `0` and `-0` are one case value | CLI runs: `default` for `"a"`/`"A"`; `CTL011` for `0`+`-0` | VERIFIED |
| A8 | `catch (err)` binding mutable in its block | CLI run prints `changed` | VERIFIED |
| A9 | Colors: hex only, 3/6/8 digits, lowercase, `#RRGGBBAA` | `normalizeColorLiteral` | DONE |
| A10 | `time = frame / 60`, `frame` from 0 | `core/target/jsgen.ts`, `core/target/vm.ts` | DONE |
| A11 | No forward calls or mutual recursion; direct recursion allowed | analyser message; recursion tests | DONE |
| A12 | Arguments in initial slots, locals then spills, per-call frame | `core/target/frame.ts` | DONE |
| A13 | Assembly is a release blocker for Run/Export | `ui/App.tsx` | DONE |

## B. Register convention — **GAP closed**

| Approved ruling | Implemented | Status |
|---|---|---|
| `R1–R3` allocatable, callee-saved | `ALLOCATABLE_REGISTERS = ['R1','R2','R3']`; per-frame bank makes the save structural | DONE (`RC-1`, `RC-4`) |
| `R0` carries returns, caller-clobbered | `RET` always names `R0`; a value in `R1–R3`/slot is moved into `R0` first; `CALL`/`HOST` may not write `R0` | DONE (`RC-1`, `RC-2`) |
| `R4–R6` scratch, caller-clobbered | unchanged, never allocated | DONE |
| `R7` reserved frame pointer | verifier rejects any use as a data register | DONE (`RC-2`) |
| Budget `1–3` | `--registers 1–3`, UI selector 1–3, default 3 | DONE (`RC-3`) |
| `doc/isa.md` authoritative | `PROVISIONAL` removed; §1/§4 state the convention | DONE (`RC-5`) |

Proof: `tests/unit/abi.test.ts` — no temp is ever `R0`/`R7` across the corpus,
every `RET` names `R0`, no `CALL` writes `R0`, `R7` is rejected, and a value live
across a call keeps its value in both the VM and the generated JavaScript.

## C. Proofs the ruling explicitly asks for

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| PR-1 | JS really comes from assembled code | `abi.test.ts` imports-boundary test (`jsgen.ts` imports only `asmModel`/`hash`/diagnostics) + mutation tests | DONE |
| PR-2 | Readable, not minified JS | provenance header, one field per line, long opcode arrays wrapped; `abi.test.ts` asserts header, ≥100 lines, no line > 200 chars | DONE |
| PR-3 | VM executes the assembled program | `runAssembly` differential tests | DONE |
| PR-4 | Verifier covers instructions, operands, labels, boundaries | 12 numbered rules + register-convention checks | DONE |
| PR-5 | The LALR witness is demonstrated | `grammarEngine.test.ts` asserts CLR clean, LALR conflict, merge count and the `A→c` / `B→c` pair | DONE |

## D. Behaviour audit from Q4

| ID | Check | Status |
|---|---|---|
| B1 | `switch` labels: int/string, negatives, `default` last, no fall-through, duplicates rejected | VERIFIED |
| B2 | `throw` strings only; uncaught terminates with `RUN001` | DONE |
| B3 | Runtime **faults** (`RUN002`, `RUN005`) stay terminal and never enter `catch` | RESOLVED — documented in `doc/isa.md` §5 and report §9; the budget fault must remain terminal to protect the Studio |
| B4 | Dynamic division → IEEE `Infinity`/`NaN`; dynamic modulo → `NaN` | VERIFIED (+ explicit `%` case in runtime tests) |
| B5 | Colour normalisation, 3/6/8 digits, alpha order | DONE |
| B6 | `canvas` literal 1–4096, top-level once; `on_render` optional | DONE |
| B7 | `frame` from 0, `time = frame/60`, 60 Hz logical | DONE |
| B8 | Front end and back end agree on every default | Differential VM-vs-JS tests | DONE |

## E. Documentation, report and submission

| ID | Item | Status |
|---|---|---|
| D1 | Rulings recorded with their simulated provenance | DONE |
| D2 | `doc/isa.md` authoritative, convention documented, provisional removed | DONE |
| D3 | ADR-004/005/006 updated; ADR-019 records the ruling | DONE |
| D4 | 31 = minimum, 37-word extras = extensions, W1–W16 = milestones, impl + test per row | DONE |
| D5 | No wording presents the ruling as the real lecturer's approval | DONE |
| RPT-1 | Restructure `doc/report.md` into the mandated twelve sections | DONE — §1–§12 in the mandated order, references and appendix |
| RPT-2 | Report §7 states the approved register table and return path | DONE |
| RPT-3 | Regenerate `doc/report.pdf` and the bundle | DONE (regenerated from the restructured source) |
| SUB-1 | `npm run release:zip` for the portal (full bundle; minimal as fallback) | DONE — ~9.4 MB archive + `SUBMISSION.md` |
| VIVA-1 | Viva entries on `R0` returns, `R1–R3` callee-saved and "why JS comes from assembly" | DONE — V56–V58 (58 questions) |

### F. External items — decided by the project owner, not open

These are set outside the repository. ADR-024 closes them for this submission as
**owner decisions**: no external approval is claimed, and none is a gate. The
record and the one-commit procedure for a real written answer live in
`doc/open-items.md`.

| ID | Item | Status |
|---|---|---|
| EXT-1 | Lecturer confirmation of Q1–Q5 (ISA, LALR(1) term, baseline, defaults, grading) | DECIDED BY OWNER — answers recorded in `doc/instructor-rulings.md`, labelled `owner-decided`, defended in the viva |
| EXT-2 | The real submission deadline | DECIDED BY OWNER — the archive carries no committed date, so it cannot go stale |
| EXT-3 | Submission channel and archive limits | DECIDED BY OWNER — portal assumed (ADR-024); ~9.5 MiB full and sub-6 MiB minimal archives both fit |

| A11Y-1 | axe-core audit over all 73 screens + CI regression spec | DONE — `npm run release:a11y`, `tests/e2e/a11y.spec.ts`, 0 WCAG A/AA violations |
| TRACE-1 | Every requirement row links implementation + test, enforced | DONE — `tests/unit/traceability.test.ts` |
| OI-1 | Origin inspector joins token IDs and CST node into one chain | DONE — token → CST → AST → TAC → assembly → JS line |

## F. Explicitly out of scope

- No new language features, graphics calls or optimization passes.
- No demo programs beyond D1–D5, D12, D13, D15.
- No accessibility tooling at the time of that ruling; it was added later on
  explicit instruction (axe-core audit + CI regression spec) and is recorded
  under `A11Y-1` below, without changing any dependency of the language, the
  demo set or the grammar lab.
- No changes to the LALR/SLR/CLR lab surface.

## Done in the register-convention commit

1. `RC-1`–`RC-5` with `tests/unit/abi.test.ts`.
2. `PR-1`, `PR-2`/`JS-1`, `PR-5` tests green.
3. `--registers 1–3`, UI selector, spill expectations and the performance table
   regenerated; `release:check` green.
