# Recorded instructor rulings (simulated)

**Provenance — read this first.** The answers below were supplied by the project
owner, writing in the role of the instructor, to unblock the five questions in
`doc/teacher-questions.md`. They are **simulated rulings, not a statement from
the real lecturer**. Nothing in this repository may present them as
institutional approval, and no grade, deadline or submission slot is implied.
If the real lecturer answers differently, this file is superseded and the
affected rows go back to `pending teacher`.

**Closing decision.** Because no lecturer answer was obtainable before the
submission, Q1–Q3 are closed for release by the project owner's own decision
(ADR-021) and carry the status `owner-decided` (“owner decision”) in the app —
deliberately distinct from `passed`. This file still describes *simulated*
rulings only; ADR-021 records the owner's build decision, not an instructor
statement.

Recorded: 2026-12-05. Source: project owner acting as instructor.

---

## Q1 — Target ISA: PCASM **approved**

PCASM is approved as the target assembly language for this project; no switch to
MIPS, RISC-V, x86 or WebAssembly is required. Approval is conditional on the
pipeline being real, and the ruling lists the five requirements it already has:

1. generate PCASM from the IR,
2. assemble it into a structured assembled program,
3. validate instructions, operands, labels and function boundaries,
4. execute the assembled program in the reference VM,
5. generate JavaScript from the assembled program — **never from the AST**.

The ISA and calling convention must be documented clearly. `doc/isa.md` becomes
authoritative, and the provisional status is removed once documentation and
implementation agree.

### Approved register convention

| Register | Purpose |
|---|---|
| `R0` | Return value; **caller-clobbered** |
| `R1–R3` | Allocatable; **callee-saved** (a function must preserve them if it uses them) |
| `R4–R6` | Scratch; **caller-clobbered** |
| `R7` | Reserved frame pointer |

There is no caller-save obligation for `R1–R3`; values in `R0` and `R4–R6` must
not be expected to survive a call.

### Approved memory and function conventions

- `G<n>` global slot; `S<n>` slot in the current function's frame.
- Arguments occupy the initial frame slots; locals and spill slots follow.
- Every call gets its own frame, recursion included.
- `R0` carries the return value.
- `.func` / `.end` delimit functions; labels must resolve uniquely inside their
  function.
- Lecture names such as `s5`, `r2`, `acc` must not be mixed into register
  naming; if referenced, their mapping is documented (`s5` = shift to state 5,
  `r2` = reduce by production 2, `acc` = accept — parser-table notation, not
  registers).

## Q2 — "LLR" means **LALR(1)**

The LALR(1) construction is mandated with the standard six steps (canonical
LR(1) items → group by LR(0) core → merge → union lookaheads → build the table →
report shift/reduce and reduce/reduce conflicts). The parser is labelled
LALR(1) everywhere and is not advertised as anything else.

Required notation: `A → α · β` for items, `A → ·` for a complete epsilon
production, state numbering from `0`, `s5` shift, `r2` reduce, `acc` accept.

Required witness grammar (reduce/reduce conflict introduced by the merge):

```
S → aAd | bAe | aBe | bBd
A → c
B → c
```

## Q3 — Requirements, milestones and report

- The official requirement checklist is the grading baseline.
- **W1–W16 are development milestones**, not sixteen extra features.
- Every checklist item needs a traceability entry pointing at its implementation
  **and** its test; documentation alone never counts as completion.
- **The 31-item checklist is the minimum**; features beyond it in the 37-word
  language (`switch`/`case`, `try`/`catch`/`throw`) are **extensions** — to be
  documented and tested, but not claimed as mandatory requirements.
- Required report structure (12 sections): Introduction and objectives; Language
  specification; Compiler architecture; Lexical and syntax analysis; Semantic
  analysis; Intermediate representation; Assembly generation and PCASM;
  Assembler and virtual machine; JavaScript generation; Optimization; Testing
  and results; Conclusion and references. Readable diagrams, code examples, test
  evidence, consistent academic citation style.
- Generated JavaScript must be **readable and executable**; do not minify it.

## Q4 — Language behaviour defaults **approved with clarifications**

| Feature | Ruling |
|---|---|
| `switch` | int/string labels only, negatives allowed, `default` last, no fall-through, duplicate labels rejected, comparisons case-sensitive, `0` and `-0` are the same case value |
| `try`/`catch` | `catch(err)` binding is a mutable, block-scoped **string**; `throw` accepts strings only; uncaught throw terminates execution; runtime-generated language errors delivered to a handler must be strings |
| Division | statically known zero divisor is a compile error (even with optimization off); dynamic division follows IEEE-754; modulo by zero yields `NaN` |
| Colors | hex literals only in colour positions, 3/6/8 digits, normalized lowercase with short forms expanded, alpha in CSS `#RRGGBBAA` order |
| Canvas | `canvas(w,h)` top-level metadata, once, integer literals 1–4096; `on_render` optional; `frame` starts at 0; `time = frame / 60`; 60 ticks/s is the logical timestep, not a rendering guarantee |
| Functions | top-level only; may call earlier declarations and themselves directly; **no forward calls, no mutual recursion** |

The same behaviour must hold across semantic analysis, optimization, execution
and tests — no front-end/back-end disagreement.

## Q5 — Grading and submission

| Component | Weight |
|---|---|
| Implementation and code | **50%** |
| Demo and viva | **30%** |
| Technical report | **20%** |

Expectations: working pipeline with real assembly and a working VM; generated JS
from assembled output; reliable error handling and test coverage. The viva
requires explaining the parser, assembly generation, registers, frames, calls,
errors, edge cases and optimization **from your own code**. The report needs
architecture, diagrams, examples, testing evidence, references.

Submission: one ZIP through the course portal, containing source, setup and
build/run instructions, documentation and the repository URL; USB only as a
backup; email is not the primary channel. The full ~14 MB bundle is acceptable
under a 25 MB limit; keep the ~6 MB minimal variant as a fallback.

**Not established by this ruling:** the real deadline, the real portal, the real
rubric, and the real lecturer's approval of PCASM. Those remain open and are
tracked as such in `doc/report.md` §12.

---

## Consequences recorded in the repository

| Area | Change |
|---|---|
| `doc/isa.md` | Becomes the authoritative ISA document; register/calling-convention tables updated to the approved ruling; provisional status removed only when code matches (tracked as `RC-1`/`RC-2`) |
| `doc/decisions.md` | ADR-004 and ADR-005 updated to the decided wording; ADR-019 records this ruling and its simulated provenance |
| `doc/requirements-traceability.md` | 31 = minimum baseline, 37-word extras = extensions, W1–W16 = milestones, every row needs impl + test |
| `doc/implementation-checklist.md` | The ordered work derived from these rulings |
| `doc/report.md` | Structure change to the mandated twelve sections is tracked as `RPT-1`; the register work changes §8 |
| Register allocator | `R0` must stop being allocatable (`RC-1`) — the single real implementation change this ruling forces |
