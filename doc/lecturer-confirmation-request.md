# Confirmation request to the lecturer (ready to send)

Copy the subject and body below into email — or paste into the course
forum/message thread if that is the stated channel. Replace the four `[ ]`
blanks. Do not add claims; the body deliberately asks rather than asserts.

---

**Subject:** PixelCraft Compiler Studio — please confirm five items before
submission

**Body:**

Dear [lecturer name],

I am submitting the PixelCraft Compiler Studio project ([name], student ID
[student ID], course [course code]). The work is finished and tested; five
decisions are yours rather than mine, so I have recorded my own answers
explicitly as *project-owner decisions* and have not described them as your
approval. Could you confirm or correct the five points below? A one-line reply
per point is enough, and I will update the documentation to match whatever you
say.

1. **Target assembly.** The project targets **PCASM**, a documented virtual
   teaching ISA with a text assembler, a verifier and a reference VM — not native
   x86/MIPS/RISC-V/ARM. Is a virtual/teaching ISA acceptable, or is a specific
   architecture required?

2. **Register convention and calls.** `R0` returns a value and is
   caller-clobbered; `R1–R3` are allocatable and callee-saved; `R4–R6` are
   scratch and caller-clobbered; `R7` is the reserved frame pointer; every call
   gets its own frame, recursion included. Is this acceptable as the ABI the
   marking will read against? (Table: `doc/isa.md` §4.)

3. **Parser terminology.** The requirement list says "LLR". I have read this as
   **LALR(1)** and every screen and document says LALR(1), with a conflict
   witness shown on the grammar-lab page. Is that the intended term?

4. **Requirement baseline.** I implemented the 31-item checklist as the
   minimum, treated the 37 additional words as documented extensions, and used
   W1–W16 as milestones; each row links its implementation and its test. Is that
   the right baseline for marking?

5. **Behaviour defaults and grading.** Language defaults: `catch` is mandatory
   for `throw`; runtime *faults* (instruction budget, `RUN002`/`RUN005`) stay
   terminal and never enter `catch`; division/modulo follow IEEE
   `Infinity`/`NaN`; colours accept 3/6/8 digits; `canvas` is declared once at
   top level; logical time is 60 Hz with `time = frame/60`. Grading as I
   understood it: 50 % implementation, 30 % demo/viva, 20 % report. Are those
   correct?

Finally, two administrative items I could not find a written source for and
have therefore left blank everywhere: **the submission deadline** (date, time
and timezone) and **the submission channel with its size/format limit**. If the
portal is the channel, please send the URL.

Attachments / links: source repository, `doc/report.pdf`, `doc/isa.md` (register
table), and the submission ZIP (~9.5 MiB; a sub-6 MiB variant exists if needed).

Thank you,
[name]

---

## Recording the reply

When the reply arrives, fill this in and then follow the six steps in
`doc/open-items.md` → EXT-1. Nothing may be marked `MET` before this block has a
real date in it.

| Field | Value |
|---|---|
| Reply received on | [date] |
| From | [name, role] |
| Channel | [email / portal message / letter] |
| Q1 ISA | [confirmed / changed to …] |
| Q2 register convention | [confirmed / changed to …] |
| Q3 LALR(1) terminology | [confirmed / changed to …] |
| Q4 requirement baseline | [confirmed / changed to …] |
| Q5 defaults and grading | [confirmed / changed to …] |
| Deadline | [date, time, timezone] |
| Portal / channel and limits | [URL, size, format] |
| Recorded in | [commit that updated `doc/instructor-rulings.md`] |

## What not to write in the email

- Do not ask the lecturer to approve anything retroactively; ask what the
  answer is.
- Do not mention the simulated rulings as if they were answers already given.
- Do not attach the ZIP to the email as the submission itself — email is not the
  submission channel unless the course says it is.
