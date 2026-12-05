# Questions for the teacher (send before G4/G9 sign-off)

**Why this file exists.** Four items are not ours to decide (ADR-004/005,
readiness B2–B4). Until they are answered, PCASM stays *provisional*, "LLR"
stays an alias, and no report text may claim native or teacher-matched
assembly. Everything else is decided and can proceed in parallel.

**Status: answered — 2026-12-05, in a simulation.** The answers were given by
the project owner writing in the instructor's role and are recorded in
`doc/instructor-rulings.md`. They are **not** the real lecturer's approval and
they set no real deadline, portal or rubric; the real lecturer's written reply is
still outstanding and supersedes them if it differs.

---

## Q1 — Target ISA and assembly syntax (blocks G9/G10, teacher marks)

The plan proposes **PCASM**, a documented virtual register machine with a real
text assembler, verifier and reference VM (`docs/isa.md`, v1.0 provisional).
It is explicitly **not** native x86/MIPS/RISC-V/ARM/WAT and is not described as
such.

1. Is a virtual/teaching ISA acceptable as "assembly", or is a specific
   architecture required (MIPS / RISC-V / x86 / WAT)?
2. If a specific ISA: which exact subset, assembler/emulator, ABI and calling
   convention? May we use the official subset with a documented exemplar?
3. Is the proposed textual format acceptable — one directive per line,
   `.func/.end`, `R0–R7`, `G<n>`, `S<n>`, labels, `s5/r2/acc` displays?
4. Is the register convention acceptable: `R0–R3` allocatable to temps,
   `R4–R6` scratch, `R7` reserved, per-frame register bank (no caller-save)?
5. Is the frame model acceptable: **slot indices**, optional illustrative
   `slot × 8` byte offset only if a real byte layout is implemented?
6. Please share any sample lecture tables, solved assembly examples or
   required notation. We will compare and record differences rather than
   silently renumbering.

**Decision recorded:** ______________________________________________

---

## Q2 — "LLR" versus LALR(1) (blocks G4 wording and viva answers)

The requirement text says **LLR**; the course plan says **LALR(1)**. There is
no standard parsing algorithm named "LLR". We implement LALR(1): build CLR(1)
states, merge states with identical LR(0) cores, union lookaheads, rebuild the
table, and show conflicts created by the merge. The UI label is
`LALR(1) — course term: LLR` (read as LALR(1) for this project by the recorded ruling).

1. Did "LLR" mean **LALR(1)**?
2. If not, which exact algorithm/notation is intended (a specific LL variant,
   or a lab-specific method)?
3. Which notation do you use for items, dots and state numbering: `·` or `.`,
   `ε` or `e`, `I0/I1…`, `s5/r2/acc` or words?
4. Must CLR-vs-LALR conflicts be shown on your canonical example? If yes,
   which grammar?

**Decision recorded:** ______________________________________________

---

## Q3 — Teacher materials and the 30-requirement / W1–W16 map (blocks G12/G13)

We currently have: the locked spec v1.0 (31 words, Python baseline), the
five-page language document (37 words, `switch`/`try`), the v1.0 product/UI
plan, and the v2 assembly-first master plan. We do **not** have your PDF,
slides, solved examples or the official requirement list.

1. Please provide the course PDF/slides, syllabus and any solved examples for
   W1–W16 (especially grammar, FIRST/FOLLOW, LR tables, SDD, TAC/backpatching,
   liveness, register allocation).
2. Are the 30 university requirements in spec §4 and the W1–W16 map in plan
   §13.3 the official lists? If not, please send the correct list.
3. Which topics are **mandatory for the viva** vs optional demonstration?
4. Are `switch`/`case`/`default` and `try`/`catch`/`throw` required in the
   language (37 words), or was the 31-word list final?
5. Any required report structure, page limits, citation style or screenshots?
6. Any required target-language constraints (e.g. generated JS must be read
   and understood, not just executed)?

**Materials received (list):** ______________________________________
**Traceability matrix updated on:** ________________________________

---

## Q4 — Case labels, catch binding and numeric faults (confirmation only)

These are our proposed defaults; they are implemented consistently across all
backends unless you require otherwise.

1. `switch` labels: int/string literals only, including negative ints;
   `default` last; **no fall-through**; duplicate decoded values rejected
   (`0` vs `-0`). Accepted?
2. `catch (err)` binding is a **mutable** `string` scoped to the catch block;
   `throw` accepts a `string` only; uncaught throw stops the run. Accepted?
3. Numeric faults: a **statically known** zero divisor is a compile error even
   with `--no-opt` and even in unreachable code; a **dynamic** zero divisor
   keeps IEEE `Infinity`/`NaN` (legacy policy, not an automatic throw).
   Accepted?
4. Colors: hex string literals are accepted only in color positions and
   normalized (`#F00 → #ff0000`), 3/6/8 digits, alpha preserved; colors have
   no operators (not even `==`). Accepted?
5. `canvas(w,h)` is metadata, literal ints 1..4096, top-level once;
   `on_render` is optional, top-level once, fixed 60 ticks/s; `frame`/`time`
   read-only. Accepted?
6. Functions are top-level, direct recursion allowed, **no forward calls or
   mutual recursion**. Accepted?

**Decision recorded:** ______________________________________________

---

## Q5 — Marking breakdown (affects what is prioritised)

We do not know how the grade is split between the code, the demo/viva and the
report, or whether a rubric exists.

1. What is the weighting between implementation, demonstration/viva and written
   report?
2. Is a rubric or assignment sheet available? (Any format: PDF, photo, link.)
3. Is there a submission deadline, and a submission method (portal, USB, email)
   with a size limit?

We deliberately **do not assume** equal weight for code, demo and report; if
nothing arrives, the work stays balanced rather than optimised for a guess.

**Answer:** ________________________________________________________

---

## How to answer quickly

A single reply with `Q1: …` through `Q5: …` is enough. Anything left
unanswered stays marked **provisional/pending** in
`docs/requirements-traceability.md` and in the final report; it is never
silently presented as approved.
